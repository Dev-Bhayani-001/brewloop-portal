# BrewLoop iteration 13 · From checkout to closing

## Try it at the counter

Use a local demo café with mock OTP and a fresh test mobile number. The walkthrough uses the seeded Platinum café. Use an isolated database if you intend to void test sales.

1. Sign in as **Staff · counter** and open **New bill**. Type `cappu` in the menu search. Enter adds a unique match. Add another cup from the menu or quick picks. The draft should show two cappuccinos for ₹380 at the seeded prices.
2. Find a new customer by mobile number, issue a card and choose **Start a bill**. Both drinks should still be there. Save once. The guest earns stamps immediately.
3. Open **Receipt** and check the quantity, prices, reward discount if applicable and total. Use **Print receipt** to give the guest a copy. The receipt omits their name and phone number.
4. In the local demo, use **Open wallet activation** in a new tab on this computer. On a reachable site, customers can scan the QR or enter the code at `/join`. Verify the same number with the mock OTP. The existing card, stamps and sale should be in the wallet.
5. Reopen the receipt after activation. The private code should be absent. Choose **Next bill**, find the customer and tap **Repeat**. Edit the draft or save it. Repeat uses current prices and skips voids. It never applies the previous reward automatically.
6. Sign in as **Manager · Platinum café**. Open **Daily closing** and compare the bill count, discounts and net sales with **Bills → Today**. Void only your test repeat with a reason. Refresh the report and check the excluded amount and cancellation reason.

## Walk-in guests who decide to join later

1. Choose **Walk-in sale**, add items and save. Guests can skip registration entirely. Stock, sales and staff activity are recorded at checkout.
2. Open **Receipt** before leaving the confirmation screen. Eligible purchases show a private QR when mobile verification is enabled. Hand the receipt directly to the guest. A photo or extra copy can let someone else claim the bill.
3. The guest scans within 24 hours and verifies their mobile number. A new guest receives a card. Returning customers use their wallet number. A guest with an unlinked staff-issued card also enters the separate card code. No marketing consent is implied.
4. The first successful claim links this sale once and credits the original qualifying quantities for offers that are still live. Check the wallet for stamps and rewards. A void prevents a pending claim or reverses earned loyalty under the usual cancellation rules.

The QR cannot be recovered from bill history, a checkout retry or a refreshed page. In the public practice demo, use **Claim this purchase** in the original tab. Practice bills stay in that tab.

## Counter safeguards

- Quick picks rank up to four available items by quantity in recently loaded active bills. Enter does nothing on an ambiguous search unless exactly one name matches in full.
- A changed total stops checkout. Review refreshed prices and select any reward again. If an item has left the menu, rebuild the bill. A connection failure keeps the original checkout reference for recovery. Check for an existing receipt before retrying.
- A staff-issued card code lasts up to 15 minutes from issue. Only the issuing till session holds the code in memory. Refreshing or signing out loses that copy. Reprints never mint a new code. A manager can verify the guest and replace an unused code. Hand a receipt with a code only to its intended customer.
- A voided receipt cannot be prepared again. For a staff-issued card the activation code belongs to the card. Cancelling a sale reverses its benefits separately from wallet ownership.

## Reading the report

The day runs from midnight to midnight in India. Net sales are active bill subtotals less reward discounts. Later voids revise the original sale day and also appear under **Voids processed** on the cancellation day. They are deducted once. Use **Print or save PDF** to keep a dated copy. Refresh for later changes.

Estimated gross profit requires recipe costs for every unit sold. Waste and purchases are separate. **Restock now** always uses current stock. The report does not lock the ledger or reconcile cash, UPI or card payments.

## Local verification

Run `node --test tests/*.mjs` in the portal. In the server, set `API_PORT` to the local test API port and run `node scripts/test-closing.mjs` against a seeded, disposable database with mock OTP. The script creates and voids a test sale.

The browser walkthrough covered a 360 px counter, separate wallet session and manager report. A ₹380 repeat moved an empty trading day to ₹380 and a void returned it to ₹0 with the reason visible. Before a café pilot, test the live SMS provider, a phone camera on a reachable HTTPS address and the intended receipt printer.
