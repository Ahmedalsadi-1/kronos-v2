import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import math
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont

Root = Path(__file__).resolve().parent
FontRegular = "/System/Library/Fonts/HelveticaNeue.ttc"
FontBold = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"


def run(command, log):
    with Path(log).open("w") as output:
        result = subprocess.run(command, stdout=output, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError(f"Command failed: {log}\n{Path(log).read_text()[-3500:]}")


def fit_lines(text, font, width, draw):
    lines, line = [], ""
    for word in text.split():
        candidate = f"{line} {word}".strip()
        if line and draw.textlength(candidate, font=font) > width:
            lines.append(line)
            line = word
        else:
            line = candidate
    if line:
        lines.append(line)
    return lines


def overlay(shot, width, height, index, count, destination):
    portrait = height > width
    image = Image.new("RGBA", (width, height))
    draw = ImageDraw.Draw(image)
    margin = 76 if portrait else 80
    bottom = height - (610 if portrait else 260)
    gradient_top = bottom - (170 if portrait else 180)
    for y in range(gradient_top, height):
        progress = (y - gradient_top) / (height - gradient_top)
        draw.line((0, y, width, y), fill=(12, 13, 16, int(235 * progress**0.55)))
    for y in range(0, 170 if portrait else 130):
        alpha = int(100 * (1 - y / (170 if portrait else 130)))
        draw.line((0, y, width, y), fill=(10, 11, 14, alpha))
    brand = ImageFont.truetype(FontBold, 32 if portrait else 26)
    small = ImageFont.truetype(FontRegular, 25 if portrait else 20)
    body = ImageFont.truetype(FontRegular, 32 if portrait else 30)
    title = ImageFont.truetype(FontBold, 76 if portrait else 68)
    top = 280 if portrait else 64
    draw.rounded_rectangle(
        (margin - 20, top - 14, width - margin + 20 if portrait else min(width - margin, 1250), top + (120 if portrait else 95)),
        radius=8,
        fill=(12, 13, 16, 205),
    )
    draw.text((margin, top), "KronOS", font=brand, fill="#faf7ef")
    label = shot.get("label", "Private-beta development")
    if label:
        label_lines = fit_lines(label, small, width - 2 * margin, draw)
        for line_index, line in enumerate(label_lines):
            draw.text((margin, top + 48 + line_index * 32), line, font=small, fill="#e4cda8")
    title_lines = fit_lines(shot.get("title", ""), title, width - 2 * margin - (10 if portrait else 220), draw)
    if len(title_lines) > 3:
        title = ImageFont.truetype(FontBold, 62 if portrait else 56)
        title_lines = fit_lines(shot.get("title", ""), title, width - 2 * margin, draw)
    step = int(title.size * 1.12)
    y = bottom - max(0, len(title_lines) - 1) * step
    for line in title_lines:
        draw.text((margin, y), line, font=title, fill="#faf7ef", stroke_width=1, stroke_fill="#171719")
        y += step
    subtitle_lines = fit_lines(shot.get("subtitle", ""), body, width - 2 * margin - (0 if portrait else 100), draw)
    for line in subtitle_lines[:3]:
        draw.text((margin, y + 18), line, font=body, fill="#dedbd4")
        y += 42
    if shot.get("footer"):
        draw.text((margin, height - (350 if portrait else 54)), shot["footer"], font=small, fill="#d8d2c7")
    image.save(destination)


def render_scene(shot, number, extra, plan, work):
    width, height, fps = plan["width"], plan["height"], plan.get("fps", 30)
    frames = round(shot["duration"] * fps) + extra
    duration = frames / fps
    source = Path(shot["source"])
    if not source.is_file():
        raise FileNotFoundError(source)
    picture = work / f"overlay-{number:03d}.png"
    overlay(shot, width, height, number, len(plan["shots"]), picture)
    destination = work / f"scene-{number:03d}.mp4"
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-threads", "1"]
    is_video = shot.get("kind") == "video" or source.suffix.lower() in [".mov", ".mp4", ".webm"]
    if is_video:
        command += ["-ss", str(shot.get("source_start", 0)), "-i", str(source)]
    else:
        command += ["-loop", "1", "-framerate", str(fps), "-i", str(source)]
    command += ["-loop", "1", "-framerate", str(fps), "-i", str(picture)]
    filters = []
    crop = shot.get("crop")
    if crop:
        filters.append(f"crop={crop['width']}:{crop['height']}:{crop['x']}:{crop['y']}")
    filters += [f"fps={fps}", f"tpad=stop_mode=clone:stop_duration={duration}"]
    scale_width, scale_height = round(width * 1.5), round(height * 1.5)
    fx, fy = shot.get("focus_x", 0.5), shot.get("focus_y", 0.5)
    filters += [
        f"scale={scale_width}:{scale_height}:force_original_aspect_ratio=increase:flags=lanczos",
        f"crop={scale_width}:{scale_height}:(iw-ow)*{fx}:(ih-oh)*{fy}",
    ]
    z0, z1 = shot.get("zoom_start", 1.01), shot.get("zoom_end", 1.065)
    progress = f"on/{max(1, frames - 1)}"
    # One monotone camera curve keeps moving through the shot; source footage retains its real timing.
    zoom = f"{z0}+({z1}-{z0})*(0.35*({progress})+0.65*(1-exp(-2*({progress})))/(1-exp(-2)))"
    filters += [
        f"zoompan=z='{zoom}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)*{fy}':d=1:s={width}x{height}:fps={fps}",
        "setsar=1",
        "format=yuv420p",
    ]
    graph = f"[0:v]{','.join(filters)}[scene];[1:v]format=rgba,fade=t=in:st=0:d=0.23:alpha=1[text];[scene][text]overlay=0:'14*exp(-t*7)':shortest=1:format=auto,format=yuv420p[out]"
    command += [
        "-filter_complex_threads", "1", "-filter_complex", graph, "-map", "[out]", "-an",
        "-frames:v", str(frames), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
        "-pix_fmt", "yuv420p", "-threads", "2", "-movflags", "+faststart", str(destination),
    ]
    run(command, work / f"scene-{number:03d}.log")
    print(f"Rendered {number + 1}/{len(plan['shots'])}: {shot.get('id', number)}", flush=True)
    return destination


def stitch_group(shots, paths, group_index, plan, work, transition):
    output = work / f"group-{group_index:03d}.mp4"
    if len(paths) == 1:
        output.write_bytes(paths[0].read_bytes())
        return output
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y"]
    for path in paths:
        command += ["-threads", "1", "-i", str(path)]
    graph = []
    for i in range(len(paths)):
        graph.append(f"[{i}:v]settb=AVTB,setpts=PTS-STARTPTS,format=yuv420p[v{i}]")
    previous = "v0"
    offset = 0
    for i in range(1, len(paths)):
        offset += shots[i - 1]["duration"]
        current = f"mix{i}"
        graph.append(f"[{previous}][v{i}]xfade=transition=fade:duration={transition}:offset={offset}[{current}]")
        previous = current
    command += [
        "-filter_complex_threads", "1", "-filter_complex", ";".join(graph), "-map", f"[{previous}]", "-an",
        "-frames:v", str(round(sum(s["duration"] for s in shots) * plan.get("fps", 30))),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-threads", "2", str(output),
    ]
    run(command, work / f"group-{group_index:03d}.log")
    return output


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("plan")
    parser.add_argument("output")
    parser.add_argument("--workers", type=int, default=1)
    args = parser.parse_args()
    plan_path = Path(args.plan).resolve()
    plan = json.loads(plan_path.read_text())
    work = plan_path.parent / "render"
    work.mkdir(exist_ok=True)
    output = Path(args.output).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        raise FileExistsError(f"Preserve existing review: {output}")
    shots = plan["shots"]
    assert all(shot["duration"] > 0 for shot in shots)
    fps = plan.get("fps", 30)
    transition_frames = 12
    transition = transition_frames / fps
    groups = [shots[i : i + 5] for i in range(0, len(shots), 5)]
    results = []
    index = 0
    for group_index, group in enumerate(groups):
        with ThreadPoolExecutor(max_workers=args.workers) as executor:
            futures = [
                executor.submit(render_scene, shot, index + j, transition_frames if j < len(group) - 1 else 0, plan, work)
                for j, shot in enumerate(group)
            ]
            paths = [future.result() for future in futures]
        results.append(stitch_group(group, paths, group_index, plan, work, transition))
        index += len(group)
    concat = work / "concat.txt"
    concat.write_text("".join("file '" + str(path).replace("'", "'\\''") + "'\n" for path in results))
    duration = sum(shot["duration"] for shot in shots)
    music = Path(plan.get("music", str(Root.parents[1] / "public/launch-v2/score.wav")))
    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat),
        "-stream_loop", "-1", "-i", str(music), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
        "-af", f"afade=t=in:d=0.4,afade=t=out:st={duration - 1.4}:d=1.4,loudnorm=I=-16:TP=-1.5:LRA=11",
        "-t", str(duration), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", str(output),
    ]
    run(command, work / "final-mux.log")
    metadata = subprocess.run(["ffprobe", "-v", "quiet", "-show_format", "-show_streams", "-of", "json", str(output)], capture_output=True, text=True, check=True)
    (work / "output-metadata.json").write_text(metadata.stdout)
    print(f"Completed {output}: {duration}s", flush=True)


if __name__ == "__main__":
    main()
