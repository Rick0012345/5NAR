import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {parseArgs, parseEnv} from 'node:util';
import {cases, questions} from '../cases.js';
import {model, synthesize} from './gemini-speech.mjs';

const manifestFile = new URL('../assets/audio/manifest.json', import.meta.url);
const fps = 30;
const language = 'Brazilian Portuguese, talking to a nurse during triage. Read the written transcript verbatim with precise diction. Pronounce every complete written word, including unstressed vowels and short function words. Preserve full forms like estou, está and para. No contractions, added interjections, fillers, repetitions or improvised words. Calm natural pacing, short pauses, dry close-mic audio, no background.';
const cast = {
  marina: ['Aoede', 'Woman, 28. Warm, matter-of-fact, with mild discomfort.'],
  roberto: ['Algenib', 'Man, 59. Distressed by strong chest pressure, with shorter breath groups and restrained urgency. Keep every word intelligible.'],
  lucia: ['Kore', 'Woman, 42. Mildly tired and concerned, speaking clearly and directly.'],
  andre: ['Puck', 'Man, 23. Calm, relaxed, with a youthful conversational delivery.'],
  helena: ['Despina', 'Woman, 67. Concerned and taking some effort to get the words out. Use brief pauses at the ellipses, with every word intelligible and no exaggerated effect.'],
};
const diction = {
  'marina.opening': 'Diga es-TÁ e PA-ra por inteiro, com todas as sílabas bem audíveis.',
  'marina.onset': 'Diga es-TÁ com o início es bem audível.',
  'marina.associated': 'Comece a frase com es-TÁ. Articule bem a primeira sílaba es.',
  'roberto.associated': 'Comece dizendo es-TOU por inteiro. No final, diga PA-ra o BRA-ço com as três sílabas de para o bem audíveis.',
  'roberto.pain': 'Depois da primeira frase, diga es-TÁ com a sílaba inicial es bem audível.',
  'andre.opening': 'Leia es-TÁ as duas vezes, pronunciando a primeira sílaba es em ambas.',
  'helena.onset': 'Diga es-TA-va por inteiro, com a primeira sílaba es bem audível.',
  'helena.associated': 'Diga es-TÁ por inteiro, com a primeira sílaba es bem audível.',
};
const ids = ['opening', ...questions.map(([key]) => key)];
const lines = cases.flatMap((patient) => {
  const character = patient.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const [voice, direction] = cast[character];
  return ids.map((key) => {
    const id = `${character}.${key}`;
    return {
      id,
      src: `assets/audio/${character}/${key}.wav`,
      text: patient[key],
      voice,
      style: diction[id]
        ? `Leitura literal do roteiro em português brasileiro, com dicção precisa e cadência de conversa. Articule todas as sílabas, inclusive as átonas. Preserve as formas completas, sem reduzir as palavras. ${diction[id]} ${direction} Sem som ambiente.`
        : `${language} ${direction}`,
    };
  });
});

