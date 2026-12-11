# Adhikar 2.0: redesign report

## 1. Audit of the previous app

Stack: Vite 6, React 19, plain CSS, lucide-react (a working copy had partly moved to Phosphor), DM Sans. There was no router library, backend, authentication, tests or lint config. The baseline screenshot is `docs/screenshots/before/home.png`.

Problems found:

- **Structure.** One 2,800-line `App.jsx` and a 3,700-line stylesheet held every screen. State lived in `localStorage` hooks inside the component tree.
- **Roles.** There were no roles, login or route protection. Every user saw every feature.
- **Data.** Balances were changed directly in UI state, and "claiming" a tour subtracted points locally. Nothing stopped duplicate claims or duplicate QR credits.
- **Design.**
  - The header was a saturated orange slab, and white text on it failed contrast (`#FA6A42` on white is 3.0:1).
  - All eight shortcuts used identical icon tiles.
  - The tours carousel used tier pills.
  - About 20 override blocks had piled up in the stylesheet from iterations on the glow.
- **Coverage.** "Coverage" was a material calculator (area × bed thickness × rate → bags). That definition was kept, see section 2.
- **Calculator rates.** The rates were already labelled as demo assumptions and still are.

## 2. Design decisions

Skills read before starting: `emil-design-eng` and `unslop`, from `~/.claude/skills`. The project had no design-system or frontend skill of its own.

**Direction**

- **Product:** loyalty and business tools for Indian construction professionals.
- **Character:** warm, grounded, exact.
- **World:** site work at golden hour, cement and terracotta, with travel as the reward.
- **Moments:** the points balance on a calm orange-to-white sky gradient, and destination photography on the next-reward card.
- **Signature:** one progress line, used the same way everywhere: "x more points to unlock".

**Colour**

- I used the brief's tokens, with two changes after contrast checks:
  - Muted text is `#737373`. `#858585` measures 3.7:1 on white.
  - Warning text is `#96600F`. `#A86B12` measures 4.4:1.
- `#F34312` (3.7:1 with white) is used only for fills, progress bars and icons. Text-bearing buttons use `#CB350D` (5.2:1).
- The hero gradient keeps every text-bearing area at or above `#C9461C` (4.8:1 with white).

**Hierarchy**

- Dashboards follow the brief's priority order: points, next reward, business, team, then resources.
- The architect dashboard puts lead previews where the contractor's team block sits, so there is no empty gap.

**Tours**

- The page is editorial: full-width photography, text below the image and never on top of it, and one featured tour closest to qualifying.
- The qualification deadline, claim deadline and travel dates are always shown separately.
- Accommodation that isn't confirmed shows "Accommodation to be announced".

**Points rules**

- Tours count campaign-window qualifying points and deduct nothing.
- Gifts use available points and deduct them when claimed.
- Both rules come from the campaign data (`pointBasis` and `deduction`), and every confirmation states which one applies.

**Coverage**

- I kept the existing meaning (the calculator), labelled "Coverage calculator" for contractors and architects and "Material calculator" for mistris.
- Its consumption rates are marked as placeholders on screen until approved data sheet values exist.

**Navigation**

The navigation is a floating glass dock, ported from the existing spec in `src/mobile-navigation.css` and `App.tsx` (now `src/components/BottomNav.jsx`). It has three tabs in one glass capsule with a sliding glass pill, plus a round More button that opens a sheet.

| Role | Dock | More |
| --- | --- | --- |
| Contractor | Home, Rewards, Business | Team, Profile, Points history, My claims, Notifications, Help |
| Architect or engineer | Home, Rewards, Business | Profile, Points history, My claims, Notifications, Help |
| Mistri | Home, Scan, Wallet | Products, Material calculator, Profile, Notifications, Help |

Adaptations to the spec:

- The dock is `position: absolute`, not fixed, so it stays inside the phone frame on desktop.
- The fade uses `var(--bg)` instead of `#f2f1ed`, so it matches both light and dark mode.
- A dark glass variant was added.
- The pill snaps into place on first render, then slides on later changes.
- A `ResizeObserver` re-measures the pill when fonts load or the language changes.
- Switching tabs replaces the history entry.

**Motion (Emil Kowalski)**

| Motion | Value |
| --- | --- |
| Page entry | 220 ms fade and 6 px rise |
| Press feedback | `scale(0.97)` at 140 ms. Dock tabs use `scale(0.94)` per the nav spec |
| Dock pill | 520 ms `cubic-bezier(0.3, 1.35, 0.5, 1)`, transform and width only |
| Sheet open | 280 ms with the iOS drawer curve |
| Sheet close | 200 ms (exit is faster than entry) |
| Sheet drag-to-dismiss | Velocity-based, with damping when dragged upwards |
| Progress fill | 420 ms, transform only, and only when the value changes |

