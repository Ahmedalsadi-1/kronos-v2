import argparse
import json
import os
from pathlib import Path
import subprocess

Root = Path(__file__).resolve().parent
Skill = Path("/Users/albsheralsadi/.codex/skills/director/scripts")


def execute(args, path, env):
    with path.open("w") as log:
        result = subprocess.run(args, stdout=log, stderr=subprocess.STDOUT, env=env)
    return result.returncode


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("video")
    args = parser.parse_args()
    video = Path(args.video).resolve()
    env = os.environ.copy()
    env["PYTHONPATH"] = str(Root / "qa-packages")
    info = json.loads(subprocess.run(["ffprobe", "-v", "quiet", "-show_format", "-show_streams", "-of", "json", str(video)], capture_output=True, text=True, check=True).stdout)
    duration = float(info["format"]["duration"])
    target = Root.parent / "preview/films" / video.stem
    target.mkdir(parents=True, exist_ok=True)
    common = ["python3", str(Skill / "preview.py"), "--engine", "video", "--input", str(video), "--from", "0", "--to", str(duration), "--scale", "0.25", "--tiles", "36", "--out", str(target)]
    code = execute(common, target / "motion-check.log", env)
    print(f"{video.name}: whole-render motion check exit {code}", flush=True)
    platform = "reels" if any(s.get("height", 0) > s.get("width", 1) for s in info["streams"] if s["codec_type"] == "video") else "none"
    qa = ["python3", str(Skill / "qa.py"), str(video), "--platform", platform, "--target-lufs", "-16", "--plan-duration", str(duration), "--fast", "--out", str(target / "delivery")]
    code = execute(qa, target / "delivery-check.log", env)
    print(f"{video.name}: container/audio/black/freeze QA exit {code}", flush=True)
    premium = ["python3", str(Skill / "premium.py"), str(video), "--reference", "/Users/albsheralsadi/kronterm/video/out/launch-v2/kronos-v2-launch-v1.mp4", "--fps", "1", "--out", str(target / "premium")]
    code = execute(premium, target / "premium-check.log", env)
    print(f"{video.name}: reference comparison exit {code}; visual review still required", flush=True)


if __name__ == "__main__":
    main()
