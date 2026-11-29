# Full computer tools

KronOS and KronOS Pi share the existing `kron_computer_*` tool registry. Its native
backend is [Open Computer Use](https://github.com/iFurySt/open-computer-use), running
as a persistent local stdio MCP process. The selected KronOS/Pi provider plans the
task; this connection does not launch a second planner or require its API key.

TipTour's adapter and registered tools have been removed. The Full computer
selector, compact corner window, panel expansion and Sandbox/Hybrid choices use
their existing UI and window implementation.

## Runtime

The current local runtime is pinned to `open-computer-use@1.1.5`:

```sh
npm install --prefix "$HOME/.kronterm/runtimes/open-computer-use" \
  --no-save --package-lock=false --ignore-scripts open-computer-use@1.1.5
"$HOME/.kronterm/runtimes/open-computer-use/node_modules/.bin/open-computer-use" doctor --json
```

`KRON_COMPUTER_USE_BIN` takes precedence. Otherwise the bridge checks the managed
runtime, PATH and existing installation locations. This installation is local to
this Mac; a packaged release still needs an installed runtime on its target Mac.
No global Codex configuration is rewritten. Locked Use is not enabled.

macOS Accessibility and Screen Recording are prerequisites. `doctor --json`
checks them without changing permission settings. `kron_computer_status` reports
the selected binary, backend and aggregate latency; it does not grant access.

## Agent workflow

Resolve an exact app, observe `kron_computer_get_app_state`, act using current
element references or observed screenshot coordinates, and verify the result.
Use a full app path if names or bundle IDs are ambiguous. Short deterministic
sequences share one native session and stop on failure. Reobserve before retrying
an uncertain action. End with `kron_computer_turn_ended` to clear the cursor.

Opening a panel, widget or canvas restores normal window bounds while Full
computer remains selected. Presentation never overrides Sandbox/Hybrid or
background assignment restrictions.

## Verification

`output/open-computer-use/result.json` records the native shared-MCP Calculator
check: clear, `27 * 14 = 378`, Scientific, then Basic. It includes individual tool
durations and final state captures. Its timing excludes agent model planning.
