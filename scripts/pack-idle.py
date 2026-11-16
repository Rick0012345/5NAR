import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
import cv2
from PIL import Image, ImageDraw

from sprite_lighting import normalize_foreground_lighting


ROOT = Path(__file__).resolve().parent.parent
FPS = 25
LOOP_SECONDS = 6
COLUMNS = 10
ROWS = 5
PAGE_FRAMES = COLUMNS * ROWS
FRAME_WIDTH, FRAME_HEIGHT = 560, 700
REFERENCE_SIZE = (576, 720)
REFERENCE_CROP = (24, 30, 552, 690)
FACE_POS = {'marina': (0.498, 0.21), 'roberto': (0.496, 0.187), 'lucia': (0.488, 0.224),
            'andre': (0.490, 0.192), 'helena': (0.490, 0.193)}


def run(command):
    return subprocess.run(command, check=True, capture_output=True).stdout


def prepare(name):
    original = ROOT / 'assets' / 'pixel-v2' / f'{name}.png'
    folder = ROOT / 'output' / 'sprites-v1' / name
    folder.mkdir(exist_ok=True, parents=True)
    actor = Image.open(original).convert('RGBA').resize((528, 660), Image.Resampling.LANCZOS)
    background = Image.new('RGBA', REFERENCE_SIZE, '#00ff30')
    background.alpha_composite(actor, (24, 30))
    background.convert('RGB').save(folder / 'input.png')


