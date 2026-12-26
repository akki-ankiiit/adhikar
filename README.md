# Adhikar 2.0

A role-based loyalty and business app for contractors, interior architects and engineers, and mistris in the Indian construction trade.

## Run

Use Node.js 22.13+ (22.x) for the app and SQLite server.

```sh
npm install
npm run dev        # Vite with an isolated SQLite development database
npm test           # business logic, permissions and database integration tests
npm run build      # production web client; requires /api/rpc
npm run serve:api  # persistent Node API; configure environment first
npm run build:demo # legacy offline partner prototype only
npm run qa         # Playwright walkthrough, writes docs/screenshots/after
```

Open `/admin` or `/` for Control Center and `/app#/` for the partner app. See [Control Center setup](docs/CONTROL_CENTER.md) for deployment, migrations, environment variables and a workflow walkthrough.

## Deploy the production API

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/akki-ankiiit/adhikar)

The [Render Blueprint](render.yaml) uses a paid Node service and persistent disk. Follow the [Render and Vercel setup](docs/CONTROL_CENTER.md#render-and-vercel) to configure SMS sign-in and connect the frontend.

## Development partner accounts

| Role | Mobile | OTP |
| --- | --- | --- |
| Contractor | 98765 00001 | 123456 |
| Architect or engineer | 98765 00002 | 123456 |
| Mistri | 98765 00003 | 123456 |

Any other valid Indian mobile number creates a new account and goes through role selection and profile setup.

Product test codes for the mistri scanner are listed in the Enter code sheet: `ADH-K80-7Q2M`, `ADH-K60-4D8P`, `ADH-K50-9X1L`, `ADH-K90-2B6T`, `ADH-K80-5R3N` and `ADH-GRT-8H4C` are valid. `ADH-K50-EXP1` has expired and `ADH-K60-USED` has already been redeemed.

The browser-only developer console is specific to `build:demo`. Vite's development API supplies sample records and local operator access. Never serve Vite as the production backend.

## Backend

The partner client and control center share `/api/rpc`. `server/loyalty.js` reuses the original app's account, team, wallet and catalogue handlers with server-managed sessions and SQLite persistence. The browser's former `localStorage` demo data is not an authoritative source and is never imported into production.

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