- There are no looping animations, no confetti and no parallax.
- `prefers-reduced-motion` removes movement and keeps meaning.

**Copy**

- A screen-by-screen copy pass cut subtitles, helper paragraphs and duplicated facts. Labels are one to three words (for example "10,000 points to go", "Qualify by", "You get"). Detail screens no longer repeat information already shown in the header.

- Sentence case everywhere and no uppercase labels.
- Plain statements, Indian number formatting and tabular figures for points, money, countdowns and percentages.
- No emoji are used as icons. All icons come from Lucide.

## 3. Features completed

- **Authentication**
  - Splash screen that resolves the session.
  - Mobile login with +91, validation, numeric keyboard and autofill, network and invalid states, and language choice.
  - OTP with autofill and paste through a single input, the Web OTP API where supported, a resend countdown, and incorrect, expired and too-many-attempts states.
  - Role selection, which the server locks after the first choice.
  - Profile setup.
- **Role protection.** Every route declares its roles and the shell refuses others. Every API endpoint checks the role again, so a URL alone never grants access.
- **Dashboards** for contractors, architects and mistris, each with its own content and layout.
- **Tours**
  - Filters: all, in progress, eligible, claimed and upcoming.
  - A featured tour and a full detail page with hero, qualification, about, inclusions and exclusions, accommodation, a disclosure itinerary, activities, dining, destination with a map link, important information, RM card and a sticky state-aware action.
- **Gifts.** Catalogue with filters, a wide featured card and a detail page with progress, availability, delivery and warranty.
- **Claim flow**
  - Confirmation sheet showing deduction and balance after the claim.
  - Variant, fulfilment and address for gifts. Meal preference for tours.
  - An idempotency key per sheet opening.
  - The server re-validates eligibility, availability, timing and duplicates.
  - A success screen, then tracking.
- **My claims.** List and detail with a timeline of real events only, a next-step explanation and the RM.
- **RM notifications (mock).** Every valid claim creates a record for the assigned RM with all the fields in the brief. The developer console lists them and can move claims through every status, with notes. Changes reach the customer's claim, reward status and notifications.
- **Mistri leaderboard**
  - 50 linked mistris.
  - Period: today, week, month and all time. Metric: earned or redeemed.
  - Search, sort and load more.
  - Subtle highlight on the top performer.
  - Shows "—" when there is no activity instead of inventing it.
  - Matches the brief's example: Rajiv 156 redeemed (150 today), Paramjit 70, Ravi 50.
- **Mistri detail.** Lifetime and period totals, last active, and an activity list with earned and redeemed kept separate. No payment details are exposed.
- **QR scan**
  - Camera through `getUserMedia`, the native `BarcodeDetector` and torch where supported.
  - Typed codes as a fallback.
  - Permission-denied and no-camera states.
  - Invalid, expired, already-redeemed and network results.
  - Haptic feedback, and a success screen with product, points, new balance and reference.
- **Wallet.** Available, pending or reserved, redeemed and lifetime balances. History grouped by day with all, earned and redemption filters. Transaction detail explains failed and reversed payments and whether points were restored.
- **Cash redemption.** Three steps: amount (with redeem all, limits and a live preview), payment method, then confirmation. The draft survives a detour to add an account. The confirm step is idempotent, and the request screen shows "Redemption requested", not "money received".
- **Bank and UPI**
  - Bank form with field validation, confirm-number matching and live IFSC lookup. The bank name shows only once resolved.
  - UPI verification before saving.
  - Masked display, and removal that is blocked while a redemption is in progress.
- **Business tools**
  - Hub, leads with status and city filters, and lead detail with status updates, relevant products, call action and RM.
  - Marketing assets with search, categories, preview, download and share.
  - Product catalogue and detail.
  - Calculator with stated assumptions.
- **Account**
  - Memories gallery.
  - Notification centre with deep links and mark-all-read.
  - Profile with RM, language, appearance (system, light or dark), notification preferences, account information and terms.
  - Support screen with FAQs for each role.
  - Logout.
- **Dark mode** through semantic tokens. **English and Hindi**: navigation, authentication and key labels are translated today.

## 4. Components

