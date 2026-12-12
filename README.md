# Adhikar 2.0

A role-based loyalty and business app for contractors, interior architects and engineers, and mistris in the Indian construction trade.

## Run

Requires Node.js 20.19+.

```sh
npm install
npm run dev        # development server with the mock backend
npm test           # business logic and mock API tests (Vitest)
npm run build      # production build; runs on the mock backend so demo logins work
npm run build:demo # same build, kept for existing commands and deploys
npm run qa         # Playwright walkthrough, writes docs/screenshots/after
```

## Demo accounts (every build, until a real API is connected)

| Role | Mobile | OTP |
| --- | --- | --- |
| Contractor | 98765 00001 | 123456 |
| Architect or engineer | 98765 00002 | 123456 |
| Mistri | 98765 00003 | 123456 |

Any other valid Indian mobile number creates a new account and goes through role selection and profile setup.

Product test codes for the mistri scanner are listed in the Enter code sheet: `ADH-K80-7Q2M`, `ADH-K60-4D8P`, `ADH-K50-9X1L`, `ADH-K90-2B6T`, `ADH-K80-5R3N` and `ADH-GRT-8H4C` are valid. `ADH-K50-EXP1` has expired and `ADH-K60-USED` has already been redeemed.

Profile → Developer console stands in for the RM dashboard and the payment provider. Use it to change claim statuses, settle or fail redemptions, simulate going offline, credit points and reset the demo data.

## Backend

The original prototype had no backend. `src/api/server.js` is a **development mock**, persisted to `localStorage`, that enforces the rules a real service must keep. It checks roles on every endpoint, works out eligibility on the server, derives balances from a ledger, makes mutations idempotent, prevents duplicate claims and QR credits, and rolls back writes that fail. Screens only call `src/api/client.js`, so the transport can be replaced with real HTTP calls without changing any screen.

Every build runs on the mock by default, so the demo accounts and fixed OTP work wherever the app is served. Set `VITE_USE_REAL_API=true` to turn the mock off once a real API is wired into `src/api/client.js`.

## Structure

```
src/
  app/         App shell, hash router with role guards, context and data hooks
  api/         client.js (single API surface) and server.js (dev mock)
  components/  ui.jsx (buttons, fields, sheet, states), rewards.jsx (progress, countdown, cards, timeline), Logo
  screens/     auth, home, rewards, business, team, mason, account, dev
  lib/         format (Indian numbering, IST dates, masking), rewards (progress and status rules), validation, i18n
  data/        seed.js (demo content), media.js (image map)
  styles/      tokens.css (light and dark tokens), app.css
  legacy/      the previous single-file prototype, kept for reference and not imported
docs/          DESIGN_RULES.md (the UI consistency rules every screen follows), REPORT.md and screenshots
```

All seed content, including campaigns, hotels, leads, products' coverage rates, RM contact details and support numbers, is illustrative and has to be replaced with real data. Photos in `public/assets/media` are illustrative Unsplash images. The other images came from the original design file.

## Grout calculator

Open **Material calculator** (`/calculator`) and choose **Grout** (`/calculator/grout`). Tile adhesive stays at `/calculator/adhesive`.

- Maths: `src/lib/calculators/grout.js`, pure functions with no React. It follows `MYKL-GROUTS-SPREAD-CALCULATOR-June16.xlsx` cell for cell (F, I and L columns), including the 10.764 and 3.28 factors.
- Wastage reduces coverage (material = theoretical ÷ (1 − w)). It is not added on (× 1.1).
- Products: `groutProducts.js`. Kamdhenu Tile Grout and INFINIA Epoxy Grout are **pending**: no density or pack size is set, so they cannot be calculated. Fill `PRODUCTION_CONFIG` only from approved technical data. The five workbook products are reference fixtures, shown in development builds only.
- Tests: `src/lib/calculators/__tests__/grout.test.js` (workbook regression, invariants, edge cases). Run `npm test`.
- Saved estimates are stored on the device with the density and formula version used, so they stay reproducible.
