# Project rules

- UI work must follow `docs/DESIGN_RULES.md`. It covers shape, control sizes, icons, type, spacing, which view switcher to use, lists, colour and motion. Use the tokens in `src/styles/tokens.css` instead of raw values.
- Shared primitives such as `Button`, `IconButton`, `Segmented`, `Filters`, `Row` and `Section` live in `src/components/ui.jsx`. Reuse them instead of styling one-off buttons.
- Check light mode, dark mode and 320px width. `npm run qa` writes screenshots to `docs/screenshots/after`.
