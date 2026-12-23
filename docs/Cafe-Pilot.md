# BrewLoop | The second coffee

**Two-day decision** — Can an independent café give a first-time guest a reason to return without slowing the queue? Run a supervised rehearsal with synthetic customers. Keep real phone numbers and money out until production verification and recovery have been tested.

## The three-minute owner demo

1. Open [the calculator](http://127.0.0.1:5184/demo). Ask the owner for their average ticket and variable costs before showing an estimate. At ₹200 and 60% contribution margin each extra paid visit contributes ₹120. With ₹600 in monthly rewards and a hypothetical ₹900 monthly fee, 13 extra visits cover ₹1,500. Move visits to zero to show the downside. The fee is an assumption.
2. At [the counter](http://127.0.0.1:5184/login), register Dhruv by phone and ring up his first eligible coffee. He can leave without signing in. Keep his claim link. In a separate browser profile open it, verify the local test OTP and check his receipt and stamp. Repeat via the café QR with another fake phone. Scan twice and confirm the same card.
3. Close the sale with a question. “Would you try this for one shift, and what would you need to see to pay for a second month?” Record the owner's own threshold before discussing price.

## Why this pitch

[Loopy Loyalty](https://loopyloyalty.com/faq/) supports QR enrollment and saving a digital stamp card to Apple or Google Wallet. A QR alone is a weak reason to switch. Test whether delayed signup solves a real queue problem. [Square](https://js.squareup.com/help/us/en/article/6467-view-your-square-loyalty-metrics) lets owners compare spend, sales and visits by date and location. Start with verifiable receipts. A second bill can be a split order, so count return days separately before claiming retention.

These are product references. No owner interviews, conversion data or willingness to pay have been established.

## Run the trial

| When | Exercise | Proposed decision rule |
| --- | --- | --- |
| Day 1 morning | Set up two café teams, distinct menus and rewards. Test the same phone at both. | No staff access across cafés. Separate balances and receipts. |
| Day 1 afternoon | Alternate ten staff-assisted and ten self-service attempts. Time from invitation to resumed checkout. Track claim completion separately. | At least 9 of 10 per route finish unaided. Median added counter time under 15 seconds. |
| Day 2 morning | Simulate a lost reply, retry, void, then compare totals across a date boundary. | Exactly one receipt per checkout. Zero unexplained rupees or stamps. |
| Day 2 afternoon | Show five owners either the counter first or the calculator first. Ask them to explain break-even in their own words. | Two scheduled trials justify a longer pilot. This small sample guides interviews only. |

Record café alias, route, elapsed seconds, claim completed, duplicate, failure step and next commitment. Avoid personal data. In a longer trial measure the share of first-time buyers returning on a different day within 14 days, allowing a full observation window. Compare similar weekday cohorts. Track reward costs across all customers. Do not attribute every return to BrewLoop.

## Engineering evidence and release order

- Apply the API migration and deploy API changes before the portal. Both use feat/cafe-operations. The optional experiment/owner-demo portal branch adds the calculator and login link.
- On a disposable local seeded server run API_PORT=34344 node scripts/test-ledger.mjs. Two simultaneous requests returned one bill with two stamps. Twenty-five two-item receipts totalled ₹10,500. Voiding one left ₹10,080. Changing a reused order or replaying a void was rejected.
- Chrome checks on mixed fixtures found 27 active receipts today worth ₹10,720 and 28 in the month worth ₹11,140. At 360 pixels the second ledger page showed line items and the manager action. The calculator showed a ₹1,500 loss at zero extra visits and ₹900 surplus at twenty.
- The retry key survives retries of the same checkout on the open page. After a reload, check Bills before re-entering an uncertain payment. Persist pending checkout identities and test recovery after browser restart before live use.
- Reports verify up to 2,500 receipts. Use Bills above that limit. Reward previews depend on loaded customers. Customer directory coverage and customer detail history need separate pagination checks. Move reporting and reward counts to server aggregates before scale. Align server and café time zones before testing midnight close.
- Replace mock OTP with a delivery provider and test expiry, rate limits, account recovery and phone access on physical devices. The current QR and OTP UI runs only in local development. Verify hosted HTTPS, migrations, backups and restore, monitoring and rollback before public launch.

## Next bets in order

1. A printable claim slip with a short-lived QR for the first stamp. Measure how many guests claim without staff help.
2. A weekly owner digest with distinct return days, reward cost and net sales. Reconcile it against Bills before sending anything.
3. A one-tap wallet pass if guests struggle to find their card again. Test retrieval time before building both wallet integrations.
