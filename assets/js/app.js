const DESIGN_STORAGE_KEY = "ui-design-control-state-v1";
const DESIGN_CHANNEL_NAME = "ui-design-control-channel";

const DEFAULT_DESIGN_STATE = {
  theme: "light",
  themes: {
    light: {
      bg: "#f3f4f6",
      canvas: "#ffffff",
      surfaceStrong: "#f2f2f2",
      text: "#222222",
      body: "#3f3f3f",
      muted: "#6a6a6a",
      hairline: "#dddddd",
      hairlineSoft: "#ebebeb",
      accent: "#ff385c",
      accentStrong: "#e00b41",
      onAccent: "#ffffff",
      fontFamilyBase: "\"Poppins\", \"SF Pro Display\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif",
      fontSizeHero: "clamp(2rem, 6vw, 3.25rem)",
      fontSizeCardTitle: "1.75rem",
      fontSizeBody: "1rem",
      fontWeightHeading: "600",
      letterSpacingHeading: "-0.03em",
      radiusSm: "8px",
      radiusMd: "14px",
      radiusLg: "20px",
      radiusXl: "32px",
      radiusFull: "9999px",
      buttonHeight: "48px",
      searchOrbSize: "48px",
      iconButtonSize: "32px",
      screenPaddingX: "16px",
      safeTop: "54px",
      safeBottom: "34px",
      phoneFrameRadius: "36px",
      shadowSoft: "rgba(0, 0, 0, 0.02) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 2px 6px 0, rgba(0, 0, 0, 0.1) 0 4px 8px 0"
    },
    dark: {
      bg: "#111315",
      canvas: "#181a1d",
      surfaceStrong: "#25282d",
      text: "#f5f5f5",
      body: "#d4d7db",
      muted: "#a1a8b3",
      hairline: "#31353c",
      hairlineSoft: "#272b31",
      accent: "#ff5d7d",
      accentStrong: "#ff385c",
      onAccent: "#ffffff",
      fontFamilyBase: "\"Poppins\", \"SF Pro Display\", \"SF Pro Text\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif",
      fontSizeHero: "clamp(2rem, 6vw, 3.25rem)",
      fontSizeCardTitle: "1.75rem",
      fontSizeBody: "1rem",
      fontWeightHeading: "600",
      letterSpacingHeading: "-0.03em",
      radiusSm: "8px",
      radiusMd: "14px",
      radiusLg: "20px",
      radiusXl: "32px",
      radiusFull: "9999px",
      buttonHeight: "48px",
      searchOrbSize: "48px",
      iconButtonSize: "32px",
      screenPaddingX: "16px",
      safeTop: "54px",
      safeBottom: "34px",
      phoneFrameRadius: "36px",
      shadowSoft: "rgba(0, 0, 0, 0.34) 0 0 0 1px, rgba(0, 0, 0, 0.22) 0 10px 24px 0"
    }
  }
};

const TOKEN_TO_CSS_VAR = {
  bg: "--bg",
  canvas: "--canvas",
  surfaceStrong: "--surface-strong",
  text: "--text",
  body: "--body",
  muted: "--muted",
  hairline: "--hairline",
  hairlineSoft: "--hairline-soft",
  accent: "--accent",
  accentStrong: "--accent-strong",
  onAccent: "--on-accent",
  fontFamilyBase: "--font-family-base",
  fontSizeHero: "--font-size-hero",
  fontSizeCardTitle: "--font-size-card-title",
  fontSizeBody: "--font-size-body",
  fontWeightHeading: "--font-weight-heading",
  letterSpacingHeading: "--letter-spacing-heading",
  radiusSm: "--radius-sm",
  radiusMd: "--radius-md",
  radiusLg: "--radius-lg",
  radiusXl: "--radius-xl",
  radiusFull: "--radius-full",
  buttonHeight: "--button-height",
  searchOrbSize: "--search-orb-size",
  iconButtonSize: "--icon-button-size",
  screenPaddingX: "--screen-padding-x",
  safeTop: "--safe-top",
  safeBottom: "--safe-bottom",
  phoneFrameRadius: "--phone-frame-radius",
  shadowSoft: "--shadow-soft"
};

const designChannel = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel(DESIGN_CHANNEL_NAME)
  : null;

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeObjects(base, override) {
  const result = Array.isArray(base) ? [...base] : { ...base };

  Object.entries(override || {}).forEach(([key, value]) => {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      base &&
      typeof base[key] === "object" &&
      !Array.isArray(base[key])
    ) {
      result[key] = mergeObjects(base[key], value);
      return;
    }

    result[key] = value;
  });

  return result;
}

