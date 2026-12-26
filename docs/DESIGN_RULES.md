# Adhikar design rules

Coupon print previews preserve the source image aspect ratio. Use square, high-contrast QR artwork with at least four clear modules on a light background, fixed-width print lettering and pixel-accurate rectangular selection outlines. Keep the pattern and corner colors at least 4.5:1 darker than the background. Selection guides are editor-only and must never appear in print.

For Control Center desktop reporting, use the console surface, ink, muted and line tokens, with the chart palette for series, legends and corresponding metric icons. Tables may scroll horizontally; keep operator actions reachable at 320px. Use the existing wordmark, compact sidebar navigation, and native modal dialogs aligned to the right for inspections. Global search is the exception: a centred native modal near the top, with arrow-key navigation and no entry animation.

Every screen follows these rules. If a screen needs something the rules don't cover, add a rule here first, then build it. Values live as tokens in `src/styles/tokens.css`. Use the token, not a raw number.

## 1. Shape

| What | Radius | Token |
| --- | --- | --- |
| Buttons, hero actions, segmented controls, chips, icon buttons | Fully rounded | `--r-pill` (`--r-button` points to it) |
| Icon tiles inside cards (tool icons) | Circle | `50%` |
| Text inputs | 12px | `--r-input` |
| List cards, tiles, small cards | 16px | `--r-card` |
| Feature cards (wallet balance, next tour) | 20px | `--r-editorial` |
| Bottom sheets | 24px | `--r-sheet` |

Anything the user presses is a pill or a circle. Anything that holds content is a rounded rectangle.

## 2. Control sizes

| Size | Height | Use |
| --- | --- | --- |
| Large | 52px `--h-lg` | Main page actions, hero actions, sticky bars |
| Medium | 44px `--h-md` | Secondary buttons, segmented controls, icon buttons. Also the minimum touch target |
| Small | 36px `--h-sm` | Compact segmented controls and inline chips only. Keep the 44px hit area with padding or spacing |

Button text is 16px semibold on Large and 15px on Medium. When two buttons share a row, the main action fills the space and the secondary one sizes to its content. Button labels never wrap or overflow their container.

For adjustable measurements, show the label and tabular value with units above a full-width native range slider. Give it a `--h-md` hit area, an 8px track, a 24px thumb and `--action` for the filled track. Keep precise decimal entry available for custom measurements.

## 3. Icons

- Use one library: `lucide-react`. Don't mix in Phosphor or emoji.
- Stroke width is `1.75` everywhere. The bottom dock uses its own glass styling.
- Sizes: **16** inline with text, **20** in buttons, rows and the top bar, **24** inside icon tiles, **28** in the dock's centre Scan button only.
- An icon tile is a 48px circle (`--tile-icon`) with `--selected` background and `--selected-text` colour.
- A destination has one icon across the app. For example, Products is always `Package`, Calculator is always `Calculator`, Wallet is always `Wallet` and Scan is always `QrCode`.

## 4. Type

| Role | Size / line height | Weight |
| --- | --- | --- |
| Balance (home hero, wallet) | 52 / 56 (44 under 360px) | 600, -0.02em |
| Page title `h1` | 26 / 32 | 600 |
| Section title `h2` | 20 / 26 | 600 |
| Summary figure (wallet totals) | 32 / 36 (26 / 32 under 360px) | 600, -0.01em, label above at 13 / 18 |
| Body, row title, button | 15–16 / 22 | 500–600 |
| Secondary line, label | 13 / 18 | 400–500, `--text-2` |
| Caption, tiny label | 12 / 16 | 500, `--text-2` or `--text-3` |

Use `tnum` on every number that can change, such as points, rupees and counts.

## 5. Spacing

The spacing scale is 4, 8, 12, 16, 20, 24 and 32 (`--s-1` to `--s-8`). Don't use other values.

- Page side padding is `--page-x` (20px, or 16px under 360px). Every block lines up with this edge.
- Sections are 32px apart (`--s-8`).
- There is 12px between a section heading and its content.
- Cards and tiles in a grid are 12px apart.
- List cards have 16px horizontal padding. Feature cards have 20px.
- Rows are at least 60px tall, with an 8px gap between the icon and the text column.

## 6. Switching views: Segmented vs Filters

- **`Segmented`**: use for 2–4 fixed, mutually exclusive views of the same list, such as All, Earned and Redeemed. It's a full-width pill track with a sliding white thumb, built as an accessible tablist. Arrow keys move the selection.
- **`Filters`**: use for open-ended or scrollable category lists, such as product categories. It scrolls horizontally.
- Never put two switchers on top of each other.

## 7. Lists

- Group by day with a 13px label above each group. When rows are grouped by day, they show the **time**, not the date again.
- Show the amount on the right. Earned amounts are `--success`, spent amounts are `--text`, and rupee amounts are 13px secondary text below.

## 8. Colour

- Use only the semantic tokens: `--action` for pressable brand colour, `--brand` for accents, and `--success`, `--warning` and `--error` for status.
- In the orange hero, primary actions are white with brand text and secondary actions are translucent white. In dark mode, the primary action uses `--action`.
- Every new component needs a dark-mode check.

## 9. Motion

- Reporting charts reveal bars from the baseline with a short, bounded stagger. Keep axes and comparison lines stationary. Use compact icon segments for chart types and match legend marks to the plotted series.
- Press feedback is `scale(0.97)` over `--d-press`.
- The sliding indicators (segmented thumb and dock pill) use `--ease-out` over about 260ms, and only after the first placement.
- Everything respects `prefers-reduced-motion`.
