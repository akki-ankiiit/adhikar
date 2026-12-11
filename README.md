# Adhikar — Partner Rewards

A React implementation of the supplied **Adhikar (1).fig** design. Original imagery was extracted from the file and optimized to WebP. Typography uses locally bundled DM Sans and Plus Jakarta Sans.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the Local URL printed by Vite. To build and preview the production version:

```sh
npm run build
npm run preview
```

## Screens and behavior

- Home: live points balance, analytics shortcut, quick access, horizontal tour carousel, five-item bottom navigation.
- Portfolio: project search, status filters, list/grid views, a two-step project creation sheet, photo upload.
- Project details: Overview, Gallery, and Products tabs; image viewer; project summary download; adhesive consumption chart/report.
- Marketing: six KPIs, tour progress, points growth and monthly project charts.
- Assets: search, category filters, downloadable resource previews.
- Memories: photo cards, filters, uploads, milestone timeline, full gallery, photo downloads.
- Coverage: product selection, dimensional inputs, bag size selection, review, calculation result, estimate download.
- Products: catalog with a direct path to the coverage calculator.
- Tours and rewards: destination filters, detail pages, saved tour state, local reward claims and balance updates.
- History: earned/redeemed filters, invoice search, newly created transactions, synchronized balance totals.
- Search, alerts, profile, sample leads, and a demo QR-code verification flow.

On desktop the app is presented in a CSS iPhone mockup with a screen navigator. At 600 px and below it fills the viewport. The layout supports safe areas, dynamic viewport units, touch controls, keyboard focus, and reduced motion.

## Demo data and integrations

This is a functional frontend prototype. Changes are saved in `localStorage` on the current browser. Uploaded photos are resized before storage. No account service, real rewards booking, camera verification, or shared backend is connected.

Use **ADHIKAR500** on the Scan QR page to test a one-time local award of 500 demo points.

The Figma file contains resource imagery and labels, but no original downloadable TDS documents. Resource download buttons therefore generate clearly identified HTML previews. Project summaries are text files, and consumption reports are CSV files.

The coverage calculation is an estimate:

`bags = ceil(floorAreaFt² × 0.092903 × thicknessMm × productRateKgPerM²PerMm / bagWeightKg)`

Product rates are demo assumptions, not verified manufacturer specifications. Actual quantities depend on substrate, installation method, and wastage.

## Source structure

- `src/App.jsx` — screen components, reusable controls, forms, and app state.
- `src/data.js` — original asset map and sample content.
- `src/styles.css` — app styles, desktop preview, iPhone frame, responsive layouts.
- `public/assets/` — optimized assets extracted from the supplied design.

## Verification

The production build passes. Browser checks covered desktop, 390 × 844, and 320 × 740 viewports; portfolio filters and creation; project tabs; memory creation; resource downloads; the four-step calculator; and a tour claim with its balance update. No browser console errors were reported during these checks. Physical phone testing has not been performed.
