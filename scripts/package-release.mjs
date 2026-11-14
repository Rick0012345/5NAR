import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'output', 'deployment');
const patients = ['andre', 'helena', 'lucia', 'marina', 'roberto'];
const lines = ['opening', 'onset', 'associated', 'history', 'pain'];
const clockParts = ['clean', 'hour', 'minute', 'second'];
const audioManifest = 'assets/audio/manifest.json';
const actorManifest = 'assets/sprites-v2/manifest.json';
const plantManifest = 'assets/sprites-v2/plant.json';
const allowed = new Map();
const hash = buffer => createHash('sha256').update(buffer).digest('hex');

async function include(file) {
  if (!/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:html|css|js|json|png|webp|wav)$/.test(file)) {
    throw new Error(`Caminho fora do pacote público: ${file}`);
  }
  if (allowed.has(file)) return allowed.get(file);
  const source = path.join(root, file);
  if (!(await lstat(source)).isFile()) throw new Error(`Arquivo inválido: ${file}`);
  const data = await readFile(source);
  if (!data.length) throw new Error(`Arquivo vazio: ${file}`);
  allowed.set(file, data);
  return data;
}

function localReference(from, reference) {
  if (!/^(?:\.\/)?[a-z0-9_-][a-z0-9_./-]*$/.test(reference) || reference.split('/').includes('..')) {
    throw new Error(`Referência inválida em ${from}: ${reference}`);
  }
  return path.posix.join(path.posix.dirname(from), reference);
}

async function collectModule(file) {
  if (allowed.has(file)) return;
  const script = (await include(file)).toString('utf8');
  for (const [, source] of script.matchAll(/(?:\bfrom\s+|^\s*import\s+|\bimport\s*\(\s*)['"]([^'"]+)['"]/gm)) {
    const dependency = localReference(file, source);
    if (!dependency.endsWith('.js')) throw new Error(`Importação inesperada em ${file}: ${source}`);
    await collectModule(dependency);
  }
}

function checkPaths(actual, expected, manifest) {
  if (actual.length !== expected.length || new Set(actual).size !== expected.length || expected.some(file => !actual.includes(file))) {
    throw new Error(`Arquivos ausentes, duplicados ou inesperados em ${manifest}`);
  }
}

async function collectAssets() {
  const audio = JSON.parse(await include(audioManifest));
  const actors = JSON.parse(await include(actorManifest));
  const plant = JSON.parse(await include(plantManifest));

  const clips = patients.flatMap(patient => lines.map(line => `assets/audio/${patient}/${line}.wav`));
  const pages = patients.flatMap(patient => [1, 2, 3].map(page => `assets/sprites-v2/${patient}-${page}.webp`));
  checkPaths(Object.values(audio.clips).map(clip => clip.src), clips, audioManifest);
  checkPaths(Object.values(actors.patients).flatMap(actor => actor.pages.map(page => page.src)), pages, actorManifest);
  checkPaths([plant.src], ['assets/sprites-v2/plant.webp'], plantManifest);

  for (const file of [
    ...clips, ...pages, plant.src, 'assets/pixel-v2/room.png',
    ...patients.flatMap(patient => [`assets/pixel-v2/${patient}.png`, `assets/faces-v1/${patient}.png`]),
    ...clockParts.map(part => `assets/sprites-v2/clock-${part}.png`),
  ]) await include(file);
}

async function collect() {
  const html = (await include('index.html')).toString('utf8');
  for (const [, source] of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
    await collectModule(localReference('index.html', source));
  }
  for (const [, source] of html.matchAll(/<link\b[^>]*\bhref="([^"#]+\.css)"/g)) {
    const file = localReference('index.html', source);
    const css = (await include(file)).toString('utf8');
    for (const [, image] of css.matchAll(/\burl\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)) {
      await include(localReference(file, image));
    }
  }
  await collectAssets();

  for (const [file, contents] of allowed) {
    if (!file.endsWith('.js')) continue;
    for (const [, reference] of contents.toString('utf8').matchAll(/['"`](assets\/[^'"`]+)['"`]/g)) {
      const dynamic = reference.includes('${');
      const covered = dynamic
        ? [...allowed.keys()].some(candidate => candidate.startsWith(reference.split('${')[0]) && candidate.endsWith(reference.split('}').at(-1)))
        : allowed.has(reference);
      if (!covered) throw new Error(`Recurso não incluído em ${file}: ${reference}`);
    }
  }
}

async function verifyPublic(directory, expectedFiles) {
  const files = (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => !entry.isDirectory()).map(entry => path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
  checkPaths(files, expectedFiles, 'public');
  for (const file of files) {
    const entry = path.join(directory, file);
    if (!(await lstat(entry)).isFile() || !(await readFile(entry)).equals(allowed.get(file))) {
      throw new Error(`Arquivo diferente da origem: ${file}`);
    }
  }
}

await collect();
const files = [...allowed.keys()].sort();
const checksums = files.map(file => `${hash(allowed.get(file))}  public/${file}\n`).join('');
const digest = hash(checksums);
const release = digest.slice(0, 20);
const totalBytes = files.reduce((total, file) => total + allowed.get(file).length, 0);
const manifest = { release, sha256: digest, publicFiles: files.length, publicBytes: totalBytes };
const manifestContents = `${JSON.stringify(manifest, null, 2)}\n`;
const destination = path.join(output, release);
const archive = `${destination}.tar.gz`;

await mkdir(output, { recursive: true });
const staging = await mkdtemp(path.join(output, '.building-'));
try {
  const publicDirectory = path.join(staging, 'public');
  for (const file of files) {
    const target = path.join(publicDirectory, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, allowed.get(file));
  }
  await writeFile(path.join(staging, 'SHA256SUMS'), checksums);
  await writeFile(path.join(staging, 'release.json'), manifestContents);
  const temporaryArchive = path.join(staging, 'release.tar.gz');
  execFileSync('tar', ['-czf', temporaryArchive, '-C', staging, 'SHA256SUMS', 'release.json', 'public'], { stdio: 'inherit' });

  const exists = await lstat(destination).then(() => true, error => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
  if (exists) {
    await verifyPublic(path.join(destination, 'public'), files);
    if (await readFile(path.join(destination, 'SHA256SUMS'), 'utf8') !== checksums ||
        await readFile(path.join(destination, 'release.json'), 'utf8') !== manifestContents) {
      throw new Error(`Metadados divergentes no pacote existente: ${destination}`);
    }
    await rename(temporaryArchive, archive);
  } else {
    await rename(temporaryArchive, archive);
    await rename(staging, destination);
  }
  console.log(JSON.stringify({ ...manifest, archive, archiveBytes: (await lstat(archive)).size }, null, 2));
} finally {
  // staging is an absolute directory created directly under the deployment workspace.
  await rm(staging, { recursive: true, force: true });
}