def key(frame):
    rgb = np.array(frame.convert('RGB'), dtype=np.float32)
    red, green, blue = rgb.transpose((2, 0, 1))
    other = np.maximum(red, blue)
    excess = green - other
    key_core = (green > 105) & (excess > 80)
    near_key = cv2.dilate(key_core.astype(np.uint8), np.ones((11, 11), np.uint8)).astype(bool)
    alpha = np.ones(green.shape, dtype=np.float32)
    alpha[near_key] = np.clip((90 - excess[near_key]) / 72, 0, 1)
    alpha[key_core] = 0
    spill = near_key & (excess > 3)
    rgb[:, :, 1] = np.where(spill, np.minimum(green, other + 2), green)
    rgba = np.dstack((rgb, alpha * 255)).astype(np.uint8)
    return Image.fromarray(rgba).crop(REFERENCE_CROP).resize((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.BOX)


def composite(frame):
    backdrop = Image.new('RGBA', frame.size, '#d5d9df')
    backdrop.alpha_composite(frame)
    return np.asarray(backdrop.convert('RGB'), dtype=np.float32)


def face_offsets(name, original, frames):
    # Track the nose bridge and cheeks, between the eye and mouth plates.
    x, y = FACE_POS[name]
    x, y = round(x * FRAME_WIDTH), round(y * FRAME_HEIGHT)
    left, right, top, bottom, pad = x - 30, x + 30, y - 14, y + 14, 10
    reference = np.asarray(original.convert('L'))[top:bottom, left:right]
    offsets = []
    scores = []
    for frame in frames:
        search = np.asarray(frame.convert('L'))[top-pad:bottom+pad, left-pad:right+pad]
        result = cv2.matchTemplate(search, reference, cv2.TM_CCOEFF_NORMED)
        _, score, _, (dx, dy) = cv2.minMaxLoc(result)
        offsets.append([dx - pad, dy - pad])
        scores.append(score)
    return offsets, round(min(scores), 3)


def pack(name, ffmpeg, ffprobe, publish):
    source_dir = ROOT / 'output' / 'sprites-v1' / name
    review_dir = ROOT / 'output' / 'sprites-v2' / name
    review_dir.mkdir(exist_ok=True, parents=True)
    video = source_dir / 'clip.mp4'
    report = json.loads(run([ffprobe, '-v', 'error', '-select_streams', 'v:0', '-show_streams', '-of', 'json', str(video)]))
    stream = report['streams'][0]
    source_w, source_h = stream['width'], stream['height']
    if abs(source_w / source_h - 0.8) <= 0.025:
        geometry = 'scale=576:720:flags=area'
    elif abs(source_w / source_h - 9/16) <= 0.01:
        geometry = 'scale=576:1024:flags=area,crop=576:720:0:152'
    else:
        raise ValueError(f'proporção inesperada do vídeo: {source_w}x{source_h}')

    raw = run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-i', str(video), '-an', '-vf',
               f'fps={FPS},{geometry}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-threads', '1', '-'])
    samples = np.frombuffer(raw, dtype=np.uint8).reshape((-1, REFERENCE_SIZE[1], REFERENCE_SIZE[0], 3))
    frames = [key(Image.fromarray(sample)) for sample in samples]
    if len(frames) != FPS * LOOP_SECONDS:
        raise ValueError(f'esperados {FPS * LOOP_SECONDS} quadros a {FPS} FPS; recebidos {len(frames)}')
    frames, lighting = normalize_foreground_lighting(frames)

    original = Image.open(ROOT / 'assets' / 'pixel-v2' / f'{name}.png').convert('RGBA')
    original = original.resize((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.BOX)
    selected = [frames[i] for i in (0, len(frames)//4, len(frames)//2, len(frames)*3//4, len(frames)-1)]
    review = Image.new('RGB', (6 * 140, 198), '#d5d9df')
    draw = ImageDraw.Draw(review)
    for i, frame in enumerate([original, *selected]):
        review.paste(Image.fromarray(composite(frame).astype(np.uint8)).resize((140, 175)), (i * 140, 0))
        draw.text((i*140 + 5, 178), ('Original', 'Início', '25%', '50%', '75%', 'Fim')[i], fill='black')
    review.save(review_dir / 'review.png')
    averages = np.stack([composite(frame.resize((140, 175))) for frame in frames])
    gaps = np.abs(np.diff(averages, axis=0)).mean(axis=(1, 2, 3))
    loop_gap = np.abs(averages[0] - averages[-1]).mean()
    original_gap = np.abs(averages - composite(original.resize((140, 175)))).mean(axis=(1, 2, 3))
    offsets, minimum_score = face_offsets(name, original, frames)
    if minimum_score < 0.65:
        raise ValueError(f'correlação insuficiente no alinhamento do rosto: {minimum_score}')
    pages = []
    total_bytes = 0
    for start in range(0, len(frames), PAGE_FRAMES):
        page_frames = frames[start:start + PAGE_FRAMES]
        filename = f'{name}-{len(pages) + 1}.webp'
        pages.append({'src': f'assets/sprites-v2/{filename}', 'firstFrame': start,
                      'frameCount': len(page_frames), 'columns': COLUMNS})
        if publish:
            target = ROOT / 'assets' / 'sprites-v2'
            target.mkdir(exist_ok=True, parents=True)
            sheet = Image.new('RGBA', (COLUMNS * FRAME_WIDTH, ROWS * FRAME_HEIGHT))
            for i, frame in enumerate(page_frames):
                sheet.paste(frame, (i % COLUMNS * FRAME_WIDTH, i // COLUMNS * FRAME_HEIGHT))
            sheet_path = target / filename
            pending_sheet = sheet_path.with_suffix('.webp.tmp')
            sheet.save(pending_sheet, format='WEBP', quality=95, method=4)
            pending_sheet.replace(sheet_path)
            total_bytes += sheet_path.stat().st_size
    info = {
        'pages': pages,
        'frameWidth': FRAME_WIDTH, 'frameHeight': FRAME_HEIGHT, 'frameCount': len(frames), 'fps': FPS,
        'faceOffsets': offsets,
        'sourceSize': [source_w, source_h], 'sourceFps': stream['avg_frame_rate'],
        'faceTrackingMinScore': minimum_score,
        'frameDifferenceMean': round(float(gaps.mean()), 2),
        'loopDifference': round(float(loop_gap), 2),
        'masterDifferenceMean': round(float(original_gap.mean()), 2), 'bytes': total_bytes,
        'lighting': lighting,
    }
    (review_dir / 'qa.json').write_text(json.dumps(info, indent=2) + '\n', encoding='utf-8')
    if publish:
        manifest_path = target / 'manifest.json'
        manifest = json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.exists() else {'patients': {}}
        fields = ('pages', 'frameWidth', 'frameHeight', 'frameCount', 'fps', 'faceOffsets')
        manifest['patients'][name] = {field: info[field] for field in fields}
        pending = manifest_path.with_suffix('.tmp')
        pending.write_text(json.dumps(manifest, separators=(',', ':')) + '\n', encoding='utf-8')
        pending.replace(manifest_path)
    print(json.dumps({key: value for key, value in info.items() if key != 'faceOffsets'}))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('name', choices=['marina', 'roberto', 'lucia', 'andre', 'helena'])
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--publish', action='store_true')
    parser.add_argument('--ffmpeg', default='ffmpeg')
    parser.add_argument('--ffprobe', default='ffprobe')
    args = parser.parse_args()
    if args.prepare:
        prepare(args.name)
    else:
        pack(args.name, args.ffmpeg, args.ffprobe, args.publish)


if __name__ == '__main__':
    main()
