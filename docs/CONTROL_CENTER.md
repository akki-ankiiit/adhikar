# Adhikar Control Center

## Local workflow

Run `npm ci` and `npm run dev` on Node 22.13+ (22.x). Use the URL printed by Vite. `/admin` and `/` open Control Center; `/app#/` and existing `/#/...` links open the partner app. Use the same origin for both. Vite development and preview use `~/.adhikar-dev` or `QUOTE_DEMO_DIR`. Loopback clients share a development store; non-loopback clients receive browser-scoped workspaces. Development grants a local operator session and creates illustrative scan history. Use only test data there. `VITE_USE_MOCK_API=true` is the old offline partner prototype, disconnected from Control Center.

1. In **Reward Schemes**, create a contractor scheme with a current IST start, future end, bags as the unit, target 5,000, reward amount 5,000 or 10,000 and automatic bonus points. Add optional artwork or a title at Banner design. Publish.
2. In **Generate Coupons**, upload or drop a PNG (up to 12 MB and 16 megapixels) or use the built-in artwork. Position the QR and printed code by dragging, using arrow keys or entering exact pixel coordinates. Print a sample at actual size to check alignment. Set product, batch, quantity (1–1,000), points, verified bags and optional IST expiry. For a short local test use two test coupons representing 2,500 bags each. In production use only confirmed product quantities; zero grants no bag credit.
3. Open `/app#/`, sign in locally as `9876500003` with OTP `123456`, and redeem both codes. Grant or decline location. Check **Coupon Monitoring** and **Points Transactions**. Retrying a code as a fresh scan records a duplicate without another credit. Reviewing a duplicate cannot turn it into a valid purchase.
4. Sign in as `9876500001` to see the linked contractor's progress and wallet. `9876500002` is an architect and should not see a contractor-only offer. For architect credit, Operations can assign an architect to a contractor under **Users → profile → Manage targeting and business details**. This applies to future verified scans for that contractor. Engineers use the existing architect login role with the engineer profession set in that form.
5. Inspect the campaign's participant list and select a participant for the underlying scans. Manual awards appear under **Points Transactions**. Operators must confirm physical fulfilment; the system does not ship gifts or book travel. Banner placement, priority, analytics and status are managed in **Banner Management**.

## Mason scanner

Use **Profile → Scan QR code** or the Scan tab. Allow camera access when prompted. Live video requires HTTPS or localhost; on a phone, a plain HTTP LAN address cannot start the browser camera. Use **Photo** for a saved QR or **Enter code** for the printed code. For team QR codes, use **Join a Contractor → Scan QR code**. The app opens the invitation for confirmation.

For local testing, issue coupons and scan in the same development workspace. Private demo workspaces on different devices do not share issued coupons. Use the shared persistent API for cross-device tests. The preview and sample PDF are for print checks only; use the issued PDF or PNG to earn points.

## Cash redemptions

Open **Cash Redemptions** as Super Admin or Finance and Rewards Manager. In development, use the mason login above and submit a request at `/app#/redeem`. The development wallet starts with ₹50,000 of test funds. Production starts at ₹0. Manual review is the default. Auto-accept only covers new requests within the available balance; review existing and underfunded requests manually. Deposits never trigger queued payouts.

Submission holds partner points. Approval reserves wallet funds before sending. Rejection requires a reason and returns points. A confirmed failure restores both balances. Pending or uncertain transfers retain their reservations; use **History → Check transfer** to resume or reconcile them using the original ID. This is a manual recovery step after a timeout or server restart. Decisions, mode changes and funding appear in Activity Logs.

### Live payout gateway

Configure `ADHIKAR_PAYOUT_URL` on the persistent API host with an HTTPS adapter for your provider. It receives JSON POST requests with `Authorization: Bearer <ADHIKAR_PROVIDER_TOKEN>`. Amounts are whole INR, not paise. The adapter must authenticate the merchant and implement:

