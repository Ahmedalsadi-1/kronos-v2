# Actual Hermes settings history

Local gallery: http://127.0.0.1:9330/

The twelve entries mount the real `SettingsView` from eleven repository commits and a snapshot of the current working tree. They import that version's components, CSS, themes, icons, translations, and shared code. No settings page is recreated or replaced with a diagram. The outer version selector is a separate launcher.

`verification.json` records blob-hash comparisons against Git. All original archived Hermes files match their commits. Revision `58d7cd766` was an incomplete checkpoint: missing imported dependencies were restored verbatim from the next same-day commit. `repairs.json` lists every addition. No original file was modified for that repair.

The launcher intentionally mounts core Hermes without the optional KronTerm host provider, so injected legacy KronTerm pages do not appear. It is not a complete historical Electron build.

The browser bridge connects to an isolated installed Hermes backend on port 9331 with a separate empty home at `/tmp/kronos-history-hermes-home`. It does not connect to the working KronOS profile. Historical frontend versions share that isolated current backend, not their historical backend releases. Electron-only actions are unavailable. Browser-local appearance preferences are shared between these local versions.

- `versions/<commit>/`: actual extracted source plus the small mounting entry point.
- `screenshots/`: screenshots captured from running historical components.
- `bridge.js`: browser-to-local-backend adapter; no invented settings values.
- `serve.mjs`: Vite server with per-version Hermes aliases.
- `index.html`: live version selector and screenshot gallery.

The frontend server is running with `node design-references/hermes-live-history/serve.mjs`. Its proxy reads the isolated runtime token from `/tmp/kronos-history-backend-token`; the token is not included in the frontend or this directory.
