from pathlib import Path
import html
import json

Root = Path(__file__).resolve().parent


def escape(value):
    return html.escape(str(value), quote=True)


def build():
    captions = [
        ("01", "The workspace", "The same captured workspace in both treatments. Compare headline hierarchy, product scale and contrast."),
        ("02", "Keep context in view", "The same browser/computer capture. The final film will replace it with the recorded Field Notes action and result."),
        ("03", "Keep creating", "The same native Blend capture, with a persistent development/setup label. It is separate from the proposed core coding sequence."),
    ]
    rows = []
    for number, title, note in captions:
        figures = []
        for look, name in [("a", "Dark immersive"), ("b", "Warm editorial")]:
            suffix = "-v02" if look == "b" else ""
            source = f"design/stills/look-{look}-scene-{number}{suffix}.png"
            assert (Root / source).exists(), source
            figures.append(f'<figure data-look="{look}"><figcaption>{look.upper()} · {name}</figcaption><a href="{source}" target="_blank" rel="noopener"><img src="{source}" alt="{escape(name)} treatment of {escape(title)}" width="1920" height="1080"></a></figure>')
        rows.append(f'<section class="scene"><h2>{number} / {escape(title)}</h2><p>{escape(note)}</p><div class="pair">{"".join(figures)}</div></section>')

    tour = json.loads((Root / "edit/tour-storyboard.json").read_text())
    socials = json.loads((Root / "edit/social-storyboards.json").read_text())
    tour_scenes = tour.get("scenes", [])
    tour_rows = "".join(f'<tr><td>{escape(scene.get("start", scene.get("start_s", "")))}</td><td>{escape(scene.get("chapter", ""))}</td><td>{escape(scene.get("picture", ""))}</td></tr>' for scene in tour_scenes)
    social_items = socials.get("clips", socials.get("videos", []))
    social_rows = "".join(f'<li><strong>{escape(clip.get("title", clip.get("id", "")))}</strong><span>{escape(clip.get("duration_s", clip.get("duration", "")))} seconds</span></li>' for clip in social_items)
    page = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KronOS · Follow the project · Design review</title>