async function readOptional(file, encoding) {
  try {
    return await readFile(file, encoding);
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

async function save(file, data) {
  const pending = new URL(`${file.pathname}.${process.pid}.tmp`, file);
  await writeFile(pending, data);
  await rename(pending, file);
}

function inspectWav(wav) {
  if (wav.length < 44 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('WAV inválido.');
  }

  let format;
  let samples;
  for (let offset = 12; offset + 8 <= wav.length;) {
    const id = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + size > wav.length) throw new Error('WAV truncado.');
    if (id === 'fmt ') format = wav.subarray(start, start + size);
    if (id === 'data') samples = wav.subarray(start, start + size);
    offset = start + size + size % 2;
  }
  if (!format || format.length < 16 || !samples?.length || samples.length % 2 ||
      format.readUInt16LE(0) !== 1 || format.readUInt16LE(2) !== 1 || format.readUInt16LE(14) !== 16) {
    throw new Error('WAV precisa de PCM mono de 16 bits com amostras.');
  }

  const rate = format.readUInt32LE(4);
  if (!rate || rate % fps) throw new Error('Taxa de amostragem incompatível com as janelas da animação.');
  const windowSize = rate / fps;
  const count = samples.length / 2;
  const duration = count / rate;
  const rms = [];
  let peak = 0;
  for (let start = 0; start < count; start += windowSize) {
    let sum = 0;
    const end = Math.min(start + windowSize, count);
    for (let index = start; index < end; index++) {
      const amplitude = Math.abs(samples.readInt16LE(index * 2));
      peak = Math.max(peak, amplitude);
      sum += amplitude ** 2;
    }
    rms.push(Math.sqrt(sum / (end - start)));
  }
  if (duration < 0.3 || peak < 500 || peak >= 32767) {
    throw new Error('WAV curto demais, sem fala detectável ou com amostras saturadas.');
  }

  const reference = Math.max(...rms) * 0.75;
  const levels = rms.map((value) => Math.round(Math.min(1, value / reference) * 1000) / 1000);
  return {duration, fps, levels};
}

async function main() {
  const {values: args} = parseArgs({options: {
    'env-file': {type: 'string'},
    only: {type: 'string'},
    verify: {type: 'boolean'},
    replace: {type: 'boolean'},
  }});
  if (args.replace && (!args.only || args.verify)) throw new Error('--replace requer uma única fala em --only.');
  const selected = args.only ? lines.filter(({id}) => id === args.only) : lines;
  if (selected.length === 0) throw new Error('Fala desconhecida. Exemplo para --only: marina.opening.');

  const existing = await readOptional(manifestFile, 'utf8');
  const manifest = existing ? JSON.parse(existing) : {version: 1, provider: 'Gemini', model, clips: {}};
  if (manifest.version !== 1 || manifest.provider !== 'Gemini' || manifest.model !== model || !manifest.clips) {
    throw new Error('Manifesto incompatível.');
  }
  if (args.verify && !args.only && Object.keys(manifest.clips).length !== lines.length) {
    throw new Error(`O manifesto deve conter ${lines.length} falas.`);
  }

  let apiKey;
  let duration = 0;
  for (const line of selected) {
    const {id, src, text, voice, style} = line;
    const audioFile = new URL(`../${src}`, import.meta.url);
    const previous = manifest.clips[id];
    const cached = previous?.src === src && previous.text === text && previous.voice === voice
      ? await readOptional(audioFile)
      : undefined;
    if (cached && !args.replace) {
      const measured = inspectWav(cached);
      if (previous.duration !== measured.duration || previous.fps !== fps ||
          JSON.stringify(previous.levels) !== JSON.stringify(measured.levels)) {
        throw new Error(`${id}: o manifesto diverge do áudio salvo.`);
      }
      duration += measured.duration;
      console.log(`${id} · ${voice} · ${measured.duration.toFixed(2)} s · verificado`);
      continue;
    }
    if (args.verify) throw new Error(`${id}: arquivo ou dados da fala ausentes ou divergentes.`);

    if (!apiKey) {
      const local = args['env-file'] ? parseEnv(await readFile(args['env-file'], 'utf8')) : {};
      apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || local.GEMINI_API_KEY || local.GOOGLE_API_KEY;
      if (!apiKey) throw new Error('Configure GEMINI_API_KEY ou indique o arquivo em --env-file.');
    }

    try {
      const {wav, usage} = await synthesize({apiKey, voice, speechText: text, style});
      const measured = inspectWav(wav);
      duration += measured.duration;
      await mkdir(new URL('.', audioFile), {recursive: true});
      await save(audioFile, wav);
      manifest.clips[id] = {src, text, ...measured, voice};
      await save(manifestFile, `${JSON.stringify(manifest)}\n`);
      console.log(`${id} · ${voice} · ${measured.duration.toFixed(2)} s · gerado · ${JSON.stringify(usage)}`);
    } catch (error) {
      throw new Error(`${id}: ${error.message}`);
    }
  }
  console.log(`${selected.length} falas · ${duration.toFixed(2)} s.`);
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
