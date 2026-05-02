const MANAGED_BLOCK_START = "<!-- CODEX_DESIGN_TOKENS_START -->";
const MANAGED_BLOCK_END = "<!-- CODEX_DESIGN_TOKENS_END -->";

const COLOR_FIELDS = [
  ["accent", "Accent"],
  ["accentStrong", "Accent strong"],
  ["canvas", "Canvas"],
  ["bg", "Background"],
  ["surfaceStrong", "Surface strong"],
  ["text", "Text"],
  ["body", "Body text"],
  ["muted", "Muted text"],
  ["hairline", "Hairline"],
  ["hairlineSoft", "Hairline soft"],
  ["onAccent", "On accent"]
];

const TYPE_FIELDS = [
  ["fontFamilyBase", "Font family"],
  ["fontSizeHero", "Hero size"],
  ["fontSizeCardTitle", "Card title size"],
  ["fontSizeBody", "Body size"],
  ["fontWeightHeading", "Heading weight"],
  ["letterSpacingHeading", "Heading spacing"]
];

const SHAPE_FIELDS = [
  ["radiusSm", "Radius sm"],
  ["radiusMd", "Radius md"],
  ["radiusLg", "Radius lg"],
  ["radiusXl", "Radius xl"],
  ["buttonHeight", "Button height"],
  ["searchOrbSize", "Search orb size"],
  ["iconButtonSize", "Icon button size"],
  ["screenPaddingX", "Screen padding x"],
  ["safeTop", "Safe top"],
  ["safeBottom", "Safe bottom"],
  ["phoneFrameRadius", "Phone frame radius"]
];

let currentState = window.DesignTokens.getSavedDesignState();
let connectedFileHandle = null;
let connectedFileName = "";
let connectedFileContents = "";
let autosaveTimer = null;

const form = document.getElementById("designControlForm");
const previewFrame = document.getElementById("previewFrame");
const connectFileButton = document.getElementById("connectFileButton");
const saveNowButton = document.getElementById("saveNowButton");
const resetThemeButton = document.getElementById("resetThemeButton");
const fileStatus = document.getElementById("fileStatus");
const saveStatus = document.getElementById("saveStatus");
const apiStatus = document.getElementById("apiStatus");
const shadowSoftInput = document.getElementById("shadowSoft");

function buildColorFields(containerId) {
  const container = document.getElementById(containerId);

  COLOR_FIELDS.forEach(([name, label]) => {
    const field = document.createElement("label");
    field.className = "control-field";
    field.innerHTML = `
      <span class="field-label">${label}</span>
      <span class="field-stack">
        <input type="color" data-color="${name}">
        <input type="text" name="${name}">
      </span>
    `;
    container.appendChild(field);
  });
}

function buildTextFields(containerId, fields) {
  const container = document.getElementById(containerId);

  fields.forEach(([name, label]) => {
    const field = document.createElement("label");
    field.className = "control-field";
    field.innerHTML = `
      <span class="field-label">${label}</span>
      <input type="text" name="${name}">
    `;
    container.appendChild(field);
  });
}

function getThemeModeInputs() {
  return Array.from(document.querySelectorAll('input[name="themeMode"]'));
}

function setStatus(target, message) {
  target.textContent = message;
}

function getActiveTokens() {
  return currentState.themes[currentState.theme];
}

function setPreviewState() {
  window.DesignTokens.saveDesignState(currentState);
  window.DesignTokens.applyDesignState(currentState);

  if (previewFrame.contentWindow && previewFrame.contentWindow.DesignTokens) {
    previewFrame.contentWindow.DesignTokens.applyDesignState(currentState);
  }
}

function normalizeColor(value) {
  if (typeof value !== "string") {
    return "#000000";
  }

  const normalized = value.trim();
  const shortHex = /^#([0-9a-fA-F]{3})$/;
  const fullHex = /^#([0-9a-fA-F]{6})$/;

  if (shortHex.test(normalized)) {
    return `#${normalized[1]}${normalized[1]}${normalized[2]}${normalized[2]}${normalized[3]}${normalized[3]}`;
  }

  if (fullHex.test(normalized)) {
    return normalized;
  }

  return "#000000";
}

function refreshFormFromState() {
  const tokens = getActiveTokens();

  getThemeModeInputs().forEach((input) => {
    input.checked = input.value === currentState.theme;
  });

  [...COLOR_FIELDS, ...TYPE_FIELDS, ...SHAPE_FIELDS].forEach(([name]) => {
    const field = form.elements.namedItem(name);

    if (field) {
      field.value = tokens[name] || "";
    }
  });

  COLOR_FIELDS.forEach(([name]) => {
    const picker = document.querySelector(`[data-color="${name}"]`);

    if (picker) {
      picker.value = normalizeColor(tokens[name]);
    }
  });

  shadowSoftInput.value = tokens.shadowSoft || "";
}

function updateToken(name, value) {
  currentState.themes[currentState.theme][name] = value.trim();
  setPreviewState();
  queueAutosave();
}

function queueAutosave() {
  if (!connectedFileHandle) {
    setStatus(saveStatus, "Local preview updated. Connect a markdown file to autosave.");
    return;
  }

  window.clearTimeout(autosaveTimer);
  setStatus(saveStatus, "Saving changes...");
  autosaveTimer = window.setTimeout(() => {
    saveManagedBlock().catch((error) => {
      setStatus(saveStatus, `Save failed: ${error.message}`);
    });
  }, 280);
}

