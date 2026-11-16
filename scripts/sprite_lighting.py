import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


OPAQUE_THRESHOLD = 245


def foreground_rgb_mean(frame):
    pixels = np.asarray(frame.convert('RGBA'), dtype=np.float32)
    opaque = pixels[:, :, 3] > OPAQUE_THRESHOLD
    if not np.any(opaque):
        raise ValueError('quadro sem pixels opacos')
    return pixels[:, :, :3][opaque].mean(axis=0)


def normalize_foreground_lighting(frames, minimum_gain=0.85, maximum_gain=1.15):
    if not frames:
        raise ValueError('sequência de quadros vazia')
    means = np.stack([foreground_rgb_mean(frame) for frame in frames])
    target = np.median(means, axis=0)
    gains = target / np.maximum(means, 1)
    if gains.min() < minimum_gain or gains.max() > maximum_gain:
        raise ValueError(
            f'correção de iluminação fora do limite: {gains.min():.3f}–{gains.max():.3f}'
        )

    normalized = []
    for frame, gain in zip(frames, gains):
        pixels = np.array(frame.convert('RGBA'), dtype=np.uint8)
        visible = pixels[:, :, 3] > 0
        corrected = np.rint(pixels[:, :, :3].astype(np.float32) * gain).clip(0, 255).astype(np.uint8)
        pixels[:, :, :3][visible] = corrected[visible]
        normalized.append(Image.fromarray(pixels, 'RGBA'))

    stats = {
        'targetRgb': [round(float(value), 3) for value in target],
        'minimumGain': round(float(gains.min()), 4),
        'maximumGain': round(float(gains.max()), 4),
    }
    return normalized, stats


def load_pages(folder, name, frame_width=560, frame_height=700, columns=10, page_frames=50):
    frames = []
    paths = [folder / f'{name}-{page}.webp' for page in range(1, 4)]
    for path in paths:
        sheet = Image.open(path).convert('RGBA')
        expected_size = (columns * frame_width, page_frames // columns * frame_height)
        if sheet.size != expected_size:
            raise ValueError(f'dimensão inesperada em {path.name}: {sheet.size}')
        for index in range(page_frames):
            x = index % columns * frame_width
            y = index // columns * frame_height
            frames.append(sheet.crop((x, y, x + frame_width, y + frame_height)))
    return paths, frames


def save_pages(paths, frames, frame_width=560, frame_height=700, columns=10, page_frames=50):
    for page, path in enumerate(paths):
        sheet = Image.new('RGBA', (columns * frame_width, page_frames // columns * frame_height))
        for local in range(page_frames):
            frame = frames[page * page_frames + local]
            sheet.paste(frame, (local % columns * frame_width, local // columns * frame_height))
        pending = path.with_suffix('.webp.tmp')
        sheet.save(pending, format='WEBP', quality=95, method=4)
        pending.replace(path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('name', choices=('marina', 'roberto', 'lucia', 'andre', 'helena'))
    parser.add_argument('--folder', type=Path, default=Path(__file__).resolve().parent.parent / 'assets' / 'sprites-v2')
    args = parser.parse_args()
    paths, frames = load_pages(args.folder, args.name)
    normalized, stats = normalize_foreground_lighting(frames)
    save_pages(paths, normalized)
    print(json.dumps({'patient': args.name, **stats}))


if __name__ == '__main__':
    main()
