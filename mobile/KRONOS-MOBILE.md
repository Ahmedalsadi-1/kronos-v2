# KronOS mobile app (Labs)

The mobile app implements the approved charcoal chat, sessions drawer, and spatial canvas. It uses the existing
React/Vite/Capacitor iOS project, the desktop Hermes JSON-RPC client and session types, the existing paired host store,
and KronOS's `wsh` workspace and widget commands. It does not embed mockup screenshots or generate assistant replies.

## Run

From the repository root:

```bash
npm --prefix mobile run dev
npm --prefix mobile run build
npm --prefix mobile test
npm --prefix mobile run test:host
npm --prefix mobile run ios:sync
npm --prefix mobile run ios:open
```

The browser development app runs at `http://localhost:4174`. The iOS project is `mobile/ios/App/App.xcodeproj`, scheme
`App`, bundle identifier `dev.kronterm.iphone`. Sync copies the production web app into the native bundle. A physical
iPhone installation requires an appropriate Apple signing team and provisioning profile in Xcode.

## Connect the desktop

Start the connector **inside the terminal of the KronOS workspace you want to share**. This supplies the existing
workspace-scoped `WAVETERM_JWT` and `WAVETERM_TABID`; do not copy these into the phone or application source.

```bash
npm --prefix mobile run pair:mac
```

Without an agent upstream, the paired connector can share that workspace's windows and tools. For agent chat, configure
the current Hermes backend address in `KRONTERM_AGENT_URL` (or `--upstream`) and its session credential in
`KRONTERM_HERMES_TOKEN` in the connector's environment. These are runtime configuration, not `VITE_` build variables.
The connector must use the same Hermes backend/profile as the desktop conversation you want to continue. It does not
automatically discover or start the desktop's managed Hermes process.

Set `KRONTERM_WSH_BIN` if `wsh` is not on the terminal's PATH. The connector intentionally refuses desktop access when
launched without the scoped workspace environment. Legacy compatible Labs session APIs remain supported separately.

The command opens `http://127.0.0.1:4119/pair` inside the KronOS workspace browser, with the system browser as a fallback.
The page shows whether scoped canvas and browser sharing is ready. Scan its QR with iPhone Camera: KronOS opens, exchanges the
single-use ticket, saves the Mac connection, and opens its canvas. Each QR lasts two minutes and the Mac page refreshes
it while waiting. Manual six-digit pairing remains a secondary option and lasts 15 minutes. Paired Macs reconnect on
later launches. The app no longer starts a local Linux guest automatically or substitutes that guest for an unpaired
Mac; local iPhone tools are an explicit Labs option. Native pairing
credentials stay in Keychain; the web development client keeps credentials in session storage.

Connected browser windows include an address/search bar, back, forward, and reload. Navigation stays in the same Mac
widget, and focused live views refresh every 2.5 seconds while the phone app is visible. Browser controls are restricted
to browser blocks in the paired workspace; web navigation accepts only HTTP and HTTPS URLs without embedded credentials.

## Implemented behavior

- The app opens on Home, using the approved translucent mobile design. Home includes real file/preview surfaces in
  Latest artifact, Browser / Sandbox entry points, conversation resume, and QR pairing. Missing data shows empty states.
  The Home / Chat / Sessions control switches views; Sessions searches the selected computer's saved conversations.
  A Home button in chat and canvas returns to the landing page. No Hark source was recovered or incorporated; this UI
  is an independent implementation based on the approved references.

- Chat opens into the approved prompt suggestions and composer. Suggestions fill a draft. File attachments stay scoped
  to their conversation; Hermes images use the same `image.attach_bytes` method as desktop. The local model fallback
  supports text and image context through its existing model adapter.
- The sessions drawer searches and resumes real conversations on the selected computer. New conversation creates a
  session on first send. Runtime IDs are resumed from stored IDs after connection loss. Allow-once/deny and clarification
  requests can be answered from chat. Secret and elevated-permission prompts still require the desktop UI.
- Canvas windows represent actual paired desktop blocks and existing mobile/local surfaces. Desktop previews are
  cropped from a real workspace capture. Open a window to refresh its live view and explicitly enable input control.
  Widgets have a title without an enclosing frame. A tall trackpad provides single-click, double-click, and two-finger
  right-click. Pointer movement never opens the keyboard; the keyboard is opened explicitly for typing. Clicks use logical
  input dimensions and ignore screenshot letterboxing. Text, Enter/Escape, and scroll use existing
  widget commands, followed by a new frame.
- Dragging a desktop window commits its position through the workspace bridge. Phone-local notes, text, and shapes
  are labeled as iPhone objects and persist per selected workspace. They do not modify the desktop document.
- New Web, Terminal, Files, and Devices windows use fixed `wsh` commands in the shared desktop workspace. Devices opens
  the existing Computers view; it does not provision a paid sandbox automatically. Local file/shell/browser tools remain
  available through their existing components.
- The removed Sessions/KronFlow/KronRender selector is absent. With a shared desktop workspace, Workflows and Bot mode
  open the actual desktop editor windows in the live window viewer. Without desktop sharing they can be requested through
  the connected agent. Their editors remain desktop interfaces rather than separate phone-native ports. Capabilities, messaging status,
  and scheduled-job controls read the configured Hermes backend.

## Validation and limits

The implementation has unit and host integration tests, a production web build, and an iOS simulator build. Browser
verification covers the chat, sessions drawer, draft selection, canvas zoom, saved notes, and narrow-screen overflow.
The live desktop connection must still be verified against the user's paired runtime and permissions. This is a Labs
app, not an App Store or TestFlight release. Host access, account/model configuration, and desktop tool permissions are
required for the corresponding live actions; unavailable services are reported rather than simulated.
