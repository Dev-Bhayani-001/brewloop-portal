# Reviewing BrewLoop security alerts

## A shift with eight voids

The open count rises by one when an operator crosses five voids in fifteen minutes. Three more voids in the same burst bring the case to eight events. A shift correction and a misuse of permissions can look alike. Check the evidence before taking action.

1. Open the bell or **Security alerts**. Managers use `/alerts`. Administrators use `/admin/alerts` to check all cafés and platform signals. Staff and customers have no access.
2. Choose **View 8 events**. Expand a void, open its original bill, and compare the amount, items and reason with the shift records. Use **All related changes** for connected stamp or reward changes.
3. Choose **Acknowledge** to take the case into review. The open count falls. The reviewer and time appear under **In review**. Use **Refresh** to check for fresh evidence. The list shows up to 20 recent events per case and retains the total count.
4. Choose **Resolve** after checking the facts. The case moves to **Resolved**. Filter **Activity history** by **Security alert** for the opening and review history. A new qualifying burst after resolution creates a separate case.

BrewLoop also checks rapid redemptions, failed passwords, repeated denials and CSV export requests. Platform administrators see anonymous OTP and unknown-account bursts. Failed passwords identify a targeted account, never the person attempting access. Alert timestamps use India time.

## Testing locally

Deploy the matching server migration and API first. The server's [test and deployment guide](https://github.com/Dev-Bhayani-001/brewloop-server/blob/main/docs/security-alerts.md) describes the fixtures. Start Vite with the local API URL, mock OTP and local inbox flags. Choose **Manager · Platinum café** at sign-in. Test a case, open its evidence, export that page and check the new export request in activity history. Verify the reviewer after refreshing. Sign out, switch to the other café and confirm the first café's records are absent. Use **Platform admin** for the combined view.

The bell checks every 30 seconds on visible pages, on focus and after reviews. If the badge cannot load, the bell remains a link. Use **Refresh** in the inbox to retry. Small phones keep appearance settings inside the menu. The app requires server authorization for its CSV download, card PNG download and staff card-print actions. An audit entry records the request, including when a user later cancels printing.
