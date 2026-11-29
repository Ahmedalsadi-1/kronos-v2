from pathlib import Path
import html
import json
import subprocess

Root = Path(__file__).resolve().parent
Final = Root / "final"


def duration(path):
    result = subprocess.run(["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "json", str(path)], capture_output=True, text=True, check=True)
    seconds = round(float(json.loads(result.stdout)["format"]["duration"]))
    return f"{seconds // 60}:{seconds % 60:02d}"


films = [
    ("KronOS-launch.mp4", "The launch film", "A full-frame product film, with a captured request, browser activity and its result."),
    ("KronOS-feature-tour.mp4", "The feature tour", "A chaptered overview of the workspace, tools, creative integrations and all 17 workbench destinations."),
    ("KronOS-social-01.mp4", "Give your work room", "Workspace surfaces and spatial composition."),
    ("KronOS-social-02.mp4", "From request to discovery", "A real sent request and recorded browser work. The outcome is discovery, not a booking."),
    ("KronOS-social-03.mp4", "Bring visual context", "Native Designer selection, inspector and composer context."),
    ("KronOS-social-04.mp4", "A scene inside the workspace", "Blend scene and native controls. Development integration; setup required."),
    ("KronOS-social-05.mp4", "Keep the plan close", "Tasks, project context and workspace navigation."),
    ("KronOS-social-06.mp4", "Make room for repeat work", "The actual scheduler configuration interface. It does not claim a captured scheduled execution."),
]
blocks = []
manifest = []
for index, (file, title, description) in enumerate(films):
    path = Final / file
    assert path.exists(), path
    runtime = duration(path)
    portrait = index > 1
    poster = f"production/qa/posters/{path.stem}.jpg"
    blocks.append(f'<section id="film-{index}" class="{"portrait" if portrait else "wide"}"><div class="caption"><span>{index + 1:02d} / {runtime}</span><h2>{html.escape(title)}</h2><p>{html.escape(description)}</p><a href="final/{file}" download>Download MP4</a></div><video controls playsinline preload="metadata" poster="{poster}"><source src="final/{file}" type="video/mp4">Your browser cannot play this file; use the download link.</video></section>')
    manifest.append({"file": file, "title": title, "duration": runtime, "description": description})
page = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KronOS · Films</title><style>
*{box-sizing:border-box}body{margin:0;background:#121316;color:#f4f0e8;font-family:Arial,Helvetica,sans-serif;line-height:1.5}main{max-width:1440px;margin:auto;padding:48px 48px 100px}header{padding:0 0 40px;border-bottom:1px solid #38393b}h1{font-size:clamp(42px,7vw,88px);line-height:1;letter-spacing:-.05em;margin:18px 0}h2{font-size:30px;line-height:1.15;letter-spacing:-.03em;margin:12px 0}p{color:#c0beb8;max-width:760px}a{color:#dec7a4;text-underline-offset:5px}a:focus-visible,video:focus-visible{outline:3px solid #dec7a4;outline-offset:6px}.intro{font-size:19px}.note{font-size:14px;max-width:960px}.nav{display:flex;gap:24px;flex-wrap:wrap;margin-top:25px}section{display:grid;grid-template-columns:310px 1fr;gap:40px;padding:48px 0;border-bottom:1px solid #38393b}section video{display:block;width:100%;background:#090a0c;max-height:820px}.portrait video{max-width:440px;justify-self:center}.caption span{font-size:14px;color:#dec7a4}.caption p{font-size:16px}@media(max-width:850px){main{padding:28px 20px 60px}section{grid-template-columns:1fr;gap:22px}.portrait video{max-height:none;max-width:500px}.nav{gap:14px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
</style></head><body><main><header><div>KronOS / Films</div><h1>Your work, together.</h1><p class="intro">The launch film, a chaptered feature tour and six vertical product films.</p><p class="note">Edited from actual development captures with music and full-frame composition. Development previews and Labs sections are labeled. Some tour topics show navigation or source-backed inventory rather than a recorded end-to-end action.</p><nav class="nav"><a href="#film-0">Launch</a><a href="#film-1">Feature tour</a><a href="#film-2">Six social films</a><a href="final/KronOS-video-package.zip" download>Download the complete set</a></nav></header>''' + "".join(blocks) + '''</main><script>document.querySelectorAll('video').forEach(video=>video.addEventListener('play',()=>document.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause()})));</script></body></html>'''
(Root / "films.html").write_text(page)
(Final / "videos.json").write_text(json.dumps(manifest, indent=4) + "\n")
print(f"Built {Root / 'films.html'} with {len(films)} playable videos.")