function buildManagedYaml() {
  const payload = {
    managedBy: "Codex design control",
    updatedAt: new Date().toISOString(),
    state: currentState
  };

  const yaml = window.jsyaml.dump(payload, {
    lineWidth: 120,
    noRefs: true
  });

  return `${MANAGED_BLOCK_START}\n\`\`\`yaml\n${yaml}\`\`\`\n${MANAGED_BLOCK_END}`;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function upsertManagedBlock(contents) {
  const block = buildManagedYaml();
  const pattern = new RegExp(
    `${escapeRegExp(MANAGED_BLOCK_START)}[\\s\\S]*?${escapeRegExp(MANAGED_BLOCK_END)}`,
    "m"
  );

  if (pattern.test(contents)) {
    return contents.replace(pattern, block);
  }

  const spacer = contents.endsWith("\n") ? "\n" : "\n\n";
  return `${contents}${spacer}${block}\n`;
}

function parseManagedBlock(contents) {
  const pattern = new RegExp(
    `${escapeRegExp(MANAGED_BLOCK_START)}\\s*\`\`\`yaml\\n([\\s\\S]*?)\`\`\`\\s*${escapeRegExp(MANAGED_BLOCK_END)}`,
    "m"
  );
  const match = contents.match(pattern);

  if (!match) {
    return null;
  }

  const parsed = window.jsyaml.load(match[1]);
  return parsed && parsed.state ? window.DesignTokens.normalizeDesignState(parsed.state) : null;
}

async function saveManagedBlock() {
  if (!connectedFileHandle) {
    setStatus(saveStatus, "No file connected.");
    return;
  }

  const file = await connectedFileHandle.getFile();
  connectedFileContents = await file.text();
  const nextContents = upsertManagedBlock(connectedFileContents);
  const writable = await connectedFileHandle.createWritable();
  await writable.write(nextContents);
  await writable.close();
  connectedFileContents = nextContents;
  setStatus(saveStatus, `Saved to ${connectedFileName} at ${new Date().toLocaleTimeString()}`);
}

async function connectMarkdownFile() {
  if (!window.showOpenFilePicker) {
    setStatus(apiStatus, "File System Access API is not available in this browser context.");
    return;
  }

  const [handle] = await window.showOpenFilePicker({
    multiple: false,
    types: [
      {
        description: "Markdown files",
        accept: {
          "text/markdown": [".md"]
        }
      }
    ]
  });

  connectedFileHandle = handle;
  connectedFileName = handle.name;
  const file = await handle.getFile();
  connectedFileContents = await file.text();

  setStatus(fileStatus, connectedFileName);
  setStatus(saveStatus, "Connected. Changes will autosave to the managed token block.");

  const parsedState = parseManagedBlock(connectedFileContents);

  if (parsedState) {
    currentState = parsedState;
    refreshFormFromState();
    setPreviewState();
  } else {
    await saveManagedBlock();
  }
}

function resetCurrentTheme() {
  const defaults = window.DesignTokens.DEFAULT_DESIGN_STATE.themes[currentState.theme];
  currentState.themes[currentState.theme] = JSON.parse(JSON.stringify(defaults));
  refreshFormFromState();
  setPreviewState();
  queueAutosave();
}

function handleFormInput(event) {
  const target = event.target;

  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (target.matches('input[name="themeMode"]')) {
    currentState.theme = target.value;
    refreshFormFromState();
    setPreviewState();
    queueAutosave();
    return;
  }

  if (target === shadowSoftInput) {
    updateToken("shadowSoft", shadowSoftInput.value);
    return;
  }

  if (target.matches("[data-color]")) {
    const tokenName = target.getAttribute("data-color");
    const pairedInput = form.elements.namedItem(tokenName);

    if (pairedInput) {
      pairedInput.value = target.value;
    }

    updateToken(tokenName, target.value);
    return;
  }

  if (target.matches('input[type="text"][name]')) {
    updateToken(target.name, target.value);

    const pairedPicker = document.querySelector(`[data-color="${target.name}"]`);

    if (pairedPicker && /^#([0-9a-fA-F]{6})$/.test(target.value.trim())) {
      pairedPicker.value = target.value.trim();
    }
  }
}

function wirePreviewFrame() {
  previewFrame.addEventListener("load", () => {
    if (previewFrame.contentWindow && previewFrame.contentWindow.DesignTokens) {
      previewFrame.contentWindow.DesignTokens.applyDesignState(currentState);
    }
  });
}

function initializeApiStatus() {
  if (window.showOpenFilePicker) {
    setStatus(apiStatus, "Supported. You can connect and save markdown files.");
  } else {
    setStatus(apiStatus, "Not available here. Live preview still works, but file autosave will not.");
  }
}

buildColorFields("colorControls");
buildTextFields("typeControls", TYPE_FIELDS);
buildTextFields("shapeControls", SHAPE_FIELDS);
refreshFormFromState();
setPreviewState();
initializeApiStatus();
wirePreviewFrame();

form.addEventListener("input", handleFormInput);
connectFileButton.addEventListener("click", () => {
  connectMarkdownFile().catch((error) => {
    setStatus(saveStatus, `Connection failed: ${error.message}`);
  });
});
saveNowButton.addEventListener("click", () => {
  saveManagedBlock().catch((error) => {
    setStatus(saveStatus, `Save failed: ${error.message}`);
  });
});
resetThemeButton.addEventListener("click", resetCurrentTheme);
