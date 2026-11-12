"""
ZAČASNI razvojni skript: generira placeholder slike za gore (testni podatki).

Slike se shranijo v static/images/mountains/<mountain_id>.jpg. Ime datoteke
mora ustrezati tistemu, ki ga dev_router.seed_all() vpiše v
Mountain.image_url (image_url = MEDIA_BASE_URL + "/images/mountains/...").

Zagon: python -m scripts.generate_dev_mountain_images
"""

import hashlib
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from src.routers.dev_router import MOUNTAINS_SEED

OUT_DIR = Path(__file__).resolve().parent.parent / "static" / "images" / "mountains"
SIZE = (800, 600)


def _color_for(mountain_id: str) -> tuple[int, int, int]:
    """Deterministična barva glede na id gore, da so slike med sabo razločljive."""
    digest = hashlib.sha1(mountain_id.encode()).hexdigest()
    return (
        int(digest[0:2], 16) % 146 + 50,
        int(digest[2:4], 16) % 146 + 50,
        int(digest[4:6], 16) % 156 + 60,
    )


def _draw_peak(draw: ImageDraw.ImageDraw, size: tuple[int, int], color: tuple[int, int, int]) -> None:
    w, h = size
    light = tuple(min(255, c + 70) for c in color)
    snow = (250, 250, 252)
    draw.polygon([(w * 0.05, h * 0.9), (w * 0.5, h * 0.12), (w * 0.95, h * 0.9)], fill=color)
    draw.polygon([(w * 0.38, h * 0.32), (w * 0.5, h * 0.12), (w * 0.62, h * 0.32), (w * 0.5, h * 0.4)], fill=snow)
    draw.polygon([(w * 0.0, h * 0.9), (w * 0.3, h * 0.5), (w * 0.52, h * 0.9)], fill=light)


def make_image(mountain_id: str, name: str, elevation: int, group: str, path: Path) -> None:
    color = _color_for(mountain_id)
    bg = tuple(min(255, c + 95) for c in color)
    img = Image.new("RGB", SIZE, color=bg)
    draw = ImageDraw.Draw(img)
    _draw_peak(draw, SIZE, color)

    font_big = ImageFont.load_default(size=40)
    font_small = ImageFont.load_default(size=22)

    draw.text((30, 30), name, fill="white", font=font_big, stroke_width=2, stroke_fill="black")
    draw.text(
        (30, SIZE[1] - 60),
        f"{elevation} m - {group}",
        fill="white",
        font=font_small,
        stroke_width=2,
        stroke_fill="black",
    )

    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "JPEG", quality=85)


def main() -> None:
    created = 0
    for id_, name, elevation, group in MOUNTAINS_SEED:
        out_path = OUT_DIR / f"{id_}.jpg"
        make_image(id_, name, elevation, group, out_path)
        created += 1
    print(f"Ustvarjenih {created} slik v {OUT_DIR}")


if __name__ == "__main__":
    main()