- **Shell:** App shell, `BottomNav`, `TopBar`, `PageTitle`, `Section`, `StickyBar`, `Sheet` (bottom sheet), toasts.
- **Primitives:** `Button`, `IconButton`, `Field`, `Segmented`, `Filters`, `Row`, `KeyValue`, `Disclosure`, `Notice`, `Avatar`, `Img` (lazy, fades in when loaded), `Skeleton`, `LoadingList`, `EmptyState`, `ErrorState`, `Async`.
- **Rewards:** `RewardProgress`, `RewardCountdown` (re-checks the server when the deadline passes), `RewardStatus`, `RewardTiming`, `TourCard`, `GiftCard`, `ClaimStatus`, `ClaimTimeline`, `ClaimRow`, `ClaimFlow`, `RewardAction`, `RmCard`, `DetailHero`.
- **Other:** `TxRow`, `TxStatus`, `Logo`.

Shared logic lives in `lib/rewards.js` (progress, status, countdown and sort), `lib/format.js` and `lib/validation.js`.

## 5. Backend integrations

**Preserved:** none existed. The original images and product data were kept.

**Mocked, needing real services:**

- OTP delivery and verification. The fixed code `123456` is available only in development and demo builds.
- Accounts and roles, the points ledger, campaign qualification, claims, and RM notifications with the RM dashboard (the developer console stands in for it).
- QR code registry, payment methods and IFSC lookup (a small directory of bank codes), UPI name verification, and payouts (settled by hand in the developer console).
- Notifications, leads, assets (downloads are clearly labelled placeholder text files) and support contact numbers.

## 6. Test results

**Vitest: 40 tests pass across 2 files.**

| Area | What is covered |
| --- | --- |
| Progress | 83.33% and 10,000 remaining for Thailand. 100% cap. Never rounds up to 100% early |
| Reward status | Below, exactly at and above the requirement. Expired, upcoming, unavailable, claimed |
| Countdown | Days, hours on the last day, closed |
| Formatting | Indian grouping (1,25,000 and ₹1,50,000). Masking |
| Validation | Mobile, IFSC, account number, UPI, redemption amount |
| Authentication | Incorrect OTP with attempts left, lockout after five attempts, expiry, invalid number, role locked after the first choice |
| Access | Architects blocked from the team, mistris blocked from tours, contractors see 50 mistris with no payment fields |
| Claims | Eligible at exactly the required points with one RM notification. Idempotent replay. Duplicate rejected. Expired. Status changes reach the customer. Gift deduction. Unavailable gift |
| QR | Credited once. Duplicate, expired and invalid codes rejected |
| Redemption | 5,000 − 4,000 leaves 1,000. Replay safe. Over-balance rejected. Failed payment restores points |
| Bank and UPI | Bad IFSC, failed UPI verification |
| Network | Offline leaves no writes |

**Playwright walkthrough (`npm run qa`).** It covers authentication, all three roles, the claim flow end to end, scanning including a duplicate, redemption end to end, adding a bank account, the blocked-route screens, dark mode, and 320 px screens. It saved 50 screenshots to `docs/screenshots/after`. The final run had no console errors.

**Production build passes.** It produces 445 KB of JavaScript (130 KB gzipped) and 59 KB of CSS.

**Not done:**

- There is no lint config or TypeScript in the project, so neither check could be run. I did not add them.
- No automated accessibility audit (axe) was run.
- No physical phone was used.

## 7. Quality review (self-assessed, against the brief's weights)

| Category | Weight | Score | Notes |
| --- | ---: | ---: | --- |
| Visual craftsmanship | 20 | 17 | Consistent tokens and calm hierarchy. Photography carries the reward screens. Gift photos vary in style |
| User experience | 20 | 17 | Clear next actions on every screen. Hindi is partial |
| Functional completeness | 20 | 16 | Every flow works end to end against the mock. Real integrations are pending by design |
| Information hierarchy | 10 | 9 | Priority order follows the brief |
| Accessibility | 10 | 8 | Contrast verified, labels, 44 px targets, focus rings, status never shown by colour alone. No axe run or screen reader test |
| Interaction quality | 10 | 9 | Follows the skill's timings, curves and interruptibility rules |
| Performance | 5 | 4 | Lazy images. The bundle is not split by route |
| Design consistency | 5 | 5 | One component set across all roles |
| **Total** | | **85** | |

The 95 target is **not** met, so I'm not claiming it. What would raise the score:

1. A real backend, including camera QR decoding on iOS Safari, where `BarcodeDetector` is unavailable. A WASM decoder would cover it.
2. A full Hindi translation.
3. An axe audit and a VoiceOver/TalkBack pass.
4. Route-level code splitting.
5. Consistent studio product photography for gifts.
6. Review on physical devices.

## 8. Remaining limitations

- All content is sample data: campaigns, hotels, leads, coverage rates, RM and support contacts.
- Hash routing is used so deep links work on any static host.
- The previous prototype is kept in `src/legacy/` for reference and isn't imported. `@phosphor-icons/react` is still a dependency only because the legacy files import it.
