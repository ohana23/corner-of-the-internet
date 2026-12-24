#!/usr/bin/env python3
"""Generate lighter homepage media while keeping original source files."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
SOURCE = ROOT / "source-assets"
ARTIFACTS = PUBLIC / "artifacts"
CAROUSEL = ARTIFACTS / "carousel"
MANIFEST = ROOT / "data" / "home-media.json"

HOME_STILLS = [
    "viewer-concept.webp",
    "camera-redesign-ipad.webp",
    "procore-ai-go.webp",
    "camera-redesign.webp",
    "insta360-pairing.webp",
    "timeline-scrubber.webp",
    "groundbreak-24.webp",
    "liquid-glass-icon.webp",
    "procore-main-app.webp",
    "procore-icons.webp",
    "crop-layers.webp",
    "workforce-crisis-data.webp",
    "snippets-icon.webp",
    "snippets-start-screen-new.webp",
    "snippets-profile-new.webp",
    "sportai-start-winning.webp",
    "sportai-three-designs.webp",
    "sportai-3d-phones.webp",
    "sportai-appstore.webp",
    "sportai-optimize.webp",
    "sportai-results.webp",
    "sportai-total-results.webp",
    "sportai-weeks.webp",
]

HOME_VIDEOS = [
    "procore-camera-metadata.mp4",
    "procore-safety-observation.mp4",
    "timeline-scrubber-video.mp4",
]

HOME_POSTERS = [
    "procore-camera-metadata-poster.jpg",
    "procore-safety-observation-poster.jpg",
]

ANIMATIONS = [
    {
        "source": ARTIFACTS / "snippet-prototype.gif",
        "stem": "snippet-prototype",
    },
    {
        "source": ARTIFACTS / "snippets-timer.gif",
        "stem": "snippets-timer",
    },
    {
        "source": ARTIFACTS / "snippets-montage.webp",
        "stem": "snippets-montage",
    },
]

JEWELS = [
    "balls-jewels.png",
    "hammer-jewel.png",
    "geico-jewel.png",
]

LIGHTBOX_MAX = 3200
CAROUSEL_1X_HEIGHT = 440
CAROUSEL_2X_HEIGHT = 880


def ensure_source(path: Path) -> Path:
    relative = path.relative_to(PUBLIC)
    dest = SOURCE / relative
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        shutil.copy2(path, dest)
    return dest


def even(value: int) -> int:
    return max(2, value - (value % 2))


def save_webp(image: Image.Image, dest: Path, quality: int) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    converted = image.convert("RGBA") if "A" in image.getbands() else image.convert("RGB")
    converted.save(dest, "WEBP", quality=quality, method=4)


def resize_to_max(image: Image.Image, max_side: int) -> Image.Image:
    width, height = image.size
    scale = min(1.0, max_side / max(width, height))
    if scale == 1.0:
        return image
    size = (max(1, round(width * scale)), max(1, round(height * scale)))
    return image.resize(size, Image.Resampling.LANCZOS)


def resize_to_height(image: Image.Image, height: int) -> Image.Image:
    width, current_height = image.size
    if current_height <= height:
        return image
    new_width = max(1, round(width * (height / current_height)))
    return image.resize((new_width, height), Image.Resampling.LANCZOS)


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def encode_mp4(input_path: Path, output_path: Path, crf: int = 20) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-an",
            "-movflags",
            "+faststart",
            "-pix_fmt",
            "yuv420p",
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            str(crf),
            str(output_path),
        ]
    )


def encode_webm(input_path: Path, output_path: Path, crf: int = 32) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-an",
            "-pix_fmt",
            "yuv420p",
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libvpx-vp9",
            "-b:v",
            "0",
            "-crf",
            str(crf),
            "-row-mt",
            "1",
            str(output_path),
        ]
    )


def extract_poster(video_path: Path, poster_path: Path) -> None:
    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video_path),
            "-frames:v",
            "1",
            str(poster_path),
        ]
    )


def animation_to_mp4(source: Path, dest: Path) -> tuple[int, int]:
    image = Image.open(source)
    width, height = image.size
    if source.suffix.lower() == ".gif":
        encode_mp4(source, dest, crf=18)
        return even(width), even(height)

    frames_dir = Path("/tmp/homepage-anim-frames") / dest.stem
    if frames_dir.exists():
        shutil.rmtree(frames_dir)
    frames_dir.mkdir(parents=True)
    durations = []
    for index in range(image.n_frames):
        image.seek(index)
        durations.append(image.info.get("duration") or 50)
        image.convert("RGB").save(frames_dir / f"f{index:03d}.png")
    fps = max(1, round(1000 / (sum(durations) / len(durations))))
    run(
        [
            "ffmpeg",
            "-y",
            "-framerate",
            str(fps),
            "-i",
            str(frames_dir / "f%03d.png"),
            "-an",
            "-movflags",
            "+faststart",
            "-pix_fmt",
            "yuv420p",
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "20",
            str(dest),
        ]
    )
    return even(width), even(height)


def optimize_still(name: str) -> dict:
    public_path = ARTIFACTS / name
    source_path = ensure_source(public_path)
    image = Image.open(source_path)
    lightbox = resize_to_max(image, LIGHTBOX_MAX)
    save_webp(lightbox, public_path, quality=82)

    stem = Path(name).stem
    carousel_2x = resize_to_height(lightbox, CAROUSEL_2X_HEIGHT)
    carousel_1x = resize_to_height(lightbox, CAROUSEL_1X_HEIGHT)
    path_2x = CAROUSEL / f"{stem}.webp"
    path_1x = CAROUSEL / f"{stem}-1x.webp"
    save_webp(carousel_2x, path_2x, quality=78)
    save_webp(carousel_1x, path_1x, quality=76)

    lightbox_size = Image.open(public_path).size
    size_1x = Image.open(path_1x).size
    size_2x = Image.open(path_2x).size
    return {
        "src": f"/artifacts/{name}",
        "width": lightbox_size[0],
        "height": lightbox_size[1],
        "displaySrc": f"/artifacts/carousel/{stem}.webp",
        "srcSet": (
            f"/artifacts/carousel/{stem}-1x.webp {size_1x[0]}w, "
            f"/artifacts/carousel/{stem}.webp {size_2x[0]}w, "
            f"/artifacts/{name} {lightbox_size[0]}w"
        ),
        "bytes": {
            "original": source_path.stat().st_size,
            "lightbox": public_path.stat().st_size,
            "carousel2x": path_2x.stat().st_size,
            "carousel1x": path_1x.stat().st_size,
        },
    }


def optimize_poster(name: str) -> dict:
    public_path = ARTIFACTS / name
    source_path = ensure_source(public_path)
    image = Image.open(source_path)
    webp_name = f"{Path(name).stem}.webp"
    dest = ARTIFACTS / webp_name
    save_webp(resize_to_height(image, CAROUSEL_2X_HEIGHT), dest, quality=78)
    if public_path.exists() and public_path != dest:
        public_path.unlink()
    return {
        "src": f"/artifacts/{webp_name}",
        "bytes": {
            "original": source_path.stat().st_size,
            "optimized": dest.stat().st_size,
        },
    }


def optimize_video(name: str) -> dict:
    public_path = ARTIFACTS / name
    source_path = ensure_source(public_path)
    tmp_mp4 = Path("/tmp") / f"opt-{name}"
    encode_mp4(source_path, tmp_mp4, crf=26)
    if tmp_mp4.stat().st_size < source_path.stat().st_size:
        shutil.copy2(tmp_mp4, public_path)
    webm_path = ARTIFACTS / f"{Path(name).stem}.webm"
    encode_webm(public_path, webm_path, crf=34)
    probe = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height",
            "-of",
            "csv=p=0",
            str(public_path),
        ],
        text=True,
    ).strip()
    width, height = [int(part) for part in probe.split(",")]
    return {
        "src": f"/artifacts/{name}",
        "webm": f"/artifacts/{webm_path.name}",
        "width": width,
        "height": height,
        "bytes": {
            "original": source_path.stat().st_size,
            "mp4": public_path.stat().st_size,
            "webm": webm_path.stat().st_size,
        },
    }


def optimize_animation(entry: dict) -> dict:
    source_public = entry["source"]
    source_path = ensure_source(source_public)
    stem = entry["stem"]
    mp4_path = ARTIFACTS / f"{stem}.mp4"
    webm_path = ARTIFACTS / f"{stem}.webm"
    poster_path = ARTIFACTS / f"{stem}-poster.webp"
    width, height = animation_to_mp4(source_path, mp4_path)
    encode_webm(mp4_path, webm_path, crf=32)
    poster_png = Path("/tmp") / f"{stem}-poster.png"
    extract_poster(mp4_path, poster_png)
    save_webp(Image.open(poster_png), poster_path, quality=78)
    if source_public.exists():
        source_public.unlink()
    return {
        "src": f"/artifacts/{stem}.mp4",
        "webm": f"/artifacts/{stem}.webm",
        "poster": f"/artifacts/{stem}-poster.webp",
        "width": width,
        "height": height,
        "bytes": {
            "original": source_path.stat().st_size,
            "mp4": mp4_path.stat().st_size,
            "webm": webm_path.stat().st_size,
            "poster": poster_path.stat().st_size,
        },
    }


def optimize_avatar() -> dict:
    public_path = PUBLIC / "avatar.webp"
    source_path = ensure_source(public_path)
    image = Image.open(source_path).convert("RGB")
    image.thumbnail((480, 480), Image.Resampling.LANCZOS)
    save_webp(image, public_path, quality=82)
    return {
        "src": "/avatar.webp",
        "width": image.size[0],
        "height": image.size[1],
        "bytes": {
            "original": source_path.stat().st_size,
            "optimized": public_path.stat().st_size,
        },
    }


def optimize_jewel(name: str) -> dict:
    public_path = PUBLIC / name
    source_path = ensure_source(public_path)
    image = Image.open(source_path).convert("RGBA")
    dest = PUBLIC / f"{Path(name).stem}.webp"
    save_webp(image, dest, quality=80)
    if public_path.exists():
        public_path.unlink()
    return {
        "src": f"/{dest.name}",
        "bytes": {
            "original": source_path.stat().st_size,
            "optimized": dest.stat().st_size,
        },
    }


def main() -> None:
    CAROUSEL.mkdir(parents=True, exist_ok=True)
    manifest = {
        "stills": {},
        "videos": {},
        "posters": {},
        "animations": {},
        "avatar": {},
        "jewels": {},
    }

    print("Optimizing avatar...")
    manifest["avatar"] = optimize_avatar()
    print("Optimizing jewels...")
    for name in JEWELS:
        manifest["jewels"][name] = optimize_jewel(name)
    print("Optimizing stills...")
    for name in HOME_STILLS:
        print(f"  {name}")
        manifest["stills"][name] = optimize_still(name)
    print("Optimizing posters...")
    for name in HOME_POSTERS:
        manifest["posters"][name] = optimize_poster(name)
    print("Optimizing videos...")
    for name in HOME_VIDEOS:
        print(f"  {name}")
        manifest["videos"][name] = optimize_video(name)
    print("Converting animations...")
    for entry in ANIMATIONS:
        print(f"  {entry['stem']}")
        manifest["animations"][entry["stem"]] = optimize_animation(entry)

    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Wrote {MANIFEST}")


if __name__ == "__main__":
    main()
