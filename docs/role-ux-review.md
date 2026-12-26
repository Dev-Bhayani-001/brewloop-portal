# BrewLoop | From first visit to the owner’s numbers

**Local product review after iteration 12** · 26 December 2026

BrewLoop is ready for a supervised café walkthrough. The strongest product demonstration is a first sale with no sign-up delay. The staff member issues a card, the guest earns stamps and the owner can reconcile the same sale. Test this interaction in a real queue before assuming the interface is fast enough.

## What happened at the counter

In the local Kettle & Crumb demo, a staff member added **UX Trial Guest** without requiring a wallet account. Starting a bill from the issued card carried the guest into checkout. One ₹190 cappuccino produced progress of **1 of 7** and **1 of 5** on two eligible offers. Signing in as the platform admin showed the change below.

| Café metric | Before | After |
| --- | ---: | ---: |
| Customer memberships | 12 | 13 |
| Active bills this month | 61 | 62 |
| Net sales this month | ₹16,750 | ₹16,940 |

The previous admin screen read empty staff-side lists and showed zero customers. It now receives per-café totals from the server. A customer enrolled at two cafés counts as two memberships across the platform. Month boundaries use India time. A separate database test confirmed that voiding a transaction removes its contribution to the bill count and sales.

## Browser walkthrough

| Perspective | What I checked | Result and changes |
| --- | --- | --- |
| Visitor | Interactive demo stamp, annual pricing link, café setup, sign-in, wallet entry and recovery | The four entry pages fit a 360 px viewport. Wallet OTP and password login have distinct entry points. |
| First-time customer | Account without cards, counter issue, attempted duplicate | The empty wallet explains QR enrollment and staff help. A duplicate warning kept the draft open. |
| Returning customer | Two-café wallet, QR flip, return to card, receipts | Login lands at the top. Cards can be displayed at the counter without first scrolling back from the footer. |
| Counter staff | Customer search, item addition and removal, guest checkout, attempted inventory access | Checkout worked. Inventory redirected to staff home. Waiting rewards are grouped by guest to make room for other customers. |
| Invited staff | Temporary credentials, first-login password gate and sign-out | Password setup was required. The shared demo password was left unchanged. |
| Silver manager | Protected inventory link through login, analytics and team | Returned to inventory. Analytics presented the Gold upgrade. The invitation screen explained verification. |
| Platinum manager | Dashboard, customers, billing, menu, offers, inventory, team, activity, alerts, retention, plans, branding, analytics and account | Corrected mobile layouts and verified saved values on a direct offer link. Created an inactive offer with no end date and confirmed it stayed paused after reload. Cancelled a menu deletion and checked required fields. |
| Platform admin | Business directory, member actions, plans, history, alerts, pause and reset prompts | Mobile directories show status and actions inline. Cancelled both sensitive prompts without changing access. The first member of an empty café defaults to manager. |

**Viewport evidence** from the local browser at 360 × 780, measured in CSS pixels. Desktop spot checks used 1320 × 880. Light and dark themes were sampled.

| Page | Before | After |
| --- | ---: | ---: |
| Sign in | 394 | 360 |
| Wallet entry | 373 | 360 |
| Account recovery | 373 | 360 |
| Café setup | 366 | 360 |

Escape closes the mobile drawer and restores focus. Resizing to desktop closes the drawer. Phone layouts were also checked for controls outside the visible area, since a clipped container can conceal problems even when the document width is correct.

## Reliability changes

- Save failures for businesses, members, menu items, categories, offers and customer edits no longer trigger simulated local success. Forms retain input, show an error and guard against duplicate submissions.
- Confirmations explain the effect of a reset, access change, plan change, pause or deletion. Temporary passwords no longer stay in the member directory state.
- Workspace loading and retry states prevent a failed wallet load from looking like a new account. An application page error keeps navigation available.
- Blank offer dates are sent as null. Saved status comes from the returned offer. The previous default end date could cause an API validation failure.
- The API does not persist menu photos or self-edited profile details. The unsupported photo picker was removed and profile details are read-only. Password changes remain available to password accounts.

## Reproducible checks

Use isolated seeded local databases. The suites create synthetic data. Never target a production or shared café database.

- Portal lint, 30 Node tests and production Vite build with SMS OTP and self-service flags enabled.
- API build, lint with 88 warnings and zero errors, and 145 unit tests. The core HTTP script passed 43 checks.
- Ran all 16 server JavaScript integration scripts ending in .mjs. Coverage included OTP, two cafés, wallet claims, unregistered guests, ledger retries and voids, P0 regressions, onboarding, recovery, team permissions, ROI, consent, subscriptions, audit, alerts, stock, recipes and profitability.
- Ran SQL checks for security, inventory and audit delivery permissions. Ran simulated SMS and volume checks, including 2,501 receipts across midnight. The audit worker ran in preview mode.
- The browser demo retains one synthetic guest, a ₹190 test bill and one paused offer named UX Trial Open Dates. There was no payment processing or external messaging.

## Before rollout

1. Try the counter flow on a real Android phone and iPhone with a scanner and receipt printer. Watch staff complete a sale during a queue. Record time to checkout, wrong-customer corrections and requests for help.
2. Test lost connectivity after pressing Save on a physical till. Reconcile the receipt, stamps and stock before opening a second checkout. Automated replay and concurrency checks cover the service behavior.
3. Verify live OTP, email delivery, billing arrangements and AWS audit delivery in the intended environment. Local mocks and offline payload tests leave delivery unverified. The historical upgrade SQL fixture was outside this fresh-database run.
4. Test with keyboard and screen reader users. One early direct-link registration draft closed unexpectedly during local testing. A repeat held the draft across a refresh interval, viewport changes and a duplicate warning. Watch for recurrence before rollout.

## Recommended next product work

| Priority | Improvement | What to measure in a pilot |
| --- | --- | --- |
| 1 | Give the customer a clear claim step on a printed receipt, with a short-lived private link separate from the public card number. | Fraction of first-sale guest cards claimed within a day and duplicate enrollments |
| 2 | Give owners a closing report with net sales, voids, missing recipe costs and stock below refill level. | Time spent reconciling the day and unexplained differences |
| 3 | Test a first-week setup checklist with one local owner, from publishing a menu to the first returning customer. | Time to first paid bill and cafés that see a second visit in week one |