- `action: "verify"` with `upi` or `account` and `ifsc`: verify the destination and return `{verified:true,name}` with the account holder's name.
- `action: "deposit"` with `reference`: look up a settled credit to this dedicated merchant wallet. Return `{reference,status:"settled",currency:"INR",amount}` only for its unique canonical deposit reference. Do not allow aliases or credit unrelated transfers. Enter that reference in **Add funds**. The server only credits each reference once.
- `action: "transfer"` with `{id,amount,currency:"INR",destination}`: send to the verified bank account or UPI address. Use `id` as a durable provider idempotency key, including for concurrent calls. Repeated submissions must return the existing transfer status. Return `{id,status}` where `completed` means settled, `failed` means definitively unpaid and irreversible, and `processing` means unresolved. Never report an ambiguous timeout as failed. Account for fees outside this dedicated balance.

## Bulk printing

Use **Generate Coupons → Customize QR** to choose a preset or adjust the pattern, corner frame, center shape and ink colors. **Logo** accepts a PNG up to 2 MB and switches to high error correction. **Print** controls the clear border, rotation and error correction. The editor checks contrast and decodes a sample at the selected size before applying the design. Download a sample PDF and scan an actual-size print before issuing the batch. The design applies to both PDF and PNG output; changing it does not change the underlying redeemable codes.

Confirming generation activates the entire batch in one transaction. Each QR encodes exactly the printed ten-character code, drawn randomly on the server from uppercase A–Z and digits 1–9 excluding O. The inventory ID is separate. The database enforces uniqueness and still accepts existing legacy codes. Download the multi-up A4 PDF, full-resolution PNGs in ZIP archives, or the ID/code CSV. For large artworks enable multiple downloads for the PNG archives. Use the code, not the inventory ID, for manual redemption.

Artwork is processed locally. Keep the source PNG to reselect it after refreshing. A random print key in tab session storage allows the issuing operator to resume the same encrypted batch for up to 24 hours without creating a second run. Older encrypted outputs are cleared on subsequent generation; request identifiers remain to prevent replay. Save your print files before closing the tab or starting another batch. Treat them as redeemable inventory. Reprinting produces the same codes, not extra credits.

## Production deployment

### Render and Vercel

