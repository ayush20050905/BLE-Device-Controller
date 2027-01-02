# BLE Device Controller

Vanilla HTML/CSS/JavaScript web application using the native Web Bluetooth API. No backend, dependency installation, or controller-side native app required.

## Open in VS Code
Extract the ZIP, open its BLE-Device-Controller folder with File > Open Folder in VS Code.

## Test on laptop
From the VS Code terminal:
```powershell
python -m http.server 8000
```
Open http://localhost:8000 in desktop Chrome or Edge on a computer with Bluetooth LE. Do not use the file directly or an HTTP LAN IP on Android; use HTTPS for phone testing.

## Publish on GitHub Pages for Redmi 9i
1. Create a GitHub repository, e.g. BLE-Device-Controller. Use public visibility for straightforward free Pages hosting; the code contains no credentials.
2. Upload index.html, style.css, bluetooth.js, app.js and README.md to the repository root.
3. Settings > Pages > Build and deployment > Deploy from a branch > main / (root) > Save.
4. Wait until GitHub shows the live HTTPS URL, then open that exact URL in the Redmi's Chrome. The URL will normally look like https://YOUR-USERNAME.github.io/BLE-Device-Controller/.
5. Keep the page in the foreground. Grant Chrome Bluetooth/Nearby Devices and (if needed for Android 11 or older) location permissions.

## OnePlus Nord CE 3 Lite: nRF Connect
Enable the GATT profile containing the primary service. Make sure the custom service and characteristics are active. Start the connectable legacy advertising packet with its 128-bit service UUID. The advertiser's display name is local to nRF Connect: the browser may show the real phone name or an unnamed device.
 
| Component | UUID | Properties | Initial bytes |
|---|---|---|---|
| Service | 12345678-1234-1234-1234-123456789000 | Primary | |
| Power | 12345678-1234-1234-1234-123456789001 | Read, Write | 00 |
| Configuration | 12345678-1234-1234-1234-123456789002 | Read, Write | 32 |
| Status | 12345678-1234-1234-1234-123456789003 | Read, Notify | 00 |
| Status CCCD | 00002902-0000-1000-8000-00805f9b34fb | Read, Write | 00 00 |

## Day 1 acceptance test
- Tap Scan & connect on Redmi; select the OnePlus advertising the custom service.
- Confirm the GATT server connected and all three characteristics are found in the log.
- Tap Read all values. Expected initial values: Power OFF, Configuration 50%, Status 00, if nRF Connect still holds the configured initial values.
- Tap Disconnect and verify controls disable; connect again.

## Additional controls for Day 2
- Power on/off writes 01/00 and reads the value back.
- Apply level writes one byte (0-100 decimal). 75% = 4B hex.
- Enable notifications and manually change/send a status notification in nRF Connect; verify the on-screen log.
- nRF Connect simulates GATT data. It does not automatically operate the phone's hardware or synchronize the separate Status characteristic with Power. This is not a native phone remote.

## Troubleshooting
- No devices listed: check OnePlus advertiser switch, matching service UUID in advertising data, Bluetooth, and Android permissions.
- Service/characteristic not found: check enabled GATT configuration and exact UUID/properties.
- NotSupportedError or unavailable API: Android Chrome/compatible desktop Chrome and HTTPS required; iPhone Chrome is not the target.
- NetworkError: bring phones closer, disconnect other clients, restart advertising and retry.
- Notification error: verify Notify property and a single CCCD with read/write permissions.
- Test only devices you own or have permission to control.

## Verification
Run `node --test bluetooth.test.js` if Node.js is installed. Tests use a mock GATT device, not a physical Bluetooth radio. Real two-phone testing is required.
## PWA installation and offline operation

The manifest defines the app name, standalone display mode and app icons. The service worker caches the static interface so it can load offline after a successful online visit and cache installation. All GATT traffic remains direct between nearby devices; no Bluetooth data is uploaded to the hosting server.

1. Deploy the complete folder (including manifest.json, pwa.js, service-worker.js and both PNG icons) to the existing HTTPS site. Do not upload only the ZIP.
2. Disconnect the old browser session before testing the new version.
3. Open the updated URL in Redmi Chrome, allow the initial page to finish loading, and refresh.
4. Tap Install app if available, or use Chrome's menu > Add to Home screen / Install app.
5. Launch from the home screen and verify Bluetooth availability, connection, read/write, notifications and disconnection again.
6. Optional offline test: after the page has loaded online and the cache is installed, close the app, disable Wi-Fi (leave Bluetooth on), reopen the app and confirm the interface loads. Test a fresh BLE connection only if the installed browser supports Web Bluetooth.

If installation is unavailable, continue using Chrome directly. The original URL-based project remains functional. The installed app must remain in the foreground for BLE operations; background or screen-off connectivity is not guaranteed. PWA changes have not yet been physically tested on Redmi. For future releases increment the cache version in service-worker.js.

## Updating your existing project

Back up your current VS Code folder. Copy the contents of this release folder into that folder, replacing index.html, style.css and README.md and adding the new PWA files. app.js and bluetooth.js are unchanged from the tested GitHub version. To update a manually deployed Netlify site, open that existing site's Deploys section and upload the extracted folder; this keeps the existing site URL. Commit the changed and added files to GitHub separately if your Netlify site is not connected to GitHub.