function normalizeDesignState(state) {
  return mergeObjects(deepClone(DEFAULT_DESIGN_STATE), state || {});
}

function getSavedDesignState() {
  try {
    const raw = localStorage.getItem(DESIGN_STORAGE_KEY);
    return raw ? normalizeDesignState(JSON.parse(raw)) : deepClone(DEFAULT_DESIGN_STATE);
  } catch (error) {
    return deepClone(DEFAULT_DESIGN_STATE);
  }
}

function saveDesignState(state, options = {}) {
  const normalized = normalizeDesignState(state);
  localStorage.setItem(DESIGN_STORAGE_KEY, JSON.stringify(normalized));

  if (!options.skipBroadcast && designChannel) {
    designChannel.postMessage(normalized);
  }

  return normalized;
}

function getActiveThemeTokens(state) {
  const normalized = normalizeDesignState(state);
  const activeTheme = normalized.theme in normalized.themes ? normalized.theme : "light";
  return normalized.themes[activeTheme];
}

function applyDesignState(state, targetDocument = document) {
  const normalized = normalizeDesignState(state);
  const root = targetDocument.documentElement;
  const activeTokens = getActiveThemeTokens(normalized);

  root.dataset.theme = normalized.theme;

  Object.entries(TOKEN_TO_CSS_VAR).forEach(([tokenName, cssVariable]) => {
    const value = activeTokens[tokenName];

    if (typeof value === "string" && value.trim()) {
      root.style.setProperty(cssVariable, value);
    }
  });
}

function handleDemoButton() {
  const demoButton = document.getElementById("demoButton");

  if (!demoButton) {
    return;
  }

  demoButton.addEventListener("click", () => {
    demoButton.classList.toggle("is-active");
  });
}

function updateThemeToggleUi(theme) {
  const themeButtons = Array.from(document.querySelectorAll("[data-theme-toggle]"));

  themeButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }

    const isActive = button.dataset.themeToggle === theme;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function persistThemeSelection(theme) {
  const nextState = getSavedDesignState();
  nextState.theme = theme;
  saveDesignState(nextState);
  applyDesignState(nextState);
  updateThemeToggleUi(theme);
}

function handleThemeToggles() {
  const themeButtons = Array.from(document.querySelectorAll("[data-theme-toggle]"));

  if (!themeButtons.length) {
    return;
  }

  const initialTheme = getSavedDesignState().theme || "light";
  updateThemeToggleUi(initialTheme);

  themeButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }

    button.addEventListener("click", () => {
      const theme = button.dataset.themeToggle;

      if (!theme) {
        return;
      }

      persistThemeSelection(theme);
    });
  });
}

