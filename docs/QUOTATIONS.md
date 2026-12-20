# Adhikar quotations

## Local

Use Node 24.15+ (built-in SQLite), `npm ci`, `npx playwright install chromium` and `npm run dev`. Sign in with a contractor account on localhost or the Network URL printed by Vite. Existing contractor sessions reconnect automatically. The Vite adapter accepts only same-origin browser requests. On network links the public demo accounts have a separate workspace per browser, identified by an HTTP-only cookie. Use the same hostname and browser to return to those records. Keep demo hosts on trusted networks. It uses a separate SQLite database under `~/.adhikar-dev`; don't use live customer data in demo mode. `QUOTE_DEMO_DIR` overrides this directory. A static file server alone cannot generate or persist quotations.

## Deployment contract

This repository originally had a browser mock only. The operator supplies Adhikar's actual authenticated RPC service. Build with `VITE_USE_REAL_API=true npm run build`. Serve `dist` over HTTPS. Forward `/api/rpc` to Adhikar's authenticated POST JSON gateway (`{method,payload}`, bearer token, result as JSON; errors as non-2xx `{code,message}`). Set `ADHIKAR_RPC` to the same trusted absolute HTTPS endpoint; its `auth.me` must verify expiry and revocation and return `{id,role,name,mobile}` with a stable string id. Never proxy to a demo server.

Run `npm ci --omit=dev` and `npx playwright install --with-deps chromium` on the API host. As a non-root user, set `QUOTE_DB` to an absolute path in a private persistent directory **outside the web root**, set `ADHIKAR_RPC`, and run `npm run quotations`. Proxy only `POST /api/quotations` to `127.0.0.1:8787` (`PORT` overrides); preserve the bearer header, allow up to 8 MiB, use an upstream timeout of at least 60 seconds and rate-limit per user. Do not log bodies or bearer tokens. Use encrypted storage and encrypted SQLite online backups. Test restore before rollout. This deployment targets one SQLite host on local disk, not replicas on a network share. Three concurrent PDF renders are allowed per process. Do not deploy Vite's dev/preview middleware.

## Data model

`server/001-quotations.sql` runs idempotently on startup. SQLite transactions reserve unique numbers per owner; counters are never decremented. The versioned contractor book contains profile, optimised images, rate catalogue, terms, settings and customer records. A versioned quotation snapshot owns project, line items, measurements, charges, branding and terms. Customer projects are linked by customer ID. Templates are reusable quotation records. PDF bytes and totals commit atomically with the locked snapshot. An unsent PDF stays Draft but is locked: use Create revision to change it. Status never changes to Accepted without an explicit action. History excludes archived records from dashboard totals. Private customer notes are not printed.

Prices use decimal quantities and integer paise. GST applies to the pro-rata discounted taxable amount; inclusive tax is disclosed but not added a second time. Manual quantities take precedence over recorded measurements. Saved images and PDF bytes are only served through authenticated owner-scoped queries.

## QA

Run `npm test` and `npm run build`. With a **fresh** `QUOTE_DEMO_DIR` and the Vite server at `BASE` (default http://localhost:5180), run `npm run qa:quotes` and `npm run qa:flow`. These create records for the two seeded contractor accounts. `npm run qa:pdf` requires Poppler (`pdftotext`, `pdftoppm`) and produces selectable PDFs and page images. `OUT` sets the artifact directory. Check native sharing and printing on target hardware; WhatsApp URLs carry only the message and never attach a PDF.
