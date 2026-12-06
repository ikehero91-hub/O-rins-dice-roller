# O’rin’s Dice Roller: Pocket Edition

A beginner-friendly, mobile-first dice roller. Version 0.1 uses plain HTML, CSS,
and JavaScript: no framework, build step, account, or external runtime dependency.

## Start locally

1. Install Python 3 if needed.
2. Open a terminal in this folder and run `python3 -m http.server 8000`.
3. Open <http://localhost:8000> in your browser.
4. Wait for “Ready for offline adventures.” before testing offline mode.

Use a local server, not a double-clicked `file://` URL. Service workers require
HTTPS or localhost. A phone accessing your computer's plain HTTP LAN address can
show the app, but cannot register its service worker; use an HTTPS site for full
iPhone testing.

## Files and how they work

- `index.html`: page structure, accessible labels, dice buttons, result and history.
- `styles.css`: responsive dark theme, maroon and gold colors, safe-area spacing,
  visible keyboard focus, and reduced-motion support.
- `app.js`: random-number generation, result messages, history, and worker registration.
- `manifest.webmanifest`: app name, relative start URL, display mode, and icons.
- `sw.js`: caches all app assets for offline use after a successful first visit.
- `icons/`: editable SVG source, 192px and 512px PNG icons, and an Apple 180px icon.
- `tests/check.cjs`: optional automated browser and random-number checks.

Buttons roll immediately. d100 returns **1–100**, including 100 (never 0).
History lists the newest five rolls first and resets when the page reloads.
Only d20 triggers natural 20 celebrations or natural 1 jokes. Secure random values
use `crypto.getRandomValues` with rejection sampling: values in the incomplete
upper interval are discarded before taking a remainder, avoiding modulo bias.
Older browsers without this API fall back to `Math.random`, which is not secure.

## Test the app

With the local server running:

1. Tap every die and confirm each result is between 1 and its number of sides.
2. Roll at least six times; confirm only five entries remain, newest first.
3. Test keyboard Tab and Enter/Space. Check that focus is visible.
4. Use browser responsive mode at 320, 375, 390, and 430 pixels wide; confirm
   buttons fit without horizontal scrolling and remain easy to tap.
5. In browser developer tools, inspect Application → Manifest and Service Workers.
   Confirm the worker activates and the app assets appear in Cache Storage.
6. Switch the browser's Network panel to Offline, reload, and roll again.
   Restore the connection afterward. An initial online visit is required.
7. On a real iPhone, check portrait/landscape, safe areas, VoiceOver announcements,
   and Home Screen launch. Desktop Chromium checks do not replace Safari testing.

Optional automated checks require Node.js, Playwright, and Chromium. Install
Playwright with `npm install --no-save playwright`, then run
`node tests/check.cjs` while the server is running. The script expects Chromium at
`/usr/bin/chromium`; adjust `executablePath` for your machine. It also regenerates
the PNG icons from the SVG. It verifies random boundaries and rejection sampling,
all dice, history length/order, forced natural 1/20 outcomes, mobile widths,
touch target sizes, and an offline reload. It saves a preview to
`/tmp/orins-dice-mobile.png` (adjust this path on Windows).

## Publish with GitHub Pages (when you are ready)

Nothing has been published automatically.

1. Create a GitHub repository, for example `orins-dice-roller`.
2. Upload `index.html`, `styles.css`, `app.js`, `sw.js`,
   `manifest.webmanifest`, and the entire `icons/` folder to the repository root.
   The README and tests may also be included. Do not upload `node_modules`.
3. In the repository, open **Settings → Pages**.
4. Choose **Deploy from a branch**, then **main** and **/ (root)**. Click **Save**.
5. Wait for GitHub's Pages deployment to finish. Visit the URL shown there,
   usually `https://YOUR-USERNAME.github.io/orins-dice-roller/`.
6. Confirm HTTPS is enabled, the manifest loads, and the worker activates.
   Repeat the offline test at this URL.

All app paths are relative so the app also works under a repository subdirectory.

## Add to an iPhone Home Screen

After publishing to HTTPS, open the site in Safari. Wait for offline readiness,
then use **Share → Add to Home Screen → Add** (wording varies by iOS version).
Launch the new icon once while online, then test reopening it in airplane mode.
The manifest supplies standalone display metadata; iOS installation is manual.
Offline storage can be cleared by the user or evicted by the browser, so reconnect
and revisit the site if offline use stops working.

## Updating the app

Whenever you change app files, bump `CACHE_NAME` in `sw.js` (for example,
`orins-pocket-v2`) before uploading. Add any new offline files to `ASSETS`.
The new worker downloads its cache, then waits until existing app tabs/windows
close before activating. Close every open copy and reopen the app to see the update.
For development, use developer tools to unregister the worker and clear site data
if cached assets obscure your edits. This also removes offline availability until
the next successful online visit.

## Server-free checks and upload package

Run `node --check app.js`, `node --check sw.js`, and
`node tests/static-check.cjs` without starting a server or installing packages.
These check syntax, deterministic dice boundaries and rejection sampling,
manifest metadata, PNG sizes, and the existence of every cached asset.
They do not prove browser installation, offline caching, or the visual layout.

A ready-to-upload copy is provided as `orins-dice-roller-v0.1.zip`. Extract it
on your computer, then upload the extracted files and `icons` folder to your
GitHub repository root. Do not upload just the ZIP: GitHub Pages needs the
individual files. Follow the publishing instructions above when ready.
