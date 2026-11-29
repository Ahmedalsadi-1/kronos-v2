# Hark mobile reference study

Date: 2026-11-26. Scope: iPhone chat presentation only. This is a separate KronOS design rendition, not a replacement for the implemented mobile client.

## Evidence

- E1: Hark public website, https://hark.com/, observed at a requested 390 x 844 viewport. The page presented sign-in, not an authenticated chat. No sign-in or message submission was performed.
- E2: Official iPhone screenshots on https://apps.apple.com/us/app/hark-pro/id6772362941. Five observed image assets were exported through the browser's page-assets capability into `references/`. These are promotional screenshots, not live execution evidence.
- E3: REA 6.3.0 diagnostic reported stale Codex registration in `/Users/albsheralsadi/.codex/config.toml`. REA tools were absent from the active session. No configuration was changed. No binary, IPA, private API, authentication token, or chat history was inspected.

## Observed presentation

| Element | Observation | Basis |
| --- | --- | --- |
| Navigation | Compact Home / Chat / Projects segmented switcher, search at left, avatar at right | E2 |
| Background | Blue and muted gray atmospheric backdrop behind a translucent interface | E2 |
| Chat | Alternating compact rounded bubbles; white assistant bubbles and pale translucent user bubbles | E2 |
| Composer | Small bottom pill with message placeholder, plus, and microphone | E2 |
| Task progress | Browser/task preview appears inside the chat with a short progress caption and dismiss control | E2 |
| Other content | Home contains action rows and compact panels; related work can be separated into Projects | E2, public listing description |

## KronOS design choices

Use the mobile chat hierarchy and generous spacing as the reference. Keep KronOS branding, connected-Mac identity, real workspace vocabulary, and title-only widgets. The rendition adds a Mac connection indicator, an inline browser-task card, and a focused remote view with a tall gesture trackpad. These are proposed KronOS adaptations, not claims about Hark features.

The rendition's sample task, messages, connected state, and screen contents are illustrative. It does not demonstrate a real Mac connection or real agent execution. QR pairing remains the implemented connector flow in `mobile/`.

## Unresolved

- Authenticated mobile chat interaction, keyboard transitions, menus, project navigation, and accessibility behavior were not observed.
- Exact font metrics, native implementation, animations, network protocol, model routing, and task execution internals are unknown.
- REA runtime analysis needs its registration repaired with user approval and the client reconnected, or a supported explicit artifact/runtime target. No complete reverse-engineering claim is made.

## Implementation and follow-up evidence

The approved Home was implemented independently in `mobile/src/components/kronos-home.tsx` and `kronos-home.css`, using the existing KronOS client data and navigation. It is not recovered Hark source. Latest artifact uses real file/preview surfaces; Browser / Sandbox opens existing workspace controls. Empty and disconnected states do not fabricate previews, tasks, or connection status. Home / Chat / Sessions navigation is functional.

The official App Store target was verified as Hark Pro by Hark Labs Inc., app ID 6772362941. Apple documents that App Store apps cannot be installed in iOS Simulator: https://developer.apple.com/library/archive/documentation/IDEs/Conceptual/iOS_Simulator_Guide/InteractingwiththeiOSSimulator/InteractingwiththeiOSSimulator.html . The two paired physical iPhones were unavailable in `devicectl`; no installed Hark app or local IPA was found in the bounded local search.

REA CLI 6.3.0 was used without changing MCP registration to capture `https://hark.com/` in an owned Chromium process at 390 x 844. Evidence ID: `ev_fb062d3f36c7bb638bf19ff634ed96a8f8ec701b479d081ca658dff81e10d249`; retained result: `output/hark-mobile-web-rea-evidence.json`. The observed accessibility output was **Forbidden**. This establishes only the public web capture restriction, not mobile Home behavior. The owned browser process was terminated by REA. Native iOS inspection remains unresolved, and no Hark source recovery is claimed.
