import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';

const root = resolve(import.meta.dirname);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.wav': 'audio/wav',
};
const patients = ['marina', 'roberto', 'lucia', 'andre', 'helena'];
const allowed = new Set([
  'index.html', 'style.css', 'scene.css', 'clipboard.css', 'gameplay.css', 'startup.css', 'shift-summary.css',
  'app.js', 'scene.js', 'actor-motion.js', 'face-blend.js', 'voice-player.js', 'cases.js', 'fullscreen.js',
  'sprite-clock.js', 'sprite-sheet.js', 'sprite-pages.js', 'ambient-sprites.js', 'clock-time.js', 'clock-sprites.js',
  'asset-loader.js', 'clipboard.js', 'clipboard-motion.js', 'desk-device.js', 'encounter-state.js', 'monitor-sprites.js', 'startup.js',
  'assets/sprites-v2/manifest.json', 'assets/sprites-v2/plant.json', 'assets/sprites-v2/plant.webp',
  ...['clean', 'hour', 'minute', 'second'].map(kind => `assets/sprites-v2/clock-${kind}.png`),
  ...patients.flatMap(name => [1, 2, 3].map(page => `assets/sprites-v2/${name}-${page}.webp`)),
  ...['room', ...patients].map(name => `assets/pixel-v2/${name}.png`),
  ...patients.map(name => `assets/faces-v1/${name}.png`),
  'assets/audio/manifest.json',
  ...patients.flatMap(name => ['opening', 'onset', 'associated', 'history', 'pain'].map(key => `assets/audio/${name}/${key}.wav`)),
]);

http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const asset = path === '/' ? 'index.html' : path.slice(1);
  try {
    if (allowed.has(asset)) {
      const file = resolve(root, asset);
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
      res.end(body);
      return;
    }
  } catch {
    // Um arquivo ausente tem a mesma resposta de um caminho fora da lista.
  }
  res.writeHead(404);
  res.end('Não encontrado');
}).listen(4173, '127.0.0.1', () => console.log('Plantão disponível em http://127.0.0.1:4173'));
