from pathlib import Path
import json
import subprocess

from PIL import Image, ImageDraw, ImageFont

Root = Path(__file__).resolve().parent
plan = json.loads((Root / "tour/plan.json").read_text())
headers = Root / "tour/headers"
headers.mkdir(exist_ok=True)
regular = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 20)
bold = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 26)
entries = []
for index, shot in enumerate(plan["shots"]):
    image = Image.new("RGBA", (1920, 180))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((60, 45, 1500, 160), radius=8, fill=(12, 13, 16, 245))
    draw.text((80, 64), "KronOS", font=bold, fill="#faf7ef")
    draw.text((80, 112), shot.get("label", "Private-beta development"), font=regular, fill="#e4cda8")
    destination = headers / f"header-{index:03d}.png"
    image.save(destination)
    entries.append(f"file '{destination}'\nduration {shot['duration']}\n")
entries.append(f"file '{destination}'\n")
concat = headers / "headers.ffconcat"
concat.write_text("ffconcat version 1.0\n" + "".join(entries))
source = Root.parent / "final/KronOS-feature-tour.mp4"
destination = Root / "tour/KronOS-feature-tour-checked.mp4"
duration = sum(shot["duration"] for shot in plan["shots"])
command = [
    "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-threads", "1", "-i", str(source),
    "-f", "concat", "-safe", "0", "-i", str(concat), "-filter_complex_threads", "1",
    "-filter_complex", "[1:v]fps=30,format=rgba[header];[0:v][header]overlay=0:0:shortest=1,format=yuv420p[out]",
    "-map", "[out]", "-map", "0:a:0", "-map_metadata", "0", "-map_chapters", "0",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-threads", "2", "-c:a", "copy",
    "-t", str(duration), "-movflags", "+faststart", str(destination),
]
with (Root / "tour/header-finish.log").open("w") as log:
    result = subprocess.run(command, stdout=log, stderr=subprocess.STDOUT)
assert result.returncode == 0
assert destination.stat().st_size > 1_000_000
source.rename(Root / "tour/KronOS-feature-tour-pre-qa.mp4")
destination.rename(source)
print(f"Finished readable source/development labels and retained chapters: {source}")
