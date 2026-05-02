# Mobile App UI Folder Structure

## Structure

- `index.html` main entry point
- `design-control.html` visual token editor
- `pages/versions/` archived design iterations
- `assets/css/style.css` global styles
- `assets/css/design-control.css` visual editor styles
- `assets/js/app.js` global JavaScript
- `assets/js/design-control.js` visual editor logic
- `assets/images/` image assets
- `pages/` individual screens
- `components/` reusable UI parts

## Current foundation

- Uses the Airbnb design spec from `G:\00-WORK\Side-Projects\UX Sweet\Geust Speaker\Dubstech 2026\DESIGN-airbnb.md`
- Mobile preview is set to an iPhone 14 frame
- Screen foundation uses `390 x 844` as the reference viewport
- Tokens currently reflect the Airbnb palette, spacing, rounding, and CTA behavior
- `design-control.html` can edit theme tokens visually and autosave a managed token block into a connected markdown file
- `index.html` is the default latest active version
- the floating circular menu sits on the left, stays closed by default, and links between `index.html`, `design-control.html`, and archived version pages

## Suggested workflow

1. Build shared styling tokens and base components first.
2. Create each app screen inside `pages/`.
3. Move repeated chunks into `components/` when they become reusable.
