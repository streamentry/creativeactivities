#!/usr/bin/env python3
"""Build the Google Play feature graphic (1024 by 500) from approved store art.

From 1.12.0: the generated craft-table scene (art/feature-scene.png, two hands
making a card, no text), a cream wash on the left, and the store name and
subtitle from metadata/app-store.en-US.json in the app's own typeface
(Atkinson Hyperlegible Next, assets/fonts). No UI, timer or score appears.

Usage: python3 scripts/compose_feature_graphic.py
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / 'assets/screenshots/en-US'
METADATA = ROOT / 'metadata/app-store.en-US.json'
OUT = SHOTS / 'android/feature-graphic.png'

SIZE = (1024, 500)
INK = (36, 55, 47)
MUTED = (62, 74, 66)
CANVAS = (250, 248, 242)
TEXT_LEFT = 64


def cover(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    width, height = size
    scale = max(width / image.width, height / image.height)
    scaled = image.resize((round(image.width * scale), round(image.height * scale)),
                          Image.LANCZOS)
    left = (scaled.width - width) // 2
    top = (scaled.height - height) // 2
    return scaled.crop((left, top, left + width, top + height))


def main() -> None:
    argparse.ArgumentParser(description=__doc__).parse_args()
    meta = json.loads(METADATA.read_text())
    fonts = ROOT / 'assets/fonts'

    def face(weight: str, size: int) -> ImageFont.FreeTypeFont:
        return ImageFont.truetype(str(fonts / f'AtkinsonHyperlegibleNext-{weight}.ttf'), size)

    scene = Image.open(SHOTS / 'art/feature-scene.png').convert('RGBA')
    out = cover(scene, SIZE)
    wash = Image.new('RGBA', SIZE, CANVAS + (0,))
    draw = ImageDraw.Draw(wash)
    for x in range(SIZE[0]):
        alpha = int(225 * max(0.0, 1 - (x / (SIZE[0] * 0.58)) ** 2.4))
        draw.line([(x, 0), (x, SIZE[1])], fill=CANVAS + (alpha,))
    out.alpha_composite(wash)
    draw = ImageDraw.Draw(out)
    title = face('Bold', 66)
    first, second = meta['name'].split(' for ', 1)
    draw.text((TEXT_LEFT, 132), first, font=title, fill=INK)
    draw.text((TEXT_LEFT, 210), f'for {second}', font=title, fill=INK)
    draw.text((TEXT_LEFT, 312), meta['subtitle'], font=face('Medium', 34), fill=MUTED)
    out.convert('RGB').save(OUT, 'PNG', optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