<style>
@font-face{font-family:Inter;src:url('../public/director-kronos-design/inter-variable.woff2') format('woff2');font-weight:100 900;font-display:swap}
*{box-sizing:border-box}body{margin:0;background:#f4f2ed;color:#252522;font-family:Inter,Arial,sans-serif;line-height:1.5}main{max-width:1680px;margin:auto;padding:48px 40px 80px}header{max-width:1000px;padding-bottom:28px;border-bottom:1px solid #c8c7c1}h1{font-size:clamp(32px,4vw,60px);line-height:1.05;letter-spacing:-.045em;margin:18px 0}h2{font-size:24px;letter-spacing:-.025em;margin:0 0 8px}p{max-width:940px;color:#4e4f49}a{color:#3c4f36;text-underline-offset:4px}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #4b6640;outline-offset:4px}.status{font-size:14px;font-weight:650}.choice{padding:18px 0;display:flex;align-items:center;flex-wrap:wrap;gap:8px;position:sticky;top:0;background:#f4f2edf5;z-index:2;border-bottom:1px solid #c8c7c1}button{cursor:pointer;border:1px solid #94968e;color:#34362f;background:transparent;border-radius:5px;padding:10px 16px;font:inherit}button[aria-pressed=true]{background:#30382b;color:#fff;border-color:#30382b}.choice span{margin-right:auto;font-weight:650}.scene{padding:36px 0;border-bottom:1px solid #c8c7c1}.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:24px}figure{margin:0;min-width:0}figcaption{font-size:14px;font-weight:650;margin-bottom:10px}img{display:block;width:100%;height:auto;background:#ddd;border:1px solid #c8c7c1}.single .pair{grid-template-columns:1fr}.single [hidden]{display:none}.single figure{max-width:1440px}.summary{display:grid;grid-template-columns:1.2fr 1fr;gap:48px;padding:38px 0}ul{padding-left:20px}li{margin-bottom:12px}li span{display:block;color:#606158;font-size:14px}details{padding:20px 0;border-top:1px solid #c8c7c1}summary{cursor:pointer;font-weight:650}table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;vertical-align:top;border-bottom:1px solid #d3d2ca;padding:10px}td:first-child{width:80px}td:nth-child(2){width:230px}.note{font-size:14px;color:#5d5e56}.decision{background:#e4e8dd;border-left:4px solid #4b6640;padding:24px;margin-top:36px}.decision p{margin-bottom:0}@media(max-width:800px){main{padding:24px 18px}.pair,.summary{grid-template-columns:1fr}.choice span{width:100%}h2{font-size:22px}td:nth-child(2){width:auto}}@media print{.choice{display:none}.scene{break-inside:avoid}main{padding:0}.pair{gap:10px}}
</style></head><body><main>
<header><div class="status">KronOS · Creative milestone 02 · 28 November 2026</div><h1>Follow the project.</h1><p>The campaign direction is approved. These are six rendered scene designs: two looks applied to the same three authentic captures. Choose the treatment for the launch film, guided tour and six shorts.</p><p class="note">Design stills, not completed action footage. Fresh Field Notes recordings, final wording, sound and motion remain in production. Captured UI is retained; the application has not been redesigned.</p></header>
<nav class="choice" aria-label="Compare visual treatments"><span>Compare the same scenes</span><button type="button" data-filter="both" aria-pressed="true">Side by side</button><button type="button" data-filter="a" aria-pressed="false">A · Dark</button><button type="button" data-filter="b" aria-pressed="false">B · Warm paper</button></nav>
''' + "".join(rows) + '''
<div class="summary"><section><h2>One campaign, three formats</h2><p>A 60-second launch film introduces the project-to-result story. A 5:50 chaptered tour explains the workspace and all 17 workbench destinations. Six short films each demonstrate one complete action and outcome.</p><p>Keep the current KronOS Agent identity. Label development integrations and Labs clearly. The same real project connects the story; separate tools are not portrayed as an automatic pipeline.</p><a href="edit/script.md">Read the launch picture script</a> · <a href="edit/feature-map.md">Full feature map</a></section><section><h2>The six shorts</h2><ol>''' + social_rows + '''</ol></section></div>
<details><summary>Guided tour: full sequence plan</summary><p class="note">Times below are editorial estimates. The tour capture checklist records the exact fresh actions still needed.</p><table><thead><tr><th>Start</th><th>Chapter</th><th>Picture / action</th></tr></thead><tbody>''' + tour_rows + '''</tbody></table></details>
<details><summary>Capture evidence and production files</summary><p><a href="edit/capture-status.md">Current capture status</a> · <a href="edit/tour-capture-checklist.md">Tour checklist</a> · <a href="edit/social-capture-checklist.md">Social checklist</a> · <a href="edit/campaign-review.md">Shared capture ledger</a></p><p class="note">Existing captures are useful for visual direction, but do not prove a newly proposed action. Final scenes require their actual starting state, action, verified result and preserved source take.</p></details>
<aside class="decision"><h2>Design decision</h2><p>Choose <strong>A · Dark immersive</strong> or <strong>B · Warm editorial</strong>, or name a specific mix. Your choice sets the visual treatment before the detailed visual storyboard and animatic. An editable Figma version can also be prepared.</p></aside>
</main><script>const controls=[...document.querySelectorAll('[data-filter]')];controls.forEach(button=>button.addEventListener('click',()=>{const selected=button.dataset.filter;document.body.classList.toggle('single',selected!=='both');document.querySelectorAll('[data-look]').forEach(figure=>{figure.hidden=selected!=='both'&&figure.dataset.look!==selected});controls.forEach(control=>control.setAttribute('aria-pressed',String(control===button)))}));</script></body></html>'''
    (Root / "design-review.html").write_text(page)
    print(f"Built {Root / 'design-review.html'} with six rendered stills, {len(tour_scenes)} tour scenes and {len(social_items)} social clips.")


if __name__ == "__main__":
    build()
