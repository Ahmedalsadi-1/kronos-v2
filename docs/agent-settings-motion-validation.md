# Settings, motion, and agent execution improvements

Validation date: November 27, 2026.

## Changes

- Delegation settings expose existing worker concurrency, iteration, and timeout configuration with bounded integer validation. Save reads the latest configuration and retains unrelated settings and advanced model-route fields. An unsuccessful initial load cannot overwrite settings with defaults.
- Settings search recognizes worker limits, routing, accuracy, speed, and reduced-motion terminology.
- Bot saves reconcile partial failures with current backend state. Native toolsets and MCP servers retain separate identities even when names match. Generated instructions use exact selected tool names.
- Panel navigation survives synchronous snapshot setup failures and applies its state update once. Existing rapid-toggle, reduced-motion, and live-surface identity behavior remains intact.
- Shared motion tokens define 120 ms feedback, 180 ms panels, and 240 ms workspace timing. Settings navigation consumes the feedback token. CSS reduced motion removes animation and transition delays in Hermes and mobile.
- Tool execution retries explicitly transient read-only exceptions once within the original deadline, sharing the retry allowance with native route recovery. Mutations are never automatically replayed; unexpected mutation failures report uncertain outcomes. Diagnostics include retries and success rate without retaining arguments or results.
- Discovery counts families once per request and avoids tokenizing descriptions for empty searches. It continues to use the supplied scoped inventory without introducing a stale capability cache.
- Delegation guidance favors bounded independent work, requires parent verification of worker evidence, and documents explicit background delivery correctly.
- Labs host capabilities are deduplicated and recomputed for current readiness; phone-control and workspace capabilities remain independent of model readiness.

## Validation

- Desktop TypeScript check passed.
- 90 targeted frontend/Electron tests passed, covering settings, bot saves, panel interruption, delegation leases, native route recovery, and specialist cancellation.
- All 218 MCP tests and its TypeScript build passed, including shared tool-manifest parity and scoped execution tests.
- 47 Python adapter/delegation tests passed.
- 82 mobile client tests and 14 host tests passed. Node 24 requires `NODE_OPTIONS=--no-experimental-webstorage` for the existing mobile jsdom tests on this machine.
- Mobile production build and isolated settings preview build passed.
- Browser preview save verified worker limits and preservation of advanced route fields. The preview uses fixture configuration, not the user's live runtime.

## Discovery benchmark

`node --import tsx mcp-kron-term/test/benchmark-discovery.ts [absolute-baseline-module-path]`

The optional baseline is a snapshot of the original `tool-discovery.ts`, with its relative dependencies available beside it. Without it, the script reports current timings only. It makes no model calls.

A local comparison used 320 fixture tools, 100 warmup calls, and 15 samples of 100 calls per scenario. Every complete returned result was compared with the original implementation.

| Scenario | Original median ms | Updated median ms |
| --- | ---: | ---: |
| Empty inventory query | 1.262 | 0.108 |
| Files, read-only | 0.566 | 0.455 |
| Terminal | 0.968 | 0.880 |
| Browser | 1.025 | 0.786 |
| Delegation | 1.066 | 0.906 |
| Phone Labs | 1.840 | 1.120 |

These are synthetic discovery measurements, not end-to-end agent speed improvements. Tail latency varied under concurrent local builds; no p95 improvement is claimed.

## Remaining validation

Live provider task accuracy, model-call cost, cold/warm runtime startup, end-to-end delegation latency, native app animation frame timing, and the full light/dark/responsive matrix have not been measured. Existing shared manifest, authorization, lease, cancellation, and transport architecture was retained rather than replaced. No paid model runs or production rollout were performed.

The general component-preview server currently fails while loading an Electron import. The isolated preview is available with `cd frontend/preview && ../../node_modules/.bin/vite --config settings.vite.config.ts`, then `/delegation.html`.
