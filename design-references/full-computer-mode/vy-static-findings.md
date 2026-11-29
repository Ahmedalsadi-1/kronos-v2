# Vy Full Control reference

Inspected 2026-11-21. This is static renderer evidence from the installed Vy app, not a live animation recording. The parent investigation opened Vy and observed a server connection error, so the Full Control flow could not be exercised live. No shipped app files were changed and no full renderer bundle was executed. Only isolated string-table decoder functions and array rotations were evaluated in a Node VM without host APIs.

## Artifact

- Installed package: `/Applications/Vy.app/Contents/Resources/app.asar`.
- Renderer: `.vite/renderer/main_window/assets/index-DPVKNio2.js`.
- Renderer SHA-256: `1da5bedcf220d91534ee30249ccbf0d38b3a21140476ab55cc750f0aed8bf17b`.
- Stylesheet: `index-mbhtv6n5.css`, SHA-256 `8b1505668822738749a7afd87460b3034a0ee788fe9441d2490ee31e6e3bf8f5`.
- Offsets below are zero-based JavaScript UTF-16 character offsets in the renderer, not byte offsets. Function names are minified build identifiers.

## Confirmed static behavior

| Evidence | Source | Behavior |
| --- | --- | --- |
| VY-S1 | `kIn`, 3119580-3123343; `NIn`, 3123343-3123599 | Execution mode is a compact dropdown in the composer. Each item has a small title and explanatory text. The trigger uses `transition-all duration-300`. Full Control's wire value is `full_control`; the other mode is `background`. |
| VY-S2 | `aBe`, 3510461-3526776 | The dropdown is in the composer's bottom-right action row, immediately before model selection and send/pause. Monitor and attachment controls are on the left. While streaming, mode changes are disabled with the tooltip `Pause to change modes`. |
| VY-S3 | `kIn`; `Z8`, 2266955-2270389 | Selecting Full Control checks macOS Accessibility, Screen Recording and Automation permissions. If missing/loading, a centered permission dialog appears over `bg-black/50 backdrop-blur-sm`, with `Stay in Background Mode` and `Continue with Full Control`. Mode selection alone does not begin a run. |
| VY-S4 | `aBe` | Submit emits `vy:task-submitting`, then `vy:task-submitted` with mode, message, monitor and timestamp. The submit state adds an emerald outline/glow. `vyGlow` runs for 3 seconds, ease-in-out, repeating: opacity 0 to 1 to 0, box shadow `0 0 24px 6px` with emerald alpha 0 to .30 to 0. This is a submission effect, not evidence of the native resize easing. |
| VY-S5 | `k9`, 2379815-2380723 | A non-background `session-streaming-started` event navigates to `#/session/{sessionUuid}`. On the false-to-true edge of `isFullControlTaskRunning`, if not already MiniChat, it calls `electronWindow.setViewState(MiniChat, WorkAreaTopRight)`. The compact top-right presentation starts when the run actually begins, rather than when its mode is selected. |
| VY-S6 | `C9n`, 2220581-2221003; `j4t`, 2221003-2222929 | The renderer subscribes to native view-state changes. When MiniChat is active, the sessions sidebar gets `slideHidden=true`; the main pane animates margin, transform and width over 300 ms with ease-in-out. The stylesheet confirms `.duration-300` is `.3s`. |
| VY-S7 | `Rb0`, 4353850-4360933; `aBe` | The task view keeps its conversation/activity area and bottom composer. The composer is backed by translucent background and blur. MiniChat has a `Large Window` control that calls `electronWindow.switchToLargeWindow()`. The same task identity and streaming state remain connected. |

## Unknowns

- Exact native window resize/move duration and trajectory: `setViewState` delegates to Electron code outside the inspected renderer. A 300 ms sidebar transition does not prove that native bounds use the same timing.
- Exact MiniChat dimensions and display-edge padding: not established by these renderer functions.
- A complete observed entrance/exit recording, pointer overlay behavior and all pause/error/end transitions: blocked by Vy's server connection error and not inferred from generic animation-library code.
- Whether ending a run automatically restores the large window: the inspected `k9` hook only resizes on entering the active state. It does not itself restore on completion.

## KronOS preview translation

The following are proposed design choices for the requested web animation preview, not claims about Vy:

1. Add a `Full computer` choice only to the full-screen chat composer; preserve Native Canvas and its controls.
2. Selecting it changes the composer state and shows the chosen controller (KronOS, KronOS Pi or Local) without claiming execution has started.
3. On preview task start, slide the sessions sidebar out over 300 ms and animate the chat into a compact panel near the top-right of a clearly simulated desktop. Keep task text and progress continuous across the morph.
4. Preserve a visible pause/stop control and an expand-back action. Represent paused, completed and failed states explicitly; do not depend on the glow to convey status.
5. Use a short submission emphasis if useful. The reference uses a continuous 3-second emerald pulse, but the preview may choose a quieter one-shot treatment and reduced-motion fallback.
6. Label desktop activity and controller actions as a simulation. The web preview should not request accessibility permissions, capture the real screen or call production computer-control endpoints.

Temporary decoded working excerpts are in `/tmp/vy-composer-decoded.js`, `/tmp/vy-kIn-decoded.js`, `/tmp/vy-k9-decoded.js`, `/tmp/vy-j4t-decoded.js` and `/tmp/vy-Rb0-decoded.js`; these are investigation scratch files, not project dependencies.
