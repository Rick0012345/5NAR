import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs, parseEnv} from 'node:util';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ids = ['marina', 'roberto', 'lucia', 'andre', 'helena'];
const model = 'wan/v2.7/image-to-video';
const api = 'https://api.higgsfield.ai';
const duration = 6;
const resolution = '720p';
const prompt = 'One continuous, very restrained idle animation of the exact seated patient in the reference. Locked camera and framing; faithful hand-drawn pixel-art colors, face, eyes, hair, clothing, outline and background throughout. The patient holds their head and hands still, looking toward the viewer with lips closed, while their upper chest and shoulders rise and settle slightly with a slow, ordinary breath. Keep the face stationary and expression unchanged. No camera move, no scene change, no speaking, no gestures, no head bobbing, no changes to outfit or anatomy. Leave the flat saturated chroma background completely uniform. Settle back into the reference pose by the end, for a seamless loop. No audio.';

const {values: args} = parseArgs({options: {id: {type: 'string'}, 'env-file': {type: 'string'}, 'retry-rejected': {type: 'boolean'}}});
if (!ids.includes(args.id)) throw new Error('Use --id com um dos cinco pacientes.');
const project = fileURLToPath(new URL('../', import.meta.url));
const dir = path.join(project, 'output', 'sprites-v1', args.id);
const receiptFile = path.join(dir, 'receipt.json');
const referenceFile = path.join(dir, 'input.png');
const videoFile = path.join(dir, 'clip.mp4');

async function readOptional(file, encoding) {
  try {
    return await readFile(file, encoding);
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

async function main() {
  const saved = await readOptional(receiptFile, 'utf8');
  let receipt = saved ? JSON.parse(saved) : null;
  if (receipt?.status === 'downloaded' && await readOptional(videoFile)) {
    console.log(`${args.id} · vídeo já salvo`);
    return;
  }
  if (receipt && !receipt.requestId && !args['retry-rejected']) {
    throw new Error('Envio sem resposta registrada. Confira o pedido no Higgsfield antes de repetir.');
  }

  const env = args['env-file'] ? parseEnv(await readFile(args['env-file'], 'utf8')) : {};
  const credential = process.env.HF_API_KEY || process.env.HF_CREDENTIALS || env.HF_API_KEY;
  if (!credential || /\s/.test(credential)) throw new Error('Credencial Higgsfield ausente ou inválida.');

  async function request(endpoint, options = {}) {
    const response = await fetch(`${api}${endpoint}`, {...options, redirect: 'error', signal: AbortSignal.timeout(45_000),
      headers: {authorization: `Key ${credential}`, 'content-type': 'application/json', ...options.headers}});
    if (!response.ok) {
      const error = new Error(`Higgsfield HTTP ${response.status}.`);
      error.status = response.status;
      const detail = await response.json().catch(() => ({}));
      const reason = detail.error?.code || detail.code || detail.error?.message || detail.message || detail.detail;
      if (typeof reason === 'string' && /^[\p{L}\p{N} ,._:()'!?-]{1,180}$/u.test(reason)) error.message += ` ${reason}`;
      throw error;
    }
    return response.json();
  }

  async function saveReceipt() {
    const partial = `${receiptFile}.${process.pid}.tmp`;
    await writeFile(partial, `${JSON.stringify(receipt, null, 2)}\n`);
    await rename(partial, receiptFile);
  }

  if (!receipt?.requestId) {
    const image = await readFile(referenceFile);
    const imageSha256 = createHash('sha256').update(image).digest('hex');
    const idempotencyKey = `5nar-idle-v1-${args.id}-${imageSha256.slice(0, 12)}`;
    const upload = await request('/files/generate-upload-url', {method: 'POST', body: JSON.stringify({content_type: 'image/png'})});
    if (new URL(upload.upload_url).protocol !== 'https:' || new URL(upload.public_url).protocol !== 'https:') {
      throw new Error('Endereço de upload inválido.');
    }
    const sent = await fetch(upload.upload_url, {method: 'PUT', headers: upload.upload_headers, body: image,
      redirect: 'error', signal: AbortSignal.timeout(120_000)});
    if (!sent.ok) throw new Error(`Upload HTTP ${sent.status}.`);

    receipt = {id: args.id, model, imageSha256, duration, resolution, prompt, status: 'submitting'};
    await mkdir(dir, {recursive: true});
    if (saved) await saveReceipt();
    else await writeFile(receiptFile, `${JSON.stringify(receipt, null, 2)}\n`, {flag: 'wx'});
    let submitted;
    try {
      submitted = await request(`/${model}`, {method: 'POST', headers: {'Idempotency-Key': idempotencyKey}, body: JSON.stringify({
        prompt, duration, resolution, prompt_extend: false, image_url: upload.public_url, end_image_url: upload.public_url,
        negative_prompt: 'photorealism, new person, face movement, lip movement, smiling, camera movement, framing change, background variation, outline flicker, blurry pixel texture, talking, bobbing, new objects, text, jump cut',
        seed: 511300 + ids.indexOf(args.id),
      })});
    } catch (error) {
      if (error.status >= 400 && error.status < 500) {
        receipt.status = 'rejected';
        receipt.httpStatus = error.status;
        await saveReceipt();
      }
      throw error;
    }
    if (typeof submitted.request_id !== 'string' || !/^[a-zA-Z0-9-]+$/.test(submitted.request_id)) throw new Error('Higgsfield respondeu sem ID.');
    receipt.requestId = submitted.request_id;
    receipt.status = submitted.status;
    await saveReceipt();
  }

  const deadline = Date.now() + 15 * 60_000;
  let previous;
  while (Date.now() < deadline) {
    const job = await request(`/requests/${encodeURIComponent(receipt.requestId)}/status`);
    if (previous !== job.status) {
      console.log(`${args.id} · ${job.status}`);
      previous = job.status;
      receipt.status = job.status;
      await saveReceipt();
    }
    if (job.status === 'completed') {
      if (new URL(job.video?.url).protocol !== 'https:') throw new Error('Resultado sem vídeo HTTPS.');
      const download = await fetch(job.video.url, {signal: AbortSignal.timeout(120_000)});
      if (!download.ok) throw new Error(`Download HTTP ${download.status}.`);
      const bytes = Buffer.from(await download.arrayBuffer());
      if (bytes.length < 1024) throw new Error('Vídeo vazio.');
      await writeFile(`${videoFile}.partial`, bytes);
      await rename(`${videoFile}.partial`, videoFile);
      receipt.status = 'downloaded';
      receipt.videoSha256 = createHash('sha256').update(bytes).digest('hex');
      await saveReceipt();
      console.log(`${args.id} · vídeo salvo`);
      return;
    }
    if (['failed', 'nsfw', 'canceled', 'cancelled'].includes(job.status)) throw new Error(`Geração ${job.status}.`);
    await delay(7000);
  }
  throw new Error('A consulta expirou. Execute novamente para acompanhar o mesmo pedido.');
}

try {
  await main();
} catch (error) {
  console.error(error.code ? `Falha local (${error.code}).` : error.message);
  process.exitCode = 1;
}
