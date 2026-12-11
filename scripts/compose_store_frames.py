#!/usr/bin/env python3
"""Compose the App Store and Google Play frames from real captures.

Each frame is a generated craft-table backdrop (art/backdrop-<tone>.png, no
text or UI in it), a small brand label, the headline and supporting text from
metadata/app-store.en-US.json, and a drawn device bezel holding the unchanged
capture from assets/screenshots/en-US/raw/<device>/<raw>.png. The capture is
only scaled and clipped to the rounded screen; nothing in it is drawn or
edited. Frames use the app's own type (Atkinson Hyperlegible Next) and the
DESIGN.md palette.

Usage: python3 scripts/compose_store_frames.py <iphone|ipad|android> [...]
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / 'assets/screenshots/en-US'
FONTS = ROOT / 'assets/fonts'
METADATA = ROOT / 'metadata/app-store.en-US.json'

INK = (36, 55, 47)          # DESIGN.md ink
INK_DEEP = (22, 35, 29)     # ink-deep, the bezel
MUTED = (62, 74, 66)        # supporting text, darker than ink-muted for 4.5:1 on tints
SUN_PALE = (251, 232, 181)  # the label pill
CANVAS = (250, 248, 242)
TONES = ['sage', 'sun', 'clay']
LABEL = 'Creative Activities'

# Frame size, capture size, and layout per device, in frame pixels.
DEVICES = {
    'iphone': dict(size=(1320, 2868), capture=(1320, 2868), margin=70,
                   head=140, sub=62, label=44, top=150, screen_w=1010,
                   radius=118, bezel=26, gap=86),
    'ipad': dict(size=(2064, 2752), capture=(2064, 2752), margin=150,
                 head=156, sub=70, label=48, top=150, screen_w=1560,
                 radius=56, bezel=30, gap=96),
    'android': dict(size=(1440, 2560), capture=(1080, 2400), margin=90,
                    head=136, sub=60, label=42, top=130, screen_w=960,
                    radius=70, bezel=24, gap=80),
}


def font(weight, size):
    return ImageFont.truetype(str(FONTS / f'AtkinsonHyperlegibleNext-{weight}.ttf'), size)


def cover(image, size):
    """Scale and centre-crop the backdrop to fill the frame."""
    scale = max(size[0] / image.width, size[1] / image.height)
    resized = image.convert('RGB').resize(
        (round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    left = (resized.width - size[0]) // 2
    top = (resized.height - size[1]) // 2
    return resized.crop((left, top, left + size[0], top + size[1]))


def wrap(draw, text, face, width):
    """Greedy wrap; two lines are rebalanced so neither ends with a widow."""
    lines = greedy_wrap(draw, text, face, width)
    if len(lines) != 2:
        return lines
    words = text.split()
    splits = [(' '.join(words[:i]), ' '.join(words[i:])) for i in range(1, len(words))]
    fitting = [pair for pair in splits
               if max(draw.textlength(part, font=face) for part in pair) <= width]
    return list(min(fitting, key=lambda pair: max(
        draw.textlength(part, font=face) for part in pair)))


def greedy_wrap(draw, text, face, width):
    lines, line = [], ''
    for word in text.split():
        trial = f'{line} {word}'.strip()
        if draw.textlength(trial, font=face) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def headline_lines(draw, text, face, width):
    # Keep a deliberate break after a full stop ("No Timers. No Rush.").
    parts = text.replace('. ', '.\n').split('\n')
    return [line for part in parts for line in wrap(draw, part, face, width)]


def rounded_mask(size, radius):
    big = Image.new('L', (size[0] * 2, size[1] * 2), 0)
    ImageDraw.Draw(big).rounded_rectangle(
        [0, 0, size[0] * 2 - 1, size[1] * 2 - 1], radius=radius * 2, fill=255)
    return big.resize(size, Image.LANCZOS)


def legibility_wash(frame, height):
    """A soft cream fade behind the text so it reads on any backdrop."""
    wash = Image.new('RGBA', frame.size, CANVAS + (0,))
    draw = ImageDraw.Draw(wash)
    for y in range(height):
        alpha = int(205 * (1 - (y / height) ** 2.2))
        draw.line([(0, y), (frame.width, y)], fill=CANVAS + (alpha,))
    frame.alpha_composite(wash)


def compose(screen, device, backdrop, scene=None):
    spec = DEVICES[device]
    width, height = spec['size']
    frame = cover(backdrop, spec['size']).convert('RGBA')
    draw = ImageDraw.Draw(frame)
    text_width = width - 2 * spec['margin']

    label_face = font('Bold', spec['label'])
    head_face = font('Bold', spec['head'])
    sub_face = font('Medium', spec['sub'])
    head = headline_lines(draw, screen['headline'], head_face, text_width)
    sub = wrap(draw, screen['supporting_text'], sub_face, text_width)

    head_step = int(spec['head'] * 1.08)
    sub_step = int(spec['sub'] * 1.3)
    pill_h = int(spec['label'] * 1.9)
    if len(head) > 2 or len(sub) > 2:
        raise SystemExit(f'{device}: "{screen["headline"]}" needs over two lines; shorten it')

    def block(heads, subs):
        return head_step * heads + int(spec['sub'] * 0.6) + sub_step * subs

    # The device sits at the same height in every frame; the text block is
    # centred in the room above it, which fits two headline and two
    # supporting lines.
    device_top = spec['top'] + block(2, 2) + spec['gap']
    y = spec['top'] + (block(2, 2) - block(len(head), len(sub))) // 2
    legibility_wash(frame, device_top + spec['gap'])
    draw = ImageDraw.Draw(frame)

    # No brand pill (1.12.0): the headline gets the room, so the first frames
    # read at search-result size. The icon and name already carry the brand.
    for line in head:
        draw.text((width // 2, y), line, font=head_face, fill=INK, anchor='ma')
        y += head_step
    y += int(spec['sub'] * 0.6)
    for line in sub:
        draw.text((width // 2, y), line, font=sub_face, fill=MUTED, anchor='ma')
        y += sub_step
    y = device_top

    # Frame 1 (hero): the generated scene of two hands making a card fills
    # the space below the text, and a smaller device stands on the left, so
    # the first search-result frame shows people making something together.
    capture = screen['image']
    if capture.size != spec['capture']:
        raise SystemExit(f'{device} capture must be {spec["capture"]}, got {capture.size}')
    screen_w = spec['screen_w']
    if scene is not None:
        band_top = y - spec['gap'] // 2
        band = cover(scene.convert('RGB'), (width, height - band_top))
        frame.paste(band, (0, band_top))
        screen_w = int(spec['screen_w'] * 0.62)
        y += int(height * 0.12)
    screen_h = round(screen_w * capture.height / capture.width)
    bezel = spec['bezel']
    body = (screen_w + 2 * bezel, screen_h + 2 * bezel)
    left = (width - body[0]) // 2 if scene is None else int(width * 0.06)
    shadow = Image.new('RGBA', frame.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        [left + 10, y + 40, left + body[0] - 10, y + body[1] + 40],
        radius=spec['radius'] + bezel, fill=(22, 35, 29, 120))
    frame.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(48)))
    ImageDraw.Draw(frame).rounded_rectangle(
        [left, y, left + body[0], y + body[1]], radius=spec['radius'] + bezel,
        fill=INK_DEEP)
    shown = capture.convert('RGB').resize((screen_w, screen_h), Image.LANCZOS)
    frame.paste(shown, (left + bezel, y + bezel),
                rounded_mask((screen_w, screen_h), spec['radius']))
    return frame.convert('RGB')


def screens():
    data = json.loads(METADATA.read_text())
    return data['screenshots']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('devices', nargs='+', choices=sorted(DEVICES))
    args = parser.parse_args()
    for device in args.devices:
        out_dir = SHOTS / device
        out_dir.mkdir(exist_ok=True)
        for old in out_dir.glob('[0-9][0-9].jpg'):
            old.unlink()
        for index, screen in enumerate(screens()):
            raw = SHOTS / 'raw' / device / f'{screen["raw"]}.png'
            if not raw.exists():
                raw = SHOTS / 'originals' / device / f'{screen["raw"]}.png'
            art = 'hero-hands' if index == 0 else f'backdrop-{TONES[index % len(TONES)]}'
            backdrop = Image.open(SHOTS / 'art' / f'{art}.png')
            scene = Image.open(SHOTS / 'art' / 'hero-scene.png') if index == 0 else None
            frame = compose(dict(screen, image=Image.open(raw)), device, backdrop, scene)
            path = out_dir / f'{screen["order"]:02d}.jpg'
            frame.save(path, 'JPEG', quality=92, optimize=True)
            print(f'Wrote {path.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
