const width = 768;
const height = 512;
const fps = 25;
const frameTime = 1000 / fps;
const lastFrame = 15;
const resting = [[5, 407], [122, 399], [177, 488], [20, 509]];
const raised = [[123, 18], [645, 18], [645, 494], [123, 494]];
const restingPaper = [[15, 414], [117, 405], [164, 480], [33, 498]];
const raisedPaper = [[157, 64], [611, 64], [611, 474], [157, 474]];
const restingClip = [[40, 382], [97, 380], [101, 410], [42, 414]];
const woodGrain = [
  [.094, .051, .176, .004, '#a97045'], [.331, .066, .123, .003, '#b07b4b'],
  [.735, .054, .132, .004, '#855232'], [.055, .218, .005, .17, '#a36c42'],
  [.945, .372, .004, .145, '#80502f'], [.054, .604, .004, .119, '#80502f'],
  [.097, .932, .213, .004, '#af7649'], [.431, .939, .185, .003, '#885432'],
  [.713, .952, .22, .004, '#a77146'],
];
const instances = new WeakMap();
let atlas;

function polygon(context, points, color) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.fill();
}

function track(from, to, progress) {
  return from.map(([x, y], index) => [
    Math.round(x + (to[index][0] - x) * progress),
    Math.round(y + (to[index][1] - y) * progress),
  ]);
}

function point(quad, x, y) {
  const [tl, tr, br, bl] = quad;
  return [0, 1].map(i => Math.round((tl[i] + (tr[i] - tl[i]) * x) * (1 - y) +
    (bl[i] + (br[i] - bl[i]) * x) * y));
}

function strip(context, quad, x, y, w, h, color) {
  polygon(context, [point(quad, x, y), point(quad, x + w, y),
    point(quad, x + w, y + h), point(quad, x, y + h)], color);
}

function makeAtlas() {
  const sheet = document.createElement('canvas');
  sheet.width = width * 4;
  sheet.height = height * 4;
  const context = sheet.getContext('2d');
  if (!context) return null;
  const raisedClip = [point(raised, .34, .038), point(raised, .66, .038),
    point(raised, .665, .123), point(raised, .335, .123)];
  for (let frame = 1; frame <= lastFrame; frame++) {
    const t = frame / lastFrame;
    const progress = t * t * (3 - 2 * t);
    const board = track(resting, raised, progress);
    const paper = track(restingPaper, raisedPaper, progress);
    context.save();
    context.translate(frame % 4 * width, Math.floor(frame / 4) * height);

    polygon(context, board.map(([x, y]) => [x + 4, y + 6]), '#352119');
    polygon(context, board, '#704226');
    strip(context, board, .009, .011, .982, .978, '#bb8552');
    strip(context, board, .019, .024, .962, .95, '#986139');
    strip(context, board, .024, .027, .947, .013, '#ce9962');
    strip(context, board, .023, .041, .011, .913, '#a57246');
    strip(context, board, .025, .953, .945, .019, '#75482c');
    strip(context, board, .955, .037, .019, .927, '#865330');
    for (const grain of woodGrain) strip(context, board, ...grain);

    polygon(context, paper.map(([x, y]) => [x + 2, y + 3]), '#573b2b');
    polygon(context, paper, '#d0b798');
    strip(context, paper, .004, .005, .991, .987, '#f2e2c1');
    strip(context, paper, .012, .008, .977, .916, '#f6e9cc');
    for (let rule = 0; rule < 11; rule++) {
      strip(context, paper, .076, .12 + rule * .077, .853, .002, '#e2d7bf');
    }
    strip(context, paper, .099, .085, .002, .85, '#e1c5b5');

    const clip = track(restingClip, raisedClip, progress);
    const grip = [[0, .41], [.13, .41], [.13, .29], [.32, .29], [.32, .11], [.4, .02],
      [.6, .02], [.68, .11], [.68, .29], [.87, .29], [.87, .41], [1, .41], [1, .96], [0, .96]];
    polygon(context, grip.map(([x, y]) => point(clip, x, y)), '#473a34');
    strip(context, clip, .019, .48, .962, .34, '#b39d85');
    strip(context, clip, .031, .52, .938, .08, '#f0d9b3');
    strip(context, clip, .027, .775, .945, .059, '#826f61');
    strip(context, clip, .38, .115, .24, .31, '#bea88b');
    strip(context, clip, .451, .153, .098, .131, '#55473e');
    strip(context, clip, .457, .16, .082, .049, '#867364');
    for (const x of [.105, .86]) {
      strip(context, clip, x, .63, .035, .105, '#645447');
      strip(context, clip, x, .63, .026, .044, '#e6d0ac');
    }
    strip(context, clip, .406, .116, .152, .026, '#ecd7b6');
    context.restore();
  }
  return sheet;
}

