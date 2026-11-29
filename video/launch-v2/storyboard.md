# KronOS v2 launch — v1

46 seconds • 1920 × 1080 • 30 fps • 120 BPM • music only.

Direction: charcoal and warm paper, muted brown accent; large sans-serif headlines; real UI in rounded windows with soft layered shadows. Frame-driven exponential entrances, no bounce or continuous drift. Dark hook and use-case breakdown; brand drop at 4s, product payoff at 36s, final hit at 42s. Current repository KronOS mark. No Labs footage, invented statistics, customer logos, or availability claims.

| Time | Scene | Progression |
| --- | --- | --- |
| 0–4 | Hook | Chat, browser, tabs; real UI crops arrive, then collapse to point |
| 4–8 | Brand | Mark, introduction, three-line promise |
| 8–14 | Hero | Actual connected home screen settles; context label arrives |
| 14–20 | Connected tools | Split headline/browser composition, sidebar layer follows |
| 20–26 | Request | Actual sent message screenshot, enlarged exact request quotation, source label |
| 26–32 | Browser task | Real task recording, then restaurant listing still and outcome caption |
| 32–36 | Breakdown | Ask / Browse / Find / Create, paired real UI |
| 36–42 | Payoff | Real surfaces assemble, resolve into browser-task outcome |
| 42–46 | Closing lockup | Mark, name, promise; completed card holds 2.5s |

The original reference video was not supplied; timing and shot shapes follow the pasted playbook. Request footage begins after submission, so the edit shows the actual sent message rather than fabricating typing. The short GitHub detour is removed from the browser footage. The outcome is finding a restaurant, not making a booking. Browser action footage is accelerated only by the original recording; edited source remains 30fps.

Render: `cd video && npx remotion render src/index.ts KronOSLaunchV2 out/launch-v2/kronos-v2-launch-v1.mp4 --codec=h264 --crf=18 --concurrency=4`

Audio: locally synthesized, original deterministic score; no external samples or paid services. See `synthesize-assets.py` for note, percussion, riser, and impact timing. FrameJam tools were unavailable in this session.
