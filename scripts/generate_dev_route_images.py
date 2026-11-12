"""
ZAČASNI razvojni skript: generira placeholder slike za smeri (testni podatki).

Slike se shranijo v static/images/routes/<route_id>-<order_number>.jpg.
Imena datotek morajo ustrezati tistim, ki jih dev_router.seed_all() vpiše
v tabelo route_images (image_url = MEDIA_BASE_URL + "/images/routes/...").

Zagon: python -m scripts.generate_dev_route_images
"""

import hashlib
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from src.routers.dev_router import ROUTE_IMAGE_CAPTIONS, ROUTES_SEED

OUT_DIR = Path(__file__).resolve().parent.parent / "static" / "images" / "routes"
SIZE = (800, 600)


def _color_for(route_id: str) -> tuple[int, int, int]:
    """Deterministična barva glede na id smeri, da so slike med sabo razločljive."""
    digest = hashlib.sha1(route_id.encode()).hexdigest()
    return (
        int(digest[0:2], 16) % 156 + 40,
        int(digest[2:4], 16) % 156 + 40,
        int(digest[4:6], 16) % 156 + 40,
    )


def _draw_mountain(draw: ImageDraw.ImageDraw, size: tuple[int, int], color: tuple[int, int, int]) -> None:
    w, h = size
    light = tuple(min(255, c + 60) for c in color)
    draw.polygon([(w * 0.08, h * 0.88), (w * 0.38, h * 0.32), (w * 0.64, h * 0.88)], fill=light)
    draw.polygon([(w * 0.46, h * 0.88), (w * 0.76, h * 0.18), (w * 1.0, h * 0.88)], fill=color)


def make_image(route_id: str, name: str, order_number: int, path: Path) -> None:
    color = _color_for(route_id)
    bg = tuple(min(255, c + 90) for c in color)
    img = Image.new("RGB", SIZE, color=bg)
    draw = ImageDraw.Draw(img)
    _draw_mountain(draw, SIZE, color)

    font_big = ImageFont.load_default(size=36)
    font_small = ImageFont.load_default(size=22)

    draw.text((30, 30), name, fill="white", font=font_big, stroke_width=2, stroke_fill="black")
    caption = ROUTE_IMAGE_CAPTIONS[order_number % len(ROUTE_IMAGE_CAPTIONS)]
    draw.text(
        (30, SIZE[1] - 60),
        f"{caption} ({order_number + 1}/{len(ROUTE_IMAGE_CAPTIONS)})",
        fill="white",
        font=font_small,
        stroke_width=2,
        stroke_fill="black",
    )

    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "JPEG", quality=85)


def main() -> None:
    created = 0
    for route in ROUTES_SEED:
        for order_number in range(len(ROUTE_IMAGE_CAPTIONS)):
            out_path = OUT_DIR / f"{route['id']}-{order_number}.jpg"
            make_image(route["id"], route["name"], order_number, out_path)
            created += 1
    print(f"Ustvarjenih {created} slik v {OUT_DIR}")


if __name__ == "__main__":
    main()