function coverBoard(context, background) {
  // Source coordinates use the original 1536 × 1024 room plate.
  const outline = [[0, 810], [76, 803], [97, 791], [117, 788], [116, 762], [157, 761],
    [164, 788], [189, 793], [212, 798], [245, 795], [272, 829], [292, 866], [356, 967],
    [360, 987], [360, 1024], [0, 1024]];
  context.save();
  context.beginPath();
  outline.forEach(([x, y], i) => {
    if (i === 0) context.moveTo(x / 2, y / 2);
    else context.lineTo(x / 2, y / 2);
  });
  context.closePath();
  context.clip();
  context.imageSmoothingEnabled = false;
  // Restore the visible wall behind the metal grip and the wood below it.
  context.drawImage(background, 32, 760, 42, 15, 58, 380, 23, 7.5);
  context.drawImage(background, 552, 775, 360, 249, 0, 387.5, 180, 124.5);
  context.restore();
}

export function createClipboardMotion(room) {
  if (instances.has(room)) return instances.get(room);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  atlas ??= makeAtlas();
  if (!context || !atlas) {
    const unavailable = () => Promise.resolve(false);
    return {open: unavailable, close: unavailable, dispose() {}};
  }
  canvas.className = 'clipboard-motion';
  canvas.width = width;
  canvas.height = height;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;image-rendering:pixelated';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.fps = String(fps);
  canvas.dataset.phase = 'closed';
  canvas.dataset.frame = '0';
  canvas.hidden = true;
  room.append(canvas);
  const background = room.querySelector('.ambient-room');
  let patch;
  let frame = 0;
  let pending = null;
  let request = null;
  let disposed = false;

  function draw(next) {
    frame = next;
    canvas.dataset.frame = String(frame);
    canvas.hidden = frame === 0;
    context.clearRect(0, 0, width, height);
    if (frame === 0) return;
    if (!patch && background?.complete && background.naturalWidth > 0) {
      const layer = document.createElement('canvas');
      layer.width = 180;
      layer.height = height;
      const layerContext = layer.getContext('2d');
      if (layerContext) {
        coverBoard(layerContext, background);
        patch = layer;
      }
    }
    if (patch) context.drawImage(patch, 0, 0);
    context.imageSmoothingEnabled = false;
    context.drawImage(atlas, frame % 4 * width, Math.floor(frame / 4) * height, width, height,
      0, 0, width, height);
  }

  function settle(result) {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
    const transition = pending;
    pending = null;
    transition?.resolve(result);
  }

  function finish() {
    const target = pending.target;
    draw(target);
    canvas.dataset.phase = target ? 'open' : 'closed';
    settle(true);
  }

  function motionOff() {
    return document.hidden || document.documentElement.classList.contains('motion-off') ||
      room.classList.contains('motion-paused') || reducedMotion?.matches;
  }

  function sync() {
    if (!room.isConnected) dispose();
    else if (pending && motionOff()) finish();
  }

  function step(now) {
    request = null;
    sync();
    if (!pending) return;
    pending.startedAt ??= now;
    const intervals = Math.floor((now - pending.startedAt) / frameTime);
    if (intervals > pending.distance) return finish();
    const next = pending.from + pending.direction * intervals;
    if (next !== frame) draw(next);
    request = requestAnimationFrame(step);
  }

  function move(target) {
    if (disposed || !room.isConnected) return Promise.resolve(false);
    if (pending?.target === target) return pending.promise;
    settle(false);
    canvas.dataset.phase = target ? 'opening' : 'closing';
    const from = frame;
    let resolve;
    const promise = new Promise(end => { resolve = end; });
    pending = {target, from, direction: Math.sign(target - from), distance: Math.abs(target - from),
      startedAt: null, promise, resolve};
    if (from === target || motionOff()) finish();
    else request = requestAnimationFrame(step);
    return promise;
  }

  function redraw() { if (frame) draw(frame); }

  function dispose() {
    if (disposed) return;
    disposed = true;
    settle(false);
    observer.disconnect();
    document.removeEventListener('visibilitychange', sync);
    reducedMotion?.removeEventListener('change', sync);
    background?.removeEventListener?.('load', redraw);
    canvas.remove();
    instances.delete(room);
  }

  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const observer = new MutationObserver(sync);
  observer.observe(document, {childList: true, subtree: true});
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
  observer.observe(room, {attributes: true, attributeFilter: ['class']});
  document.addEventListener('visibilitychange', sync);
  reducedMotion?.addEventListener('change', sync);
  background?.addEventListener?.('load', redraw);
  const motion = {open: () => move(lastFrame), close: () => move(0), dispose};
  instances.set(room, motion);
  return motion;
}