1. [Deploy the Blueprint](https://render.com/deploy?repo=https://github.com/akki-ankiiit/adhikar) from `main`. Review the paid Starter service and 1 GB persistent disk in Singapore. Keep one instance: both SQLite files live on its `/var/data` volume. A new disk starts empty; if migrating existing records, restore consistent database backups before accepting traffic.
2. In Render, enter `ADHIKAR_ADMIN` (first operator's ten-digit mobile, no country prefix), `ADHIKAR_SMS_URL` and `ADHIKAR_PROVIDER_TOKEN`. The SMS endpoint must accept the bearer token and JSON contract below. Configure `ADHIKAR_PAYOUT_URL` separately before enabling real payouts.
3. After Render reports **Live**, open `https://<assigned-host>.onrender.com/healthz`. Expect `{"status":"ok"}`. This checks server startup, not SMS delivery.
4. Set Vercel's Production `ADHIKAR_ORIGIN` to the assigned Render HTTPS origin without `/healthz` and redeploy the frontend. Test `/admin` with the first operator's mobile and a real OTP.

### Server configuration

The original repository had a quotation SQLite service and browser-local loyalty fixtures, without a production loyalty database or SMS provider. The new server starts with empty loyalty data and uses the existing product catalogue in `src/data/seed.js`. Confirm that catalogue, the business eligibility rules and any authoritative historical import separately before activation. No browser balance or session is imported. Live payments require the gateway described above. Lead simulations are disabled on the production API.

Run `npm run serve:api` on a persistent Node host behind an HTTPS reverse proxy. The service listens on `127.0.0.1`. Forward `/api/rpc` and `/api/quotations` with the Authorization and Content-Type headers intact. Use a private local volume with restricted filesystem permissions; keep the SQLite files outside the web root and take consistent SQLite backups including WAL changes. Do not use ephemeral serverless disk or shared network filesystems. `server/002-loyalty.sql` runs transactionally for business writes via the service; its idempotent schema DDL is applied on opening the database. `001-quotations.sql` remains managed by the quotation service. Use separate development and production files.

| Variable | Scope and value |
| --- | --- |
| `ADHIKAR_DB` | API host: absolute path to the persistent loyalty SQLite file. |
| `QUOTE_DB` | API host: existing private quotation database path. |
| `ADHIKAR_ADMIN` | API host: ten-digit Indian mobile number for the first Super Admin on a new database. Changing it later does not grant access. Manage operators under Settings. |
| `ADHIKAR_SMS_URL` | API host: HTTPS endpoint accepting JSON POST `{ "mobile": "...", "code": "..." }`, returning 2xx on delivery acceptance. |
| `ADHIKAR_PROVIDER_TOKEN` | API host only: bearer token for the provider endpoints. Keep it out of client variables and logs. |
| `ADHIKAR_GEOCODE_URL` | Optional API host HTTPS endpoint accepting `{ "lat": number, "lng": number }` and returning `{ "city": string, "state": string, "area": string }`. Without it, GPS fixes retain coordinates and accuracy only. No fix is invented if permission or lookup fails. |
| `BANNER_HOSTS` | API host: comma-separated exact approved external HTTPS hosts, without schemes or paths. Empty denies external destinations. |
| `PORT` | API host: defaults to `8787`. |
| `ADHIKAR_HOST` | Listen address, default `127.0.0.1`. The Render Blueprint sets `0.0.0.0` for Render's managed HTTPS proxy. |
| `ADHIKAR_ORIGIN` | Vercel server functions: HTTPS origin of the persistent host, not the Vercel frontend itself. `api/rpc.js` and `api/quotations.js` proxy to this origin. Not needed for direct same-origin reverse proxy deployments. |
| `VITE_MAP_TILES` | Optional public tile URL template with `{z}/{x}/{y}`. Defaults to OpenStreetMap tiles. Use an approved provider for deployment; tile requests disclose the viewed region to that provider. |
| `ADHIKAR_RPC` | Legacy quotation-only host: external HTTPS identity RPC if `ADHIKAR_DB` is omitted. With both databases configured the service resolves sessions locally. |

In Vercel → Project Settings → Environment Variables, set `ADHIKAR_ORIGIN` for **Production** to the API origin alone (for example, `https://api.example.com`, without `/api/rpc`). Redeploy after saving. Open `/admin` in a private window: the operator sign-in form confirms the API responded with an authentication challenge. For a service-unavailable message, check the `/api/rpc` function logs for `Adhikar proxy:`. Use a separate staging API for previews.

Build with `npm run build` without the mock flag. Serve `dist/` with SPA fallbacks for `/admin` and `/app` (included in `vercel.json`). Use HTTPS for camera and geolocation. Enforce request and SMS rate limits at the public edge. Restrict database files and exports to authorized staff; they contain contact and location information. Configure retention and backups at the hosting layer. Do not expose the Vite development middleware on a production origin.

## Accounting and reporting

- All dates and monthly boundaries are in Asia/Kolkata. A campaign starts inclusively and ends exclusively. Verified scans made during active periods contribute according to the at-scan team, product, targeting and batch. Publication does not backfill earlier purchases. Published rules are locked; pause or archive and create a new scheme to replace them. Configurations and status changes are recorded in the audit log.
- A flagged valid coupon is held pending review. The event and its targeting snapshot are stored; points and progress wait for approval. Rejected, inactive and duplicate attempts grant no credit. Location change alone never creates a debit. Operators can inspect scan timestamps and the original team even after membership changes.
- SQLite `BEGIN IMMEDIATE` serializes competing redemptions. Unique indexes guard coupon reservations, request keys, awards and associated ledger credits. Wallet balances derive from the ledger. Highest-only milestones pay the incremental difference; cumulative milestones pay each configured amount. Repeat limits apply to full reward cycles across the scheme, including monthly periods.
- Overview compares the selected period with the preceding equal-length period. Generated and unredeemed counts use issue dates; unredeemed inventory excludes inactive, held and used coupons. Scans count successes; points include all credits. Active users have ledger or verified purchase activity. The dashboard refreshes every 15 seconds and partner offers every 10 seconds. Monitoring pages contain 25 records, map pages up to 5,000 and CSV requests 500 at a time. Overview exports scan activity. Scheme drawers export participant progress.
- `npm test` covers the existing app and database scenarios in `server/loyalty.test.js`, including concurrent workers, transaction rollback, OTP authorization, manual awards, targeting and fraud review. Run `npm run build` and verify the real provider integrations on staging before deployment.
