# KronOS social capture checklist

Concept: **A — Follow the project**, approved according to the parent's instruction. Detailed scenes, script, design, storyboard stills, animatic and footage are awaiting their gates. This checklist specifies planned work; it does not record successful product actions.

Authoritative timing data: `social-storyboards.json`. Six independent 1080 × 1920, 30 fps shorts; 30 scenes; 3,780 frames total, or 126 seconds across all six. Every range below has an inclusive first frame and an exclusive last frame. Effects overlap inside a scene's owned frames and never extend the duration.

## Exact editorial coverage

| Short | Duration | Scene frame ranges | Distinct opening action |
| --- | --- | --- | --- |
| SOC-01: Four ways to work | 600f / 20s | S01 0–90; S02 90–210; S03 210–360; S04 360–510; S05 510–600 | Actual workspace arrangement changes |
| SOC-02: Watch the change happen | 660f / 22s | S01 0–90; S02 90–210; S03 210–360; S04 360–540; S05 540–660 | Actual page heading changes |
| SOC-03: Still editable | 600f / 20s | S01 0–90; S02 90–210; S03 210–390; S04 390–510; S05 510–600 | Caret edits an actual text layer |
| SOC-04: Real scene, real change | 540f / 18s | S01 0–90; S02 90–240; S03 240–390; S04 390–480; S05 480–540 | Actual scene object moves |
| SOC-05: Plan beside the build | 720f / 24s | S01 0–90; S02 90–240; S03 240–390; S04 390–570; S05 570–720 | Actual spreadsheet recalculates |
| SOC-06: Routine with a result | 660f / 22s | S01 0–90; S02 90–240; S03 240–390; S04 390–540; S05 540–660 | Actual completed run opens its report |

The first scene of SOC-02, SOC-03 and SOC-06 previews a later recorded result. Use a small **After**, **Earlier** or **Result preview** editorial label as specified in JSON so the edit does not pretend to be chronological. A result-first opening uses the genuine take from that same demonstration.

## Record once, verify, then reuse

All nine shared capture entries below are currently **unrecorded**. Legacy SOC-Cxx proposal aliases are mapped in JSON. Parent shared IDs are authoritative.

| Shared ID | Needed by | Required recorded action | Acceptance evidence |
| --- | --- | --- | --- |
| C02 | SOC-01 | Same local page and terminal across tiled, tabs, canvas and OS; actual reposition/focus interaction | Recognizable page identity and terminal session state persist across all switches; no graphic simulation |
| C03 | SOC-02 | Real project context, request, approval if presented and genuine tool activity | Request and tool activity belong to the same actual project; approval sequence preserved |
| C05 | SOC-02 | Actual benign heading edit, local preview update and matching git diff | Before/after words agree exactly with file change and visible preview |
| C06 | SOC-03 | Actual design request → native editable result → layer edit → save/reload | Editable native layer, changed property and persistence are visible for the same document |
| C07 | SOC-04 | Native Blend selection, bounded transform and native undo | Recorded property changes, then returns to its exact previous value; same object identity |
| C08 | SOC-05 | Actual local task/project update and brief edit/save | Reopened task status and brief contain saved edits; project titles are consistent |
| C09 | SOC-05 | Actual input change and `=SUM(B2:B4)` result; reopen workbook | Actual sum matches inputs and saved formula/cells persist |
| C10 | SOC-06 | Actual routine prompt/schedule, explicit Run now, execution record and output | Matching real run ID, state and result; no fixture run history |
| C17 | All six | Finished real demo project/context for end frame | Completed state is genuinely present, readable and appropriate to the short |

For every take retain raw path, capture date, build identifier, original width/height/fps, selected project/profile, exact action, observed result, any approval, recording in/out points, and any editorial speed change. Never infer success from a button click or a tool's running state. Keep actual failure states out of a success story until the cause is resolved and a successful take is recorded.

## Preparation and boundaries

- [ ] Prepare real neutral demo content. **Field Notes** is a planned name, not existing campaign footage or a completed outcome. Do not fabricate a screenshot, chat message, tool card, run result or saved record with this name.
- [ ] Core demo uses a small runnable local page, benign heading edit, local project/task, a short local brief and three-row workbook. Keep unrelated user work intact.
- [ ] Designer demonstration requires the staged native Pen runtime and a genuinely editable document. A placed screenshot cannot prove layer editing.
- [ ] Blend demonstration requires the existing native Blender setup. Use a simple supported object; retain native transform and undo evidence. Do not promise complete shader fidelity or automatic KronRender/KronFlow exchange.
- [ ] Routine demonstration uses the real available Hermes runtime. Record **Run now** explicitly. Claim a scheduled firing only if a separate real timestamped firing is captured. Do not imply operation when the runtime is unavailable.
- [ ] Use the existing native canvas, chat placement, tool rail and Settings implementation. Filming does not authorize UI redesign.
- [ ] Keep phone control, mobile client and experimental voice in the parent's separately labeled Labs appendix. No mobile-availability claim belongs in these six shorts.
- [ ] No real email, external delivery, credential reveal, live customer data or unrelated project content is needed for these proofs.

## Orientation candidates — checked paths, pending visual selection

Ten existing image paths were checked with Pillow and their dimensions stored in JSON. They are **internal orientation candidates only**: no path is assigned as a rendered storyboard frame. Existing image content has not been approved for final use, privacy or current-build fidelity. They must not be relabeled as Field Notes captures.