function handleMovaApp() {
  const appRoot = document.querySelector("[data-mova-app]");

  if (!(appRoot instanceof HTMLElement)) {
    return;
  }

  const screens = {
    dashboard: appRoot.querySelector('[data-screen="dashboard"]'),
    workout: appRoot.querySelector('[data-screen="workout"]')
  };
  const tabButtons = Array.from(appRoot.querySelectorAll("[data-tab-target]"));
  const tabPanels = Array.from(appRoot.querySelectorAll("[data-tab-panel]"));
  const goalRing = appRoot.querySelector("[data-goal-ring]");
  const goalValue = appRoot.querySelector("[data-goal-value]");
  const tabbar = appRoot.querySelector(".mova-tabbar");
  const tabIndicator = appRoot.querySelector(".mova-tabbar__indicator");
  const stepsOverlay = appRoot.querySelector("[data-steps-overlay]");
  const metricOverlay = appRoot.querySelector("[data-metric-overlay]");
  const metricSheetLabel = appRoot.querySelector("[data-metric-sheet-label]");
  const metricSheetTitle = appRoot.querySelector("[data-metric-sheet-title]");
  const metricSheetBody = appRoot.querySelector("[data-metric-sheet-body]");
  const workoutProgress = appRoot.querySelector("[data-workout-progress]");
  const workoutStepLabel = appRoot.querySelector("[data-workout-step-label]");
  const timerRing = appRoot.querySelector("[data-timer-ring]");
  const timerValue = appRoot.querySelector("[data-timer-value]");
  const currentExerciseTitle = appRoot.querySelector("[data-current-exercise-title]");
  const currentExerciseMeta = appRoot.querySelector("[data-current-exercise-meta]");
  const exerciseList = appRoot.querySelector("[data-exercise-list]");
  const restOverlay = appRoot.querySelector("[data-rest-overlay]");
  const restTitle = appRoot.querySelector("[data-rest-title]");
  const previewOverlay = appRoot.querySelector("[data-exercise-preview]");
  const previewTitle = appRoot.querySelector("[data-preview-title]");
  const previewBody = appRoot.querySelector("[data-preview-body]");
  const endDialog = appRoot.querySelector("[data-end-dialog]");
  const completeOverlay = appRoot.querySelector("[data-complete-overlay]");
  const completeTime = appRoot.querySelector("[data-complete-time]");
  const completeCalories = appRoot.querySelector("[data-complete-calories]");

  const metricContent = {
    calories: {
      label: "Daily burn",
      title: "Calories burned",
      body: "Most of today's burn came from your morning mobility walk and lunch break circuit."
    },
    minutes: {
      label: "Activity pace",
      title: "Active minutes",
      body: "You have already logged 38 active minutes. Twelve more will beat your weekly average."
    },
    streak: {
      label: "Consistency",
      title: "Current streak",
      body: "Your 12-day streak stays active when you complete any tracked session before midnight."
    }
  };

  const exercises = [
    { name: "Push-Ups", sets: 3, reps: 12, duration: 45, description: "Lower slowly, keep your ribs tucked, and drive through your palms." },
    { name: "Bodyweight Squats", sets: 3, reps: 15, duration: 40, description: "Sit back into your hips, keep your chest tall, and drive through your heels." },
    { name: "Plank Shoulder Taps", sets: 3, reps: 16, duration: 35, description: "Brace your core and keep your hips as still as possible while alternating taps." },
    { name: "Reverse Lunges", sets: 2, reps: 12, duration: 40, description: "Step back softly, lower under control, and keep your front knee tracking forward." },
    { name: "Glute Bridges", sets: 3, reps: 14, duration: 35, description: "Press through your feet and squeeze at the top without arching your lower back." },
    { name: "Dead Bug", sets: 2, reps: 10, duration: 30, description: "Move opposite arm and leg while keeping your lower back gently pressed down." }
  ];

  const workoutState = {
    currentTab: "home",
    currentExerciseIndex: 0,
    completed: new Set(),
    timerRemaining: exercises[0].duration,
    timerDuration: exercises[0].duration,
    restRemaining: 30,
    isResting: false,
    paused: false,
    totalElapsed: 0,
    isComplete: false
  };

  let timerHandle = null;

  function setRingProgress(element, ratio) {
    if (!(element instanceof HTMLElement)) {
      return;
    }

    const clamped = Math.max(0, Math.min(1, ratio));
    element.style.setProperty("--ring-progress", `${clamped * 360}deg`);
  }

  function animateGoalRing() {
    const isV5 = appRoot.classList.contains("mova-app-v5");
    const targetValue = isV5 ? 84 : 8432;
    const targetRatio = isV5 ? targetValue / 100 : targetValue / 10000;
    let frame = 0;
    const totalFrames = 42;

    function step() {
      frame += 1;
      const ratio = targetRatio * (frame / totalFrames);
      const displayValue = Math.round(targetValue * (frame / totalFrames));
      setRingProgress(goalRing, ratio);

      if (goalValue instanceof HTMLElement) {
        goalValue.textContent = isV5 ? `${displayValue}%` : displayValue.toLocaleString();
      }

      if (frame < totalFrames) {
        window.requestAnimationFrame(step);
      }
    }

    window.requestAnimationFrame(step);
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([key, element]) => {
      if (!(element instanceof HTMLElement)) {
        return;
      }

      const isActive = key === name;
      element.hidden = !isActive;
      element.classList.toggle("is-active", isActive);
    });
  }

  function updateTabIndicator() {
    if (!(tabbar instanceof HTMLElement) || !(tabIndicator instanceof HTMLElement)) {
      return;
    }

    const activeButton = tabButtons.find((button) => button.classList.contains("is-active"));

    if (!(activeButton instanceof HTMLElement)) {
      tabIndicator.style.opacity = "0";
      return;
    }

    const icon = activeButton.querySelector("i");
    const reference = icon instanceof HTMLElement ? icon : activeButton;
    const barRect = tabbar.getBoundingClientRect();
    const refRect = reference.getBoundingClientRect();
    const offset = refRect.left - barRect.left + ((refRect.width - refRect.width) / 2);

    tabbar.style.setProperty("--tab-indicator-x", `${offset}px`);
    tabbar.style.setProperty("--tab-indicator-width", `${refRect.width}px`);
    tabIndicator.style.opacity = "1";
  }

  function setTab(name) {
    workoutState.currentTab = name;

    tabButtons.forEach((button) => {
      const isActive = button.getAttribute("data-tab-target") === name;
      button.classList.toggle("is-active", isActive);
    });

    tabPanels.forEach((panel) => {
      const isActive = panel.getAttribute("data-tab-panel") === name;
      panel.hidden = !isActive;
      panel.classList.toggle("is-active", isActive);
    });

    updateTabIndicator();
  }

  function openMetricSheet(metric) {
    if (
      !(metricOverlay instanceof HTMLElement) ||
      !(metricSheetLabel instanceof HTMLElement) ||
      !(metricSheetTitle instanceof HTMLElement) ||
      !(metricSheetBody instanceof HTMLElement)
    ) {
      return;
    }
    const content = metricContent[metric];

    if (!content) {
      return;
    }

    metricSheetLabel.textContent = content.label;
    metricSheetTitle.textContent = content.title;
    metricSheetBody.textContent = content.body;
    metricOverlay.removeAttribute("hidden");
  }

  function closeMetricSheet() {
    metricOverlay?.setAttribute("hidden", "");
  }

  function renderExerciseList() {
    if (!(exerciseList instanceof HTMLElement)) {
      return;
    }

    exerciseList.innerHTML = "";

    exercises.forEach((exercise, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "mova-exercise-item";
      item.setAttribute("data-exercise-preview-index", String(index));

      if (index === workoutState.currentExerciseIndex && !workoutState.isComplete) {
        item.classList.add("is-current");
      }

      if (workoutState.completed.has(index)) {
        item.classList.add("is-complete");
      }

      item.innerHTML = `
        <div>
          <p class="mova-exercise-item__title">${exercise.name}</p>
          <p class="mova-exercise-item__meta">${exercise.sets} sets x ${exercise.reps} reps</p>
        </div>
        <span class="mova-check">${workoutState.completed.has(index) ? "✓" : index + 1}</span>
      `;
      exerciseList.appendChild(item);
    });
  }

  function renderWorkout() {
    const exercise = exercises[workoutState.currentExerciseIndex];

    if (!exercise) {
      return;
    }

    if (workoutStepLabel instanceof HTMLElement) {
      workoutStepLabel.textContent = `Exercise ${Math.min(workoutState.currentExerciseIndex + 1, exercises.length)} of ${exercises.length}`;
    }

    if (workoutProgress instanceof HTMLElement) {
      const progress = workoutState.completed.size / exercises.length;
      workoutProgress.style.width = `${Math.max(progress, 0.08) * 100}%`;
    }

    if (currentExerciseTitle instanceof HTMLElement) {
      currentExerciseTitle.textContent = exercise.name;
    }

    if (currentExerciseMeta instanceof HTMLElement) {
      currentExerciseMeta.textContent = `${exercise.sets} sets x ${exercise.reps} reps`;
    }

    if (timerValue instanceof HTMLElement) {
      timerValue.textContent = `${workoutState.isResting ? workoutState.restRemaining : workoutState.timerRemaining}s`;
    }

    setRingProgress(timerRing, workoutState.isResting
      ? workoutState.restRemaining / 30
      : workoutState.timerRemaining / workoutState.timerDuration);

    if (restTitle instanceof HTMLElement) {
      restTitle.textContent = `${workoutState.restRemaining} seconds rest`;
    }

    renderExerciseList();
  }

  function showPreview(index) {
    const exercise = exercises[index];

    if (!exercise || !(previewTitle instanceof HTMLElement) || !(previewBody instanceof HTMLElement)) {
      return;
    }

    previewTitle.textContent = exercise.name;
    previewBody.textContent = exercise.description;
    previewOverlay?.removeAttribute("hidden");
  }

  function closePreview() {
    previewOverlay?.setAttribute("hidden", "");
  }

  function openWorkout() {
    workoutState.paused = false;
    showScreen("workout");
    startWorkoutTimer();
  }

  function resetWorkoutState() {
    workoutState.currentExerciseIndex = 0;
    workoutState.completed = new Set();
    workoutState.timerDuration = exercises[0].duration;
    workoutState.timerRemaining = exercises[0].duration;
    workoutState.restRemaining = 30;
    workoutState.isResting = false;
    workoutState.paused = false;
    workoutState.totalElapsed = 0;
    workoutState.isComplete = false;
    completeOverlay?.setAttribute("hidden", "");
    restOverlay?.setAttribute("hidden", "");
    endDialog?.setAttribute("hidden", "");
    closePreview();
    renderWorkout();
  }

  function backToHome() {
    window.clearInterval(timerHandle);
    timerHandle = null;
    showScreen("dashboard");
    setTab("home");
    resetWorkoutState();
  }

  function completeWorkout() {
    workoutState.isComplete = true;
    window.clearInterval(timerHandle);
    timerHandle = null;
    completeOverlay?.removeAttribute("hidden");

    if (completeTime instanceof HTMLElement) {
      completeTime.textContent = `${Math.max(18, Math.round(workoutState.totalElapsed / 60))} min`;
    }

    if (completeCalories instanceof HTMLElement) {
      completeCalories.textContent = `${188 + workoutState.completed.size * 12} kcal`;
    }
  }

  function advanceExercise() {
    workoutState.currentExerciseIndex += 1;
    workoutState.isResting = false;
    workoutState.restRemaining = 30;
    restOverlay?.setAttribute("hidden", "");

    if (workoutState.currentExerciseIndex >= exercises.length) {
      completeWorkout();
      return;
    }

    workoutState.timerDuration = exercises[workoutState.currentExerciseIndex].duration;
    workoutState.timerRemaining = workoutState.timerDuration;
    renderWorkout();
  }

  function triggerRest() {
    workoutState.isResting = true;
    workoutState.restRemaining = 30;
    restOverlay?.removeAttribute("hidden");
    renderWorkout();
  }

  function completeCurrentExercise() {
    workoutState.completed.add(workoutState.currentExerciseIndex);
    renderWorkout();

    if (workoutState.currentExerciseIndex === exercises.length - 1) {
      completeWorkout();
      return;
    }

    triggerRest();
  }

  function startWorkoutTimer() {
    if (timerHandle) {
      return;
    }

    timerHandle = window.setInterval(() => {
      if (workoutState.paused || workoutState.isComplete || screens.workout?.hasAttribute("hidden")) {
        return;
      }

      workoutState.totalElapsed += 1;

      if (workoutState.isResting) {
        workoutState.restRemaining -= 1;

        if (workoutState.restRemaining <= 0) {
          advanceExercise();
        }

        renderWorkout();
        return;
      }

      workoutState.timerRemaining -= 1;

      if (workoutState.timerRemaining <= 0) {
        workoutState.timerRemaining = 0;
        completeCurrentExercise();
      }

      renderWorkout();
    }, 1000);
  }

  function togglePause(button) {
    workoutState.paused = !workoutState.paused;

    if (button instanceof HTMLButtonElement) {
      button.textContent = workoutState.paused ? "Resume" : "Pause";
    }
  }

  appRoot.querySelectorAll("[data-start-workout]").forEach((button) => {
    button.addEventListener("click", openWorkout);
  });

  appRoot.querySelectorAll("[data-start-workout-card]").forEach((card) => {
    card.addEventListener("click", (event) => {
      const target = event.target;

      if (target instanceof Element && target.closest("[data-session-secondary], [data-start-workout]")) {
        return;
      }

      openWorkout();
    });

    card.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      const target = event.target;

      if (target instanceof Element && target.closest("[data-session-secondary], [data-start-workout]")) {
        return;
      }

      event.preventDefault();
      openWorkout();
    });
  });

  appRoot.querySelectorAll("[data-session-secondary]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  });

  appRoot.querySelector("[data-open-steps]")?.addEventListener("click", () => {
    stepsOverlay?.removeAttribute("hidden");
  });
  appRoot.querySelector("[data-close-steps]")?.addEventListener("click", () => {
    stepsOverlay?.setAttribute("hidden", "");
  });
  appRoot.querySelector("[data-close-metric]")?.addEventListener("click", closeMetricSheet);
  appRoot.querySelector("[data-close-preview]")?.addEventListener("click", closePreview);
  appRoot.querySelector("[data-skip-rest]")?.addEventListener("click", advanceExercise);
  appRoot.querySelector("[data-end-workout]")?.addEventListener("click", () => {
    endDialog?.removeAttribute("hidden");
  });
  appRoot.querySelector("[data-cancel-end]")?.addEventListener("click", () => {
    endDialog?.setAttribute("hidden", "");
  });
  appRoot.querySelector("[data-confirm-end]")?.addEventListener("click", backToHome);
  appRoot.querySelector("[data-back-home]")?.addEventListener("click", backToHome);
  appRoot.querySelector("[data-mark-done]")?.addEventListener("click", completeCurrentExercise);

  const pauseButton = appRoot.querySelector("[data-pause-workout]");
  pauseButton?.addEventListener("click", () => togglePause(pauseButton));

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.getAttribute("data-tab-target");

      if (target) {
        setTab(target);
      }
    });
  });

  appRoot.querySelectorAll("[data-metric-card]").forEach((button) => {
    button.addEventListener("click", () => {
      const metric = button.getAttribute("data-metric-card");

      if (metric) {
        openMetricSheet(metric);
      }
    });
  });

  exerciseList?.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    const item = target.closest("[data-exercise-preview-index]");

    if (!(item instanceof HTMLElement)) {
      return;
    }

    const index = Number(item.getAttribute("data-exercise-preview-index"));
    showPreview(index);
  });

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Node)) {
      return;
    }

    if (stepsOverlay instanceof HTMLElement && !stepsOverlay.hasAttribute("hidden")) {
      const stepsCard = stepsOverlay.querySelector(".mova-overlay__card");

      if (stepsCard instanceof HTMLElement && !stepsCard.contains(event.target) && !appRoot.querySelector("[data-open-steps]")?.contains(event.target)) {
        stepsOverlay.setAttribute("hidden", "");
      }
    }

    if (metricOverlay instanceof HTMLElement && !metricOverlay.hasAttribute("hidden")) {
      const metricCard = metricOverlay.querySelector(".mova-overlay__card");
      const metricTrigger = event.target instanceof Element ? event.target.closest("[data-metric-card]") : null;

      if (metricCard instanceof HTMLElement && !metricCard.contains(event.target) && !metricTrigger) {
        closeMetricSheet();
      }
    }
  });

  setTab("home");
  renderWorkout();
  animateGoalRing();
  window.addEventListener("resize", updateTabIndicator);
  window.requestAnimationFrame(updateTabIndicator);
}

