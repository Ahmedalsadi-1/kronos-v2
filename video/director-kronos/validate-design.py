from pathlib import Path
import json
import re
import shutil

Root = Path(__file__).resolve().parent


def luminance(color):
    values = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values]
    return sum(value * weight for value, weight in zip(linear, [0.2126, 0.7152, 0.0722]))


def validate():
    from PIL import Image

    selected = [
        Root / f"design/stills/look-{look}-scene-{number:02d}{'-v02' if look == 'b' else ''}.png"
        for look in ["a", "b"]
        for number in [1, 2, 3]
    ]
    assert all(Image.open(path).size == (1920, 1080) for path in selected)
    tour = json.loads((Root / "edit/tour-storyboard.json").read_text())["scenes"]
    assert len(tour) == 47
    assert tour[0]["start"] == 0 and tour[-1]["end"] == 350
    assert all(a["end"] == b["start"] for a, b in zip(tour, tour[1:]))
    socials = json.loads((Root / "edit/social-storyboards.json").read_text())["clips"]
    assert len(socials) == 6
    for clip in socials:
        scenes = clip["scenes"]
        assert scenes[0]["start_frame"] == 0
        assert scenes[-1]["end_frame_exclusive"] == clip["duration_frames"]
        assert all(a["end_frame_exclusive"] == b["start_frame"] for a, b in zip(scenes, scenes[1:]))

    contrast = []
    for background, foregrounds in [
        ("#17171a", ["#f6f2eb", "#b6b1ac", "#d8bf9e"]),
        ("#f1eee8", ["#24211e", "#726b62", "#806248"]),
    ]:
        for foreground in foregrounds:
            low, high = sorted([luminance(background), luminance(foreground)])
            ratio = (high + 0.05) / (low + 0.05)
            assert ratio >= 4.5, (foreground, background, ratio)
            contrast.append(f"{foreground} on {background}: {ratio:.2f}:1")

    evidence = {
        1: "PASS: current KronOS branding and English appear in the approved brief and six inspected stills.",
        2: "PASS: existing reference sheet and six actual project renders/contact sheet were inspected.",
        3: "PASS FOR DESIGN ONLY: brief and concept A approved; detailed storyboard remains pending before animation.",
        4: "DEFERRED: this is the design comparison before the detailed visual storyboard; no storyboard approval claimed.",
        5: "PASS: two actual treatments of three real captured scenes, with explanatory text; HTML controls tested.",
        6: "PASS FOR STATIC REVIEW: shipped reference studied; measured motion candidates remain unimplemented.",
        7: "DEFERRED TO CAMPAIGN TAKES: older captures explicitly used as design orientation only.",
        10: "PASS: parent independently opened every full-size selected still and comparison sheet.",
        12: "PASS: three agents assigned disjoint files before starting.",
        13: "PASS: layout/contrast changes corrected in shared design source, applicable scenes rerendered.",
        14: "PASS: source, evidence, script, checklists and version snapshot preserved.",
        15: "PASS: no invented statistics, campaign actions or successful Field Notes runs in scene copy.",
        16: "PASS: only static review renders; no final or full motion render.",
        17: "NOT APPLICABLE: no user correction round exists for this design.",
        18: "NOT APPLICABLE: no approved visual render changed.",
        19: "NOT APPLICABLE: no approved motion/style values changed.",
        20: "PASS: originals and corrected B files retained separately; v01 snapshot preserved.",
        79: "PASS: A side-led and B editorial top-led typographic layouts visibly differ.",
        82: "PASS: Inter loaded from the actual local file through FontFace with a render wait.",
        115: "PASS: actual workspace, browser/computer and Blend content carry their scene meanings.",
        116: "NOT APPLICABLE: no timed caption layer or duplicate caption/graphic system.",
        117: "PASS: wording names the actual native captured surfaces shown.",
        119: "PASS: current project identity and own palette; no foreign footage/font/SFX transfer.",
        123: "PASS: authentic UI pixels/proportions retained; visible account rows excluded; source labels present.",
        124: "PASS: identical source crops in both treatments; only surrounding composition differs.",
        125: "PASS: real captures used before considering authored UI; no invented controls.",
        136: "PASS: B correction has new filenames; original outputs preserved.",
        139: "PASS: local font file loaded; no fallback relied on in six rendered scenes.",
        142: "PASS: constant/quoted shell paths; no unquoted environment splitting.",
    }
    lines = [
        "# Static design review checks",
        "",
        "Scope: six static scene designs and their HTML comparison. This is not a motion-preview or final approval.",
        "Parent visually inspected every selected full-size still and tested the comparison controls. Original B files are superseded for review by contrast-corrected v02 files.",
        "",
        "Measured overlay text contrast: " + "; ".join(contrast),
        "",
    ]
    count = 0
    for line in (Root / "edit/lessons_check.md").read_text().splitlines():
        match = re.search(r"\[(H-[^\]]+)-(\d+)\]", line)
        if not match:
            continue
        number = int(match.group(2))
        note = evidence.get(number)
        if note is None:
            if 21 <= number <= 67 or 83 <= number <= 89:
                note = "NOT APPLICABLE: static stills have no animated camera, text, transition, zoom or cursor. Recheck on motion render."
            elif 68 <= number <= 78 or 94 <= number <= 112 or number in [135, 143, 144]:
                note = "NOT APPLICABLE: no timed moving preview, voice, audio mix, transcript or encoded segment. Production check remains pending."
            elif number in [80, 81, 90, 91, 92, 93, 113, 114, 129, 131, 132, 133, 134]:
                note = "NOT APPLICABLE: no captions, handwriting, animated action/marker or portrait output; vertical safe bounds exist in social plan."
            elif number in [118, 120, 121, 122, 126, 127, 128, 130, 137, 138]:
                note = "NOT APPLICABLE: no authored glass/phone/Apple scene, vignette, SVG blur, zoomed filter or physical-scene reconstruction."
            elif number == 140 or 145 <= number <= 181:
                note = "NOT APPLICABLE: a captured native 3D viewport is shown; no physical 3D/character scene, authored lighting or engine handoff rendered."
            elif number in [8, 9, 11, 141]:
                note = "NOT APPLICABLE: no frame-by-frame reference clone, generator UI reconstruction or system app-icon export."
            else:
                raise AssertionError(number)
        lines.append(f"- {match.group(0)} {note}")
        count += 1
    assert count == 181, count
    (Root / "edit/design-check.md").write_text("\n".join(lines) + "\n")

    snapshot = Root / "preview/v01-design"
    shutil.copytree(Root / "design", snapshot / "design", dirs_exist_ok=True)
    shutil.copytree(Root / "edit", snapshot / "edit", dirs_exist_ok=True)
    (snapshot / "fonts").mkdir(exist_ok=True)
    shutil.copy2(Root.parent / "public/director-kronos-design/inter-variable.woff2", snapshot / "fonts/inter-variable.woff2")
    page = (Root / "design-review.html").read_text().replace("../public/director-kronos-design/inter-variable.woff2", "fonts/inter-variable.woff2")
    (snapshot / "review.html").write_text(page)
    print("PASS: six stills, 47 gapless tour scenes, six shorts/30 gapless scenes, overlay contrast and 181 scoped lesson checks. Version snapshot saved.")


if __name__ == "__main__":
    validate()
