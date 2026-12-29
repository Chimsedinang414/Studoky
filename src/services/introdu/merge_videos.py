"""Smoothly merge two sequential intro videos with aligned visual and audio crossfades."""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import logging
from pathlib import Path
import subprocess
import sys

import imageio_ffmpeg

FPS = 24
DEFAULT_FIRST_VIDEO = "gemini_generated_video_5b342ee4.mp4"
DEFAULT_SECOND_VIDEO = "gemini_generated_video_742c7ed4.mp4"
DEFAULT_OUTPUT_VIDEO = "merged_intro.mp4"
DEFAULT_V1_END_FRAME = 222  # 9.250s: after camera settles at 8.04s and audio tapers
DEFAULT_FADE_FRAMES = 20  # 0.833s: matches stationary Candy Island window in video 2
VIDEO_CRF = "17"
VIDEO_PRESET = "slow"
AUDIO_BITRATE = "192k"
AUDIO_SAMPLE_RATE = "48000"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class MergeConfig:
    """Configuration parameters for merging two videos smoothly."""

    first_video: Path
    second_video: Path
    output_video: Path
    v1_end_frame: int = DEFAULT_V1_END_FRAME
    fade_frames: int = DEFAULT_FADE_FRAMES
    fps: int = FPS


def validate_config(config: MergeConfig) -> None:
    """Validate input video files and frame boundary parameters."""
    for path in (config.first_video, config.second_video):
        if not path.is_file():
            raise FileNotFoundError(f"Input video not found: {path}")
    if config.fade_frames <= 0:
        raise ValueError("fade_frames must be a positive integer")
    if config.v1_end_frame <= config.fade_frames:
        raise ValueError("v1_end_frame must be greater than fade_frames")


def build_filter_complex(config: MergeConfig) -> str:
    """Build FFmpeg filter_complex string for frame-exact video and audio crossfades."""
    v1_end_sec = config.v1_end_frame / config.fps
    fade_sec = config.fade_frames / config.fps
    offset_sec = (config.v1_end_frame - config.fade_frames) / config.fps

    # Both clips are aligned to integer 24fps frames so xfade avoids dropped/duplicated frames.
    # Equal-power quarter-sine (qsin) acrossfade keeps perceived loudness smooth without a dip.
    return (
        f"[0:v]trim=start=0:end={v1_end_sec:.6f},setpts=PTS-STARTPTS,"
        f"fps={config.fps},format=yuv420p[v0];"
        f"[1:v]setpts=PTS-STARTPTS,fps={config.fps},format=yuv420p[v1];"
        f"[v0][v1]xfade=transition=fade:duration={fade_sec:.6f}:offset={offset_sec:.6f}[vout];"
        f"[0:a]atrim=start=0:end={v1_end_sec:.6f},asetpts=PTS-STARTPTS[a0];"
        f"[1:a]asetpts=PTS-STARTPTS[a1];"
        f"[a0][a1]acrossfade=d={fade_sec:.6f}:c1=qsin:c2=qsin[aout]"
    )


def build_ffmpeg_command(ffmpeg_exe: str, config: MergeConfig) -> list[str]:
    """Construct the complete FFmpeg CLI command for encoding the merged video."""
    filter_complex = build_filter_complex(config)
    return [
        ffmpeg_exe,
        "-y",
        "-i",
        str(config.first_video),
        "-i",
        str(config.second_video),
        "-filter_complex",
        filter_complex,
        "-map",
        "[vout]",
        "-map",
        "[aout]",
        "-c:v",
        "libx264",
        "-preset",
        VIDEO_PRESET,
        "-crf",
        VIDEO_CRF,
        "-profile:v",
        "high",
        "-pix_fmt",
        "yuv420p",
        "-color_range",
        "tv",
        "-colorspace",
        "smpte170m",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "iec61966-2-1",
        "-c:a",
        "aac",
        "-b:a",
        AUDIO_BITRATE,
        "-ar",
        AUDIO_SAMPLE_RATE,
        "-movflags",
        "+faststart",
        str(config.output_video),
    ]


def merge_videos(config: MergeConfig) -> Path:
    """Execute FFmpeg to produce the smoothly merged video."""
    validate_config(config)
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    command = build_ffmpeg_command(ffmpeg_exe, config)

    logger.info(
        "Merging %s -> %s into %s (v1_end=%d frames, fade=%d frames)",
        config.first_video.name,
        config.second_video.name,
        config.output_video.name,
        config.v1_end_frame,
        config.fade_frames,
    )
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    if result.returncode != 0:
        logger.error("FFmpeg failed:\n%s", result.stderr)
        raise RuntimeError(f"FFmpeg exited with status {result.returncode}")

    logger.info("Successfully created merged video: %s", config.output_video)
    return config.output_video


def parse_args(argv: list[str] | None = None) -> MergeConfig:
    """Parse command-line arguments into a MergeConfig instance."""
    parser = argparse.ArgumentParser(
        description="Smoothly merge two sequential intro videos."
    )
    parser.add_argument("--first", type=Path, default=Path(DEFAULT_FIRST_VIDEO))
    parser.add_argument("--second", type=Path, default=Path(DEFAULT_SECOND_VIDEO))
    parser.add_argument("--output", type=Path, default=Path(DEFAULT_OUTPUT_VIDEO))
    parser.add_argument("--v1-end-frame", type=int, default=DEFAULT_V1_END_FRAME)
    parser.add_argument("--fade-frames", type=int, default=DEFAULT_FADE_FRAMES)
    args = parser.parse_args(argv)
    return MergeConfig(
        first_video=args.first,
        second_video=args.second,
        output_video=args.output,
        v1_end_frame=args.v1_end_frame,
        fade_frames=args.fade_frames,
    )


def main() -> int:
    """CLI entrypoint."""
    try:
        config = parse_args()
        merge_videos(config)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.error("Video merge failed: %s", exc)
        return 1


if __name__ == "__main__":
    sys.exit(main())