function handleFloatingMenus() {
  const menus = Array.from(document.querySelectorAll(".floating-menu"));

  menus.forEach((menu) => {
    const toggle = menu.querySelector("[data-fab-toggle]");
    const panel = menu.querySelector(".floating-menu__panel");

    if (!(toggle instanceof HTMLButtonElement) || !(panel instanceof HTMLElement)) {
      return;
    }

    toggle.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      panel.hidden = !isOpen;
      toggle.setAttribute("aria-expanded", String(isOpen));
    });
  });

  document.addEventListener("click", (event) => {
    menus.forEach((menu) => {
      if (menu.contains(event.target)) {
        return;
      }

      const toggle = menu.querySelector("[data-fab-toggle]");
      const panel = menu.querySelector(".floating-menu__panel");

      if (!(toggle instanceof HTMLButtonElement) || !(panel instanceof HTMLElement)) {
        return;
      }

      menu.classList.remove("is-open");
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

function syncIncomingState(nextState) {
  applyDesignState(nextState);
  updateThemeToggleUi(normalizeDesignState(nextState).theme);
}

if (designChannel) {
  designChannel.addEventListener("message", (event) => {
    syncIncomingState(event.data);
  });
}

window.addEventListener("storage", (event) => {
  if (event.key !== DESIGN_STORAGE_KEY || !event.newValue) {
    return;
  }

  try {
    syncIncomingState(JSON.parse(event.newValue));
  } catch (error) {
    // Ignore malformed persisted state.
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const savedState = getSavedDesignState();
  applyDesignState(savedState);
  updateThemeToggleUi(savedState.theme);
  handleDemoButton();
  handleThemeToggles();
  handleMovaApp();
  handleFloatingMenus();
});

window.DesignTokens = {
  DEFAULT_DESIGN_STATE,
  DESIGN_STORAGE_KEY,
  applyDesignState,
  getSavedDesignState,
  normalizeDesignState,
  saveDesignState
};


