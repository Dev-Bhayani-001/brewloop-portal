# Install BrewLoop

Open the café portal in a regular browser. Choose **Install BrewLoop** under the sign-in form or at the bottom of the menu after signing in. If the browser shows a confirmation, accept it. Otherwise follow the device instructions.

- On iPhone or iPad, open the site in Safari. Choose **Share**, then **Add to Home Screen**. Enable **Open as Web App** if shown and tap **Add**.
- On Android, open Chrome’s menu and choose **Add to Home screen** and **Install** when available.
- On desktop, use the install control in Chrome or Edge.

The app opens at sign-in. The usual role and café permissions apply. Sign out before handing over a shared device.

## Connection loss

After an online visit, a failed navigation can display a public recovery page. Wallet, bills and stock still require a connection. If the browser reports it is offline, checkout pauses. Keep the draft open while reconnecting. If a save was in progress, check the original checkout reference and bill history before retrying.

The service worker stores only the public recovery page. It skips API calls and never queues writes. The existing operator-specific pending checkout reference remains available for manual recovery.

## Hosting checks

Serve the portal at the root of an HTTPS origin. Loopback addresses also work for development on the same computer. Serve the manifest, icons, offline page and worker as static files before applying the SPA fallback. Use the correct JavaScript MIME type and allow revalidation for `/sw.js`. Keep `/api/` separate. Change the worker version when changing the offline page.

Run `node --test tests/*.mjs`, `npm run lint` and `npm run build`. Test installation on a phone with the HTTPS site, launch from the home screen, sign in, then disconnect and reload. Confirm the recovery screen appears without personal details. Reconnect and confirm the sign-in or role home screen opens.

[Apple installation guide](https://support.apple.com/en-in/guide/iphone/iph42ab2f3a7/ios) and [browser installation requirements](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
