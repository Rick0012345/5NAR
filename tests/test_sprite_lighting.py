import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from scripts.sprite_lighting import normalize_foreground_lighting


ROOT = Path(__file__).resolve().parent.parent
PATIENTS = ('marina', 'roberto', 'lucia', 'andre', 'helena')
FRAME_WIDTH = 560
FRAME_HEIGHT = 700


def load_frames(name):
    frames = []
    for page_number in range(1, 4):
        sheet = Image.open(ROOT / 'assets' / 'sprites-v2' / f'{name}-{page_number}.webp').convert('RGBA')
        for local_frame in range(50):
            x = local_frame % 10 * FRAME_WIDTH
            y = local_frame // 10 * FRAME_HEIGHT
            frames.append(sheet.crop((x, y, x + FRAME_WIDTH, y + FRAME_HEIGHT)))
    return frames


def opaque_rgb_mean(frame):
    pixels = np.asarray(frame, dtype=np.float32)
    opaque = pixels[:, :, 3] > 245
    return pixels[:, :, :3][opaque].mean(axis=0)


class SpriteLightingTest(unittest.TestCase):
    def test_normalization_equalizes_foreground_without_changing_alpha(self):
        colors = ((110, 88, 66), (100, 80, 60), (90, 72, 54))
        frames = []
        for color in colors:
            pixels = np.zeros((2, 2, 4), dtype=np.uint8)
            pixels[:, :, :3] = color
            pixels[:, :, 3] = ((255, 255), (255, 0))
            pixels[1, 1, :3] = (9, 8, 7)
            frames.append(Image.fromarray(pixels, 'RGBA'))

        normalized, _ = normalize_foreground_lighting(frames)

        for before, after in zip(frames, normalized):
            before_pixels = np.asarray(before)
            after_pixels = np.asarray(after)
            self.assertEqual(opaque_rgb_mean(after).tolist(), [100.0, 80.0, 60.0])
            np.testing.assert_array_equal(after_pixels[:, :, 3], before_pixels[:, :, 3])
            np.testing.assert_array_equal(after_pixels[1, 1], before_pixels[1, 1])

    def test_patient_loops_have_no_exposure_jump_at_boundary(self):
        for name in PATIENTS:
            frames = load_frames(name)
            first = opaque_rgb_mean(frames[0])
            last = opaque_rgb_mean(frames[-1])
            relative_jump = np.max(np.abs(first - last) / np.maximum(last, 1))
            with self.subTest(patient=name):
                self.assertLessEqual(relative_jump, 0.005)


if __name__ == '__main__':
    unittest.main()
