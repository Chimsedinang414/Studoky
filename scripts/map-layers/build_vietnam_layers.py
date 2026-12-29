"""Build layered 2.5D assets for the Vietnam Village map.

1. Clean plate: patch ONLY the animal region of the AI-edited plate into the original artwork,
   so every other pixel (portal, braziers, waterfalls) stays identical to the landmark UVs.
2. Sprites: chroma-key magenta -> alpha, despill, trim, resize, export lossless WebP.
3. Water mask: R = still water (moats/ponds), G = waterfalls. Used by the backdrop shader.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(r"D:\Project\Studoky")
OUT_DIR = ROOT / "public" / "maps" / "layers" / "vietnam"

ORIGINAL = ROOT / "public" / "maps" / "concepts" / "vietnam-village.jpg"
# (left, top, right, bottom) in original pixels around the baked buffalo + ducks
PATCH_BOX = (655, 508, 802, 626)
PATCH_FEATHER_PX = 8
SPRITE_TARGET_HEIGHT = 320
SPRITE_PADDING_PX = 6
WATERFALL_BOXES = [(240, 418, 304, 600), (1026, 426, 1090, 610)]
# Island top surface (diamond) and the central brick board that must never ripple
ISLAND_POLYGON = [(660, 40), (1215, 330), (690, 655), (125, 335)]
BOARD_POLYGON = [(678, 225), (930, 372), (678, 505), (425, 365)]


def build_clean_plate(edited_path: Path) -> Image.Image:
    original = Image.open(ORIGINAL).convert("RGB")
    edited = Image.open(edited_path).convert("RGB")
    if edited.size != original.size:
        edited = edited.resize(original.size, Image.LANCZOS)

    diff = np.abs(np.asarray(original, np.int16) - np.asarray(edited, np.int16)).mean()
    print(f"mean abs diff original vs edited: {diff:.2f}")

    mask = Image.new("L", original.size, 0)
    left, top, right, bottom = PATCH_BOX
    mask.paste(255, (left + PATCH_FEATHER_PX, top + PATCH_FEATHER_PX,
                     right - PATCH_FEATHER_PX, bottom - PATCH_FEATHER_PX))
    mask = mask.filter(ImageFilter.GaussianBlur(PATCH_FEATHER_PX / 2))
    return Image.composite(edited, original, mask)


def key_sprite(src_path: Path) -> Image.Image:
    rgb = np.asarray(Image.open(src_path).convert("RGB"), np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # "Magenta-ness": high R and B relative to G
    magenta = np.clip((np.minimum(r, b) - g) / 255.0, 0, 1)
    alpha = np.clip(1.0 - (magenta - 0.25) / 0.35, 0, 1)
    # Despill: pull R/B down toward G where magenta fringe remains
    spill = np.clip(magenta * 1.4, 0, 1)[..., None]
    limited = rgb.copy()
    limited[..., 0] = np.minimum(r, g + (r - g) * (1 - spill[..., 0]) + 20)
    limited[..., 2] = np.minimum(b, g + (b - g) * (1 - spill[..., 0]) + 20)
    rgba = np.dstack([limited, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")
    # Erode alpha by 1px to kill the outermost fringe
    a = img.getchannel("A").filter(ImageFilter.MinFilter(3))
    img.putalpha(a)

    bbox = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if bbox is None:
        raise ValueError(f"sprite fully transparent: {src_path}")
    img = img.crop(bbox)
    scale = SPRITE_TARGET_HEIGHT / img.height
    img = img.resize((max(1, round(img.width * scale)), SPRITE_TARGET_HEIGHT), Image.LANCZOS)
    padded = Image.new("RGBA", (img.width + 2 * SPRITE_PADDING_PX,
                                img.height + 2 * SPRITE_PADDING_PX), (0, 0, 0, 0))
    padded.paste(img, (SPRITE_PADDING_PX, SPRITE_PADDING_PX))
    print(f"{src_path.name}: bbox={bbox} -> {padded.size}")
    return padded


def build_water_mask(plate: Image.Image) -> Image.Image:
    hsv = np.asarray(plate.convert("HSV"), np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    height, width = h.shape
    yy, xx = np.mgrid[0:height, 0:width]

    def in_box(box):
        l, t, r, btm = box
        return (xx >= l) & (xx < r) & (yy >= t) & (yy < btm)

    def in_polygon(points):
        poly = Image.new("L", (width, height), 0)
        ImageDraw.Draw(poly).polygon(points, fill=255)
        return np.asarray(poly) > 0

    teal = (h > 145) & (h < 205) & (s > 0.1) & (s < 0.5) & (v > 0.3) & (v < 0.85)
    still = teal & in_polygon(ISLAND_POLYGON) & ~in_polygon(BOARD_POLYGON)
    falls = np.zeros_like(still)
    for box in WATERFALL_BOXES:
        falls |= in_box(box) & (v > 0.5) & (((h > 140) & (h < 220)) | (s < 0.1))

    def soften(arr):
        m = Image.fromarray((arr * 255).astype(np.uint8), "L")
        m = m.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
        return np.asarray(m)

    mask = np.dstack([soften(still), soften(falls), np.zeros_like(h, np.uint8)])
    return Image.fromarray(mask.astype(np.uint8), "RGB")


def main() -> None:
    plate_src, buffalo_src, duck_src = (Path(p) for p in sys.argv[1:4])
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    plate = build_clean_plate(plate_src)
    plate.save(OUT_DIR / "clean-plate.webp", lossless=True, method=6)
    build_water_mask(plate).save(OUT_DIR / "water-mask.png", optimize=True)
    key_sprite(buffalo_src).save(OUT_DIR / "buffalo.webp", lossless=True, method=6)
    key_sprite(duck_src).save(OUT_DIR / "duck.webp", lossless=True, method=6)
    print("done ->", OUT_DIR)


if __name__ == "__main__":
    main()
