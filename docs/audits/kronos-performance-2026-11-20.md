# KronOS performance and reliability audit, 2026-11-20

## Scope and checkpoint

Checkpoint `0df50de04` preserves the existing chat frame, workbench, workflows, and settings work.
Generated builds, caches, and unrelated captured output remain outside that checkpoint.
Twelve specialist audits ran in batches of three, followed by an independent integration review.
The runtime concurrency limit was four agents including the coordinator.

This pass preserves the approved design, Settings, native canvas controls, and canonical live block identities.
It targets deterministic waste, crashes, and lifecycle races. It does not establish an app-wide FPS or latency improvement,
and it is not a guarantee that KronOS has no remaining bugs.

## Implemented changes

| Audit | Surface | Changes and evidence |
| --- | --- | --- |
| 1 | Workspace and HUD | Ignore repeated/composing launcher shortcuts. Reuse thumbnail canvas and bound both dimensions to 960px. A 1024x8192 source becomes 120x960 instead of 960x7680, using 64x fewer pixels. Integration review also clears reused canvas pixels before drawing transparent sources. |
| 2 | Hermes | Invalidate stale completion requests and pending debounce work. Dispose global grab-scroll listeners on unmount. Four regressions reproduced before fixes. |
| 3 | Electron windows | Skip unchanged native bounds writes for hidden tabs. Continue queued actions after empty close/create/workspace responses. Five regressions reproduced. |
| 4 | Persistent live surfaces | Skip appearance/clipping reads for disconnected or zero-sized slots. Reuse dimensions and computed styles within each measurement; tested ancestor style reads fall from three to one per pass. No cross-frame style cache. |
| 5 | Terminal | Await cached xterm parsing at saved dimensions before reflow/tail loading. Coalesce and cancel resize scrolling; 100 resize events leave one timer instead of 100. |
| 6 | App streams | Bound portrait preview buffers and recover from encoding errors. Ignore native input results from retired capture generations. Three regressions reproduced. |
| 7 | Agent runtime | Poll bot metadata with `messages=0`, without conversation transcripts. Reject malformed roster envelopes. Prevent late provisioning results from restoring active desktops/tool access after shutdown. |
| 8 | Go backend | Clamp file reads using overflow-safe arithmetic; past-EOF and empty reads avoid allocation crashes. Closed SSH/WSL bootstrap channels return `io.EOF`. |
| 9 | Chat frame motion | Stop settled full-chat clipping RAF callbacks and wake on geometry changes. Keep native canvas tracking continuous. Cancel active View Transitions before applying reduced-motion state. Repair editor test dependencies. |
| 10 | RPC/store | Register pending response routes before dispatch. Complete unary generators before resolving, releasing timers, pending entries, and abort listeners; cancel continuing unary replies. |
| 11 | Editor/LSP | Await client initialization before document publication. Retire cancelled or failed startup sessions and permit clean retries. Four lifecycle regressions reproduced. |
| 12 | Startup utilities | Correct the Nerd Font initialization flag: ten initialization calls register eight total font faces rather than 44. Handle null, undefined, and empty parent-directory paths. |

The coordinator also corrected typed fixtures in the chat dock and shared Review tests without changing assertions.
Independent review identified a Starting-state LSP teardown issue. The follow-up disposes the client and disables restart
on immutable closed IPC transports; a stateful regression covers the failure and the reviewer confirmed the correction.

## Validation

Specialists reproduced failing regressions before changing production code and ran the affected suites afterward.

| Check | Result |
| --- | --- |
| Full Vitest run, `--maxWorkers=3 --reporter=dot` | 493 suites and 2,463 tests passed. |
| `npm run check:ts` | Passed with zero errors on the final source state. |
| ESLint on the 41 touched TypeScript/TSX files | Zero errors; 17 existing warnings in touched files. |
| Prettier | 37 files passed. Four source files already fail whole-file formatting at checkpoint `0df50de04`; broad reformatting was avoided. |
| `git diff --cached --check` | Passed. |
| Affected Go tests | `filestore` and `utilfn` passed; adjacent `wps`, `remote/conncontroller`, and `wslconn` report no test files. |
| `go vet ./pkg/filestore ./pkg/util/utilfn` | Passed. |
| Isolated production build | Passed, including main, preload, renderer, and image optimization. Existing mixed static/dynamic import and browser externalization warnings remain. |
| Independent integration review | One finding corrected and re-reviewed; no further actionable findings. |

The final production build uses `/tmp/kronos-audit-build-final` so it does not replace the shared development app's build
files. Go validation never uses `go build`. Checks ran in the shared working tree, including concurrent workflow and
credentials edits; those unrelated edits remain outside the audit commits.

## Source commits

| Commit | Purpose |
| --- | --- |
| `0df50de04` | Checkpoint the pre-audit chat frame and workbench integration. |
| `3db51b538` | Clamp filestore read bounds before buffer allocation. |
| `512a2b444` | Report closed bootstrap streams as EOF. |
| `b0385e62a` | Reduce Electron idle work and guard agent shutdown. |
| `9166245d4` | Reduce renderer frame work and close lifecycle leaks. |

## Remaining work and limits

These are audit leads, not claims that each issue has been fully reproduced:

| Priority | Follow-up | Reason |
| --- | --- | --- |
| High | Reproduce the blank development window and recurring bot desktop `.map` error in a controlled runtime. | The running development window appeared nearly blank; a subsequent UI check encountered an existing quit-confirmation dialog. No forced quit/restart was performed. Identical mapping errors can originate in roster parsing or workspace-list handling, so this pass cannot claim the live error is resolved. |
| High | Reconcile terminal startup `heldData` with fetched file offsets. | Buffered append events are not drained; a safe fix must prevent both missing and duplicated output. |
| High | Reproduce shell-controller input versus teardown channel closure. | Sending through a channel copied under lock may race with teardown closure. |
| Medium | Define LSP document ownership for multiple models sharing one language. | The current language-level client ownership subscribes the first model; editor closure can stop a shared client. |
| Medium | Guard full OpenMausBot runtime startup against stop/restart generations. | Bridge shutdown is covered; the parent runtime's separate startup promise needs its own lifecycle test. |
| Medium | Profile visible live-surface appearance enumeration and clipping. | Each frame still enumerates CSS variables and computes occlusion. Further caching requires reliable invalidation and frame-time measurements. |
| Medium | Narrow full-chat clipping invalidations during transcript updates. | Unrelated DOM mutations can extend the geometry settling window. |
| Medium | Measure hidden Hermes polling and full-resolution browser activity previews. | Background polls and guest image encoding may consume resources; behavior and visibility requirements need coverage before changing them. |
| Medium | Measure queued reconnect dispatch and workbench storage scans. | Reconnect work drains slowly while new messages can bypass the queue; storage operations rescan records/migration state. |
| Medium | Measure eager canvas dependency loading before changing the registry. | `block.tsx -> kronoscanvas-model.ts -> kronoscanvas.tsx -> tldraw` is eager, but other import paths may retain the same package. No bundle saving is claimed. |

Before release, perform controlled runtime profiling and the OS acceptance matrix across light/dark appearance,
reduced motion, workspace switching, drag/resize, restore, and active chat streaming. This audit's deterministic counts
are evidence of removed work, not substitutes for those runtime checks.
