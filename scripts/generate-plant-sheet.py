import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'output/sprites-v2/plant-right'
ASSETS = ROOT / 'assets/sprites-v2'
REFERENCE = (1024, 286, 1408, 502)
DEST = (1095, 312, 1335, 492)
FPS, SECONDS, COLUMNS = 25, 6, 10


def read_video(path):
    capture = cv2.VideoCapture(str(path))
    fps = capture.get(cv2.CAP_PROP_FPS)
    frames = []
    while True:
        success, frame = capture.read()
        if not success:
            break
        frame = cv2.resize(frame, (384, 216), interpolation=cv2.INTER_AREA)
        frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    capture.release()
    if not fps or abs(len(frames) / fps - SECONDS) > 0.05:
        raise ValueError('O vídeo deve ter 6 segundos de quadros decodificáveis.')
    return fps, np.array(frames, dtype=np.float32)


def foliage_mask():
    mask = Image.new('L', (384, 216))
    outline = [(84, 105), (117, 58), (134, 42), (169, 43), (188, 32),
               (219, 39), (246, 46), (265, 59), (274, 85), (294, 99),
               (303, 137), (285, 141), (280, 164), (253, 168), (226, 152),
               (224, 143), (160, 141), (146, 164), (121, 173), (102, 162),
               (103, 127), (87, 128)]
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    return cv2.GaussianBlur(np.asarray(mask, dtype=np.float32) / 255, (9, 9), 1.4)


def align_frames(frames, original, foliage):
    # The static scenery supplies one shared translation for the entire video.
    background = np.where(foliage == 0, 255, 0).astype(np.uint8)
    transform = np.eye(2, 3, dtype=np.float32)
    grayscale = lambda rgb: cv2.cvtColor(rgb / 255, cv2.COLOR_RGB2GRAY)
    criteria = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-6)
    score, transform = cv2.findTransformECC(
        grayscale(original), grayscale(frames[0]), transform,
        cv2.MOTION_TRANSLATION, criteria, background,
    )
    if score < 0.9 or np.max(np.abs(transform[:, 2])) > 6:
        raise ValueError('O cenário do vídeo diverge da imagem original.')
    aligned = np.array([
        cv2.warpAffine(frame, transform, (384, 216), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                       borderMode=cv2.BORDER_REPLICATE) for frame in frames
    ])
    return aligned, score, transform[:, 2].tolist()


def make_loop(frames, source_fps, original, mask):
    count = FPS * SECONDS
    # Keep compression noise and small static color shifts out of the patch.
    motion = frames.std(axis=0).mean(axis=2)
    motion = cv2.dilate(motion, np.ones((7, 7), dtype=np.uint8))
    motion = cv2.GaussianBlur(np.clip((motion - 1.5) / 4, 0, 1), (9, 9), 1.6)
    mask = mask * motion
    mask[173:] = 0
    mask[144:, 159:228] = 0  # Keep the flowerpot stationary, including its rim.
    crop_left, crop_top = DEST[0] - REFERENCE[0], DEST[1] - REFERENCE[1]
    crop_right, crop_bottom = DEST[2] - REFERENCE[0], DEST[3] - REFERENCE[1]
    patches = []
    for index in range(count):
        sample = min(round(index * source_fps / FPS), len(frames) - 1)
        frame = frames[sample]
        rgb = np.rint(original + (frame - original) * mask[..., None]).astype(np.uint8)
        patches.append(rgb[crop_top:crop_bottom, crop_left:crop_right])
    return np.array(patches)


def export(patches, source_fps, score, shift):
    count, height, width, _ = patches.shape
    rows = (count + COLUMNS - 1) // COLUMNS
    sheet = Image.new('RGB', (width * COLUMNS, height * rows))
    for index, frame in enumerate(patches):
        sheet.paste(Image.fromarray(frame), (index % COLUMNS * width, index // COLUMNS * height))

    baseline = patches[0].astype(np.float32)
    motion = np.abs(patches.astype(np.float32) - baseline).mean(axis=(1, 2, 3))
    steps = np.abs(np.diff(patches.astype(np.float32), axis=0, append=patches[:1])).mean(axis=(1, 2, 3))
    if steps[-1] > steps[:-1].max() or motion.max() < 1:
        raise ValueError('O ciclo precisa fechar sem salto e conter movimento verificável.')
    if np.unique(patches.reshape(count, -1), axis=0).shape[0] < count * 0.90:
        raise ValueError('O clipe tem quadros estáticos em excesso.')

    ASSETS.mkdir(parents=True, exist_ok=True)
    sheet.save(ASSETS / 'plant.webp', lossless=True, method=6)
    manifest = {
        'src': 'assets/sprites-v2/plant.webp', 'columns': COLUMNS, 'frameWidth': width,
        'frameHeight': height, 'frameCount': count, 'fps': FPS,
        'dest': {'x': DEST[0], 'y': DEST[1], 'width': width, 'height': height},
    }
    (ASSETS / 'plant.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    contact = Image.new('RGB', (width * 4, height * 2))
    for index, frame_index in enumerate((0, 25, 40, 55, 70, 95, 120, 149)):
        contact.paste(Image.fromarray(patches[frame_index]), (index % 4 * width, index // 4 * height))
    contact.save(WORK / 'contact-sheet.png')
    report = {'sourceFps': source_fps, 'sourceFrames': round(source_fps * SECONDS), 'outputFrames': count,
              'registrationScore': score, 'translationPx': shift, 'loopSeamDelta': float(steps[-1]),
              'maxStepDelta': float(steps.max()), 'peakMotionDelta': float(motion.max())}
    (WORK / 'qa.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report))


def main():
    parser = argparse.ArgumentParser(description='Prepara a referência e empacota o vídeo da planta.')
    parser.add_argument('--prepare', action='store_true')
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    reference = Image.open(ROOT / 'assets/pixel-v2/room.png').convert('RGB').crop(REFERENCE)
    if args.prepare:
        reference.resize((1280, 720), Image.Resampling.NEAREST).save(WORK / 'reference.png')
        return
    source_fps, frames = read_video(WORK / 'clip.mp4')
    original = np.asarray(reference, dtype=np.float32)
    mask = foliage_mask()
    aligned, score, shift = align_frames(frames, original, mask)
    patches = make_loop(aligned, source_fps, original, mask)
    export(patches, source_fps, score, shift)


if __name__ == '__main__':
    main()
