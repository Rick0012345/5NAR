import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';

const folder = new URL('../output/sprites-v2/plant-right/', import.meta.url);
const envFile = process.argv[2];
const env = envFile ? parseEnv(await readFile(envFile, 'utf8')) : {};
const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
if (!key) throw new Error('A chave do Gemini está indisponível.');

const model = 'gemini-omni-1.2-flash';
const image = {
  type: 'image', mime_type: 'image/png',
  data: (await readFile(new URL('reference.png', folder))).toString('base64'),
};
const prompt = `Use image 1 as the exact first frame and image 2 as the exact final frame. One continuous 6-second locked camera shot of the exact hand-drawn pixel art scene in the reference. Only the small green houseplant's upper leaf tips barely sway, like indoor air circulation. Each tip travels a few image pixels, slowly, once, and comes back to its original pose. Keep the plant's exact shape, stem positions, leaf count, markings and colors. The flowerpot, trolley, window frame, blinds, sunlit diagonal lines, wall and tiles stay perfectly stationary. The lighting, framing, texture and pixel art style stay identical. No zoom, reframing, parallax, morphing, repainting, extra leaves, moving shadows, glowing, cuts or fades. The first and last poses match and are nearly still, making a seamless loop.`;

const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
  method: 'POST', redirect: 'error', signal: AbortSignal.timeout(360_000),
  headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' },
  body: JSON.stringify({
    model, input: [image, image, { type: 'text', text: prompt }], store: false,
    response_format: { type: 'video', aspect_ratio: '16:9', duration: '6s', resolution: '720p' },
  }),
});
const data = await response.json();
if (!response.ok) throw new Error(`Gemini HTTP ${response.status} (${data.error?.status ?? 'falha'}).`);

const video = data.steps?.filter(step => step.type === 'model_output')
  .flatMap(step => step.content ?? []).findLast(item => item.type === 'video' && item.data);
if (!video) throw new Error(`Gemini não retornou o vídeo (${data.status}).`);
const bytes = Buffer.from(video.data, 'base64');
await writeFile(new URL('clip.mp4', folder), bytes, { flag: 'wx' });
const receipt = { model, status: data.status, usage: data.usage, prompt, sha256: createHash('sha256').update(bytes).digest('hex') };
await writeFile(new URL('receipt.json', folder), JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ model, status: data.status, bytes: bytes.length }));
