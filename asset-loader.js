import { questions } from './cases.js';

const patients = ['marina', 'roberto', 'lucia', 'andre', 'helena'];
const lines = ['opening', ...questions.map(([id]) => id)];
const clipKeys = patients.flatMap(patient => lines.map(line => `${patient}.${line}`));
const clipPaths = patients.flatMap(patient => lines.map(line => `assets/audio/${patient}/${line}.wav`));
const spritePaths = patients.flatMap(patient => [1, 2, 3].map(page => `assets/sprites-v2/${patient}-${page}.webp`));
const plant = 'assets/sprites-v2/plant.webp';
const reusableImages = new Set([plant, ...spritePaths]);
// Keep compressed files for the session. The scene still decodes pages on demand.
const preloadedImages = new Map();

export function getPreloadedBlob(path) {
  return preloadedImages.get(path);
}

function samePaths(actual, expected) {
  return actual.length === expected.length && new Set(actual).size === expected.length && expected.every(path => actual.includes(path));
}

const manifests = {
  'assets/audio/manifest.json': ({ clips }) => samePaths(Object.keys(clips), clipKeys) && clipKeys.every((key, index) => clips[key].src === clipPaths[index]),
  'assets/sprites-v2/manifest.json': ({ patients: actors }) => samePaths(Object.keys(actors), patients) &&
    patients.every((patient, index) => samePaths(actors[patient].pages.map(page => page.src), spritePaths.slice(index * 3, index * 3 + 3))),
  'assets/sprites-v2/plant.json': ({ src }) => src === plant,
};

const assets = [
  ...Object.keys(manifests), 'assets/pixel-v2/room.png',
  ...patients.flatMap(patient => [`assets/pixel-v2/${patient}.png`, `assets/faces-v1/${patient}.png`]),
  ...['clean', 'hour', 'minute', 'second'].map(part => `assets/sprites-v2/clock-${part}.png`),
  ...reusableImages, ...clipPaths,
];

async function consume(response) {
  if (!response.body) throw new Error('Resposta sem conteúdo.');
  const reader = response.body.getReader();
  let received = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.byteLength) received = true;
    }
  } finally {
    reader.releaseLock();
  }
  if (!received) throw new Error('Arquivo vazio.');
}

export function createAssetLoader({
  fetchAsset = (path, options) => fetch(path, options),
  timeoutMs = 90_000,
} = {}) {
  const fulfilled = new Set();
  const failed = new Set();
  let running;

  async function loadPending(onProgress) {
    const pending = assets.filter(path => !fulfilled.has(path));
    const errors = [];
    let cursor = 0;
    const report = () => onProgress({ completed: fulfilled.size, total: assets.length });
    report();

    async function download() {
      while (cursor < pending.length) {
        const path = pending[cursor++];
        try {
          const signal = AbortSignal.timeout(timeoutMs);
          const response = await fetchAsset(path, { signal, cache: failed.has(path) ? 'reload' : 'default' });
          if (!response.ok) {
            await response.body?.cancel();
            throw new Error(`HTTP ${response.status}`);
          }
          const validate = manifests[path];
          if (validate) {
            if (!validate(await response.json())) throw new Error('Manifesto incompatível com os arquivos do jogo.');
          } else if (reusableImages.has(path)) {
            const image = await response.blob();
            if (!image.size) throw new Error('Arquivo vazio.');
            preloadedImages.set(path, image);
          } else {
            await consume(response);
          }
        } catch (cause) {
          failed.add(path);
          errors.push(new Error(path, { cause }));
          continue;
        }
        failed.delete(path);
        fulfilled.add(path);
        report();
      }
    }

    await Promise.all(Array.from({ length: Math.min(4, pending.length) }, download));
    if (errors.length) throw new AggregateError(errors, 'Falha ao carregar os arquivos do jogo.');
  }

  return {
    load(onProgress = () => {}) {
      running ??= Promise.resolve().then(() => loadPending(onProgress)).finally(() => { running = undefined; });
      return running;
    },
  };
}