| JSON ID | Existing path relative to repository | Size | Possible internal orientation |
| --- | --- | --- | --- |
| ORI01 | `video/public/launch-v2/home.png` | 1756×1127 | General project/home framing |
| ORI02 | `video/public/launch-v2/chat.png` | 1756×1127 | Agent interface framing |
| ORI03 | `video/public/launch-v2/result.png` | 1732×1042 | Result framing only; older example is not a Field Notes result |
| ORI04 | `output/designer-verification/actual-composition.png` | 2048×1171 | Native design surface |
| ORI05 | `output/designer-verification/v3-selection.png` | 1840×1120 | Selected native design layer |
| ORI06 | `output/blend-verification/canvas-moved-resized.png` | 1756×1127 | Scene beside canvas context |
| ORI07 | `output/blend-verification/animation-native-track.png` | 1756×1127 | Native scene/control framing |
| ORI08 | `output/playwright/kronos-workbench/task-saved.png` | 1440×1000 | Local task framing |
| ORI09 | `output/playwright/kronos-workbench/task-detail-final.png` | 1440×1000 | Task detail framing |
| ORI10 | `video/public/promo/hermes-cron.png` | 2321×1645 | Legacy scheduler orientation; requires current-build replacement |

No spreadsheet or document screenshot was selected as an orientation candidate. The relevant JSON lists are deliberately empty. Real scene stills are parent-owned and remain pending; `frame: null` prevents mistaking these source candidates for approved rendered frames.

## Framing and on-screen copy

- [ ] Key text/UI bounds fit x=90–930, y=270–1530 at 1080×1920. Lead text fits x=96–920, y=300–500. Availability labels fit x=96–920, y=1390–1450; CTA fits y=1460–1520. Measure final rendered bounds; JSON bounds are instructions, not a compliance result.
- [ ] Reframe one readable control cluster at a time. Do not scale a full landscape desktop down until labels are unreadable.
- [ ] Every short shows **Private-beta development** throughout. SOC-03 also shows **Development integration · Designer**; SOC-04 shows **Development integration · Requires Blender**; SOC-05 shows **Local workspace**; SOC-06 shows **Requires running agent runtime**.
- [ ] Use **KronOS** and **KronOS Agent**. No retired KronosCode product label. Labels must describe the captured build accurately.
- [ ] On-screen lead phrases are specified per scene in JSON. Optional voiceover is draft copy only. The parent can shorten or omit it at the script gate; no voice take has been commissioned.
- [ ] CTA is **Watch full tour** with no unverified URL. A final destination remains unconfirmed.

## Motion, sound and review handoff

Parent owns the two actual design alternatives, real scene stills, style lock and approval records. The storyboard JSON identifies candidate library transitions but does not approve them. Resolve exact authored transition curves and durations only after design choice; retain the exact scene frame coverage.

- [ ] Reuse approved/shareable Motion Showvideo motion code and numbers after selection; exclude its private footage, typefaces, soundtrack, profiles and images.
- [ ] Preserve actual software behavior. Editorial camera motion can emphasize a recorded action but cannot manufacture a product result or mode switch.
- [ ] Label compressed waiting time. Do not manufacture a speed claim from removed waits.
- [ ] Load actual font files. Inspect final-size control readability and long availability labels in both proposed designs.
- [ ] Choose real approved SFX and place transients on the actual event/motion peak. No audio files or synthesized filler cues have been selected here.
- [ ] Parent supplies real peak-moment stills, HTML storyboard and animatic before production approval. Orientation images are not a substitute.
- [ ] Before showing any motion render, run the director's complete smoothness, premium, asset and QA gates and inspect actual frames. No render has been made or measured by this checklist.

## Deterministic timing validation

Creation-time validation passed: six clips, 30 scenes, no frame gaps/overlaps, 18–24s each, 3,780 independent frames total. All capture/orientation references resolve and all ten selected images exist. This establishes data consistency only.

Re-run from the repository root without writing files:

```bash
python3 - <<'PY'
import json
from pathlib import Path

path = Path('video/director-kronos/edit/social-storyboards.json')
data = json.loads(path.read_text())
assert data['fps'] == 30
capture_ids = {item['id'] for item in data['capture_ledger']}
orientation_ids = {item['id'] for item in data['orientation_candidates']}
assert len(data['clips']) == 6
assert all(item['status'] == 'unrecorded' for item in data['capture_ledger'])
for clip in data['clips']:
    cursor = 0
    for scene in clip['scenes']:
        first, last = scene['start_frame'], scene['end_frame_exclusive']
        assert isinstance(first, int) and isinstance(last, int)
        assert first == cursor and last > first
        assert scene['duration_frames'] == last - first
        assert scene['start_s'] * 30 == first
        assert scene['end_s'] * 30 == last
        assert set(scene['capture_ids']) <= capture_ids
        assert set(scene['orientation_candidate_ids']) <= orientation_ids
        cursor = last
    assert cursor == clip['duration_frames'] == clip['duration_s'] * 30
    assert 18 <= clip['duration_s'] <= 24
    print(clip['id'], cursor, 'frames: PASS')
assert all(Path(item['path']).is_file() for item in data['orientation_candidates'])
assert sum(clip['duration_frames'] for clip in data['clips']) == 3780
print('6 clips, 30 scenes, 3780 frames: PASS; live outcomes remain unrecorded')
PY
```

Once actual captures are accepted, update their status and replace the “all unrecorded” assertion intentionally. Retain this original planning result in project history. Rendering, visual safe-zone compliance, action success, privacy and audio are separate verification steps.
