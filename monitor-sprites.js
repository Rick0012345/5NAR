import {SpriteClock} from './sprite-clock.js';

const width = 128;
const height = 144;
const fps = 25;
const frameCount = 75;
const columns = 10;
const numbers = {
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
};
const words = {
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'],
  M: ['101', '111', '111', '101', '101'], O: numbers['0'],
  B: ['110', '101', '110', '101', '110'], P: ['110', '101', '110', '100', '100'],
};
const pulse = [[0, 0], [7, 0], [10, -3], [14, 0], [19, 0], [21, 5], [24, -23],
  [27, 10], [30, 0], [38, 0], [42, -6], [46, 0], [50, 0]];
const rooms = new WeakMap();
let atlas;

function makeAtlas() {
  const sheet = document.createElement('canvas');
  sheet.width = width * columns;
  sheet.height = height * Math.ceil(frameCount / columns);
  const context = sheet.getContext('2d');
  if (!context) return null;

  for (let frame = 0; frame < frameCount; frame++) {
    const left = frame % columns * width;
    const top = Math.floor(frame / columns) * height;
    const rect = (x, y, w, h) => context.fillRect(left + x, top + y, w, h);
    context.fillStyle = '#101d19';
    rect(0, 0, width, height);
    context.fillStyle = '#182922';
    rect(6, 20, 116, 106);
    context.fillStyle = '#23382c';
    for (let x = 8; x < 122; x += 8) rect(x, 22, 1, 102);
    for (let y = 22; y < 124; y += 8) rect(8, y, 112, 1);

    const scan = 8 + Math.floor(frame * 112 / frameCount);
    context.fillStyle = '#385e3e';
    rect(scan, 23, 1, 100);
    let previousY;
    for (let x = 8; x < 120; x++) {
      const position = (x - 8 + frame * 50 / frameCount) % 50;
      const right = pulse.findIndex(([time]) => time > position);
      const [start, from] = pulse[right - 1];
      const [end, to] = pulse[right];
      const y = 82 + Math.round(from + (to - from) * (position - start) / (end - start));
      previousY ??= y;
      const brightness = (scan - x + 112) % 112;
      context.fillStyle = brightness < 13 ? '#b3e582' : brightness < 51 ? '#75b96a' : '#568f59';
      rect(x, Math.min(y, previousY), 1, Math.abs(y - previousY) + 1);
      previousY = y;
    }
    context.fillStyle = '#608056';
    rect(10, 131, 10, 2);
    context.fillStyle = '#4b6250';
    rect(22, 131, 4, 2);
  }
  return sheet;
}

function drawText(context, text, x, y, size, glyphs) {
  for (const letter of text) {
    glyphs[letter].forEach((row, dy) => {
      [...row].forEach((pixel, dx) => {
        if (pixel === '1') context.fillRect(x + dx * size, y + dy * size, size, size);
      });
    });
    x += 4 * size;
  }
}

export function wireMonitorSprites(room) {
  if (!room?.isConnected || rooms.has(room)) return;
  const canvas = room.querySelector('.monitor-display');
  const context = canvas?.getContext('2d');
  if (!context) return;
  atlas ??= makeAtlas();
  if (!atlas) return;

  const clock = new SpriteClock(frameCount, fps);
  canvas.dataset.fps = String(fps);
  context.imageSmoothingEnabled = false;
  let pending = null;
  let frame = -1;
  let rate = null;
  const paused = () => document.hidden || document.documentElement.classList.contains('motion-off') ||
    room.classList.contains('motion-paused');

  function draw(nextFrame) {
    const measured = Math.round(Number(room.dataset.heartRate));
    const nextRate = Number.isSafeInteger(measured) && measured > 0 && measured < 1000 ? measured : 0;
    if (nextFrame === frame && nextRate === rate) return;
    frame = nextFrame;
    rate = nextRate;
    const x = frame % columns * width;
    const y = Math.floor(frame / columns) * height;
    context.drawImage(atlas, x, y, width, height, 0, 0, canvas.width, canvas.height);
    context.fillStyle = '#c2e296';
    if (rate > 0) {
      drawText(context, String(rate), 24, 25, 4, numbers);
      drawText(context, 'BPM', 24, 48, 2, words);
      canvas.dataset.heartRate = String(rate);
    } else {
      drawText(context, 'DEMO', 24, 25, 4, words);
      delete canvas.dataset.heartRate;
    }
    canvas.dataset.mode = rate > 0 ? 'bpm' : 'demo';
    canvas.dataset.frame = String(frame);
  }

  function dispose() {
    if (pending !== null) cancelAnimationFrame(pending);
    observer.disconnect();
    document.removeEventListener('visibilitychange', sync);
    rooms.delete(room);
  }

  function animate(now) {
    pending = null;
    if (!room.isConnected) return dispose();
    if (paused()) return sync();
    draw(clock.tick(now));
    pending = requestAnimationFrame(animate);
  }

  function sync() {
    if (!room.isConnected) return dispose();
    draw(Math.max(0, frame));
    if (paused()) {
      if (pending !== null) cancelAnimationFrame(pending);
      pending = null;
      clock.resetTimestamp();
    } else if (pending === null) {
      pending = requestAnimationFrame(animate);
    }
  }

  const observer = new MutationObserver(sync);
  observer.observe(room, {attributes: true, attributeFilter: ['class', 'data-heart-rate']});
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
  observer.observe(document, {childList: true, subtree: true});
  document.addEventListener('visibilitychange', sync);
  rooms.set(room, true);
  sync();
}
