import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import { VoicePlayer } from '../voice-player.js';

const opening = 'marina.opening';
const answer = 'marina.pain';
const manifest = {
  clips: {
    [opening]: { src: 'assets/audio/marina/opening.wav', fps: 30, levels: [0.25, 0.75] },
    [answer]: { src: 'assets/audio/marina/pain.wav', fps: 30, levels: [0.5, 0.1] },
  },
};

function deferred() {
  let resolve, reject;
  const promise = new Promise((success, failure) => { resolve = success; reject = failure; });
  return { promise, resolve, reject };
}

class TestAudio extends EventTarget {
  src = '';
  currentTime = 0;
  paused = true;
  ended = false;
  error = null;
  played = [];
  acceptPlay = () => Promise.resolve();

  play() {
    this.paused = false;
    this.ended = false;
    this.played.push(this.src);
    return this.acceptPlay();
  }

  pause() { this.paused = true; }

  removeAttribute(name) {
    assert.equal(name, 'src');
    this.src = '';
  }

  load() {
    this.currentTime = 0;
    this.ended = false;
    this.error = null;
  }

  end() {
    this.ended = true;
    this.paused = true;
    this.dispatchEvent(new Event('ended'));
  }
}

const manifestResponse = () => ({ ok: true, json: async () => manifest });

function setup(t, fetch = async () => manifestResponse()) {
  const audio = new TestAudio();
  const document = Object.assign(new EventTarget(), { hidden: false });
  const levels = [];
  const states = [];
  const frames = new Map();
  let nextFrame = 0;
  const player = new VoicePlayer({
    audio, fetch, document,
    requestFrame(callback) {
      frames.set(++nextFrame, callback);
      return nextFrame;
    },
    cancelFrame(id) { frames.delete(id); },
    onLevel: level => levels.push(level),
    onState: state => states.push(state),
  });
  t.after(() => player.dispose());
  return {
    player, audio, document, states, levels, frames,
    frame() {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach(callback => callback());
    },
  };
}

test('só toca após habilitar e lê o envelope no tempo real do áudio', async t => {
  const { player, audio, levels, frame, frames, states } = setup(t);
  player.setClip(opening);
  await setImmediate();
  assert.equal(player.state.status, 'off');
  assert.deepEqual(audio.played, []);

  player.enable();
  assert.equal(audio.played.length, 1);
  await setImmediate();
  assert.equal(states.at(-1).status, 'playing');
  frame();
  assert.equal(levels.at(-1), 0.25);
  audio.currentTime = 0.04;
  frame();
  assert.equal(levels.at(-1), 0.75);
  audio.currentTime = 0.1;
  frame();
  assert.equal(levels.at(-1), 0);

  player.setClip(opening);
  assert.equal(audio.played.length, 1);
  audio.end();
  assert.equal(player.state.status, 'idle');
  assert.equal(levels.at(-1), 0);
  assert.equal(frames.size, 0);
  player.replay();
  await setImmediate();
  assert.equal(audio.played.length, 2);
  assert.equal(audio.currentTime, 0);
});

test('a troca de fala durante a busca do manifesto só toca a última fala', async t => {
  const response = deferred();
  let requests = 0;
  const { player, audio } = setup(t, () => { requests++; return response.promise; });
  player.setClip(opening);
  player.enable();
  player.setClip(answer);
  response.resolve(manifestResponse());
  await setImmediate();
  assert.equal(requests, 1);
  assert.equal(audio.played.length, 1);
  assert.match(audio.played[0], /marina\/pain\.wav$/);
  assert.equal(player.state.clipId, answer);
});

test('aceite atrasado da fala anterior não ativa o envelope nem substitui a fala atual', async t => {
  const previous = deferred();
  const { player, audio, frame, frames, levels } = setup(t);
  audio.acceptPlay = () => previous.promise;
  player.setClip(opening);
  player.enable();
  await setImmediate();
  assert.equal(player.state.status, 'loading');
  assert.equal(frames.size, 0);

  audio.acceptPlay = () => Promise.resolve();
  player.setClip(answer);
  await setImmediate();
  previous.resolve();
  await setImmediate();
  assert.equal(player.state.status, 'playing');
  assert.equal(player.state.clipId, answer);
  assert.equal(frames.size, 1);
  frame();
  assert.equal(levels.at(-1), 0.5);
});

test('silenciar durante play pendente para o áudio e invalida a rejeição atrasada', async t => {
  const pending = deferred();
  const { player, audio, levels, frames } = setup(t);
  audio.acceptPlay = () => pending.promise;
  player.setClip(opening);
  player.enable();
  await setImmediate();

  player.mute();
  pending.reject(new Error('late failure'));
  await setImmediate();
  assert.deepEqual(player.state, { enabled: false, status: 'off', clipId: opening, error: null });
  assert.equal(audio.paused, true);
  assert.equal(levels.at(-1), 0);
  assert.equal(frames.size, 0);
  player.replay();
  assert.equal(audio.played.length, 1);
});

test('bloqueio do navegador zera a boca e mantém opção de repetir', async t => {
  const { player, audio, levels, frames } = setup(t);
  audio.acceptPlay = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
  player.setClip(opening);
  player.enable();
  await setImmediate();
  assert.equal(player.state.status, 'error');
  assert.equal(player.state.enabled, true);
  assert.ok(player.state.error);
  assert.equal(levels.at(-1), 0);
  assert.equal(frames.size, 0);

  audio.acceptPlay = () => Promise.resolve();
  player.replay();
  await setImmediate();
  assert.equal(player.state.status, 'playing');
  assert.equal(player.state.error, null);
});

test('falha no manifesto permite nova busca ao repetir a fala', async t => {
  let requests = 0;
  const { player, audio } = setup(t, async () => ++requests === 1 ? { ok: false } : manifestResponse());
  player.setClip(opening);
  player.enable();
  await setImmediate();
  assert.equal(player.state.status, 'error');
  assert.equal(audio.played.length, 0);

  player.replay();
  await setImmediate();
  assert.equal(requests, 2);
  assert.equal(player.state.status, 'playing');
});

test('aba oculta interrompe a fala sem retomá-la ao voltar', async t => {
  const { player, audio, document, levels, frame, frames } = setup(t);
  player.setClip(opening);
  player.enable();
  await setImmediate();
  frame();
  assert.equal(levels.at(-1), 0.25);

  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(player.state.status, 'idle');
  assert.equal(player.state.enabled, true);
  assert.equal(audio.paused, true);
  assert.equal(levels.at(-1), 0);
  assert.equal(frames.size, 0);

  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  await setImmediate();
  assert.equal(audio.played.length, 1);
  player.setClip(null);
  player.replay();
  assert.equal(player.state.clipId, null);
  assert.equal(audio.played.length, 1);
});

test('espera por dados fecha a boca até o áudio voltar a avançar', async t => {
  const { player, audio, levels, frame } = setup(t);
  player.setClip(opening);
  player.enable();
  await setImmediate();
  frame();
  assert.equal(levels.at(-1), 0.25);

  audio.dispatchEvent(new Event('waiting'));
  frame();
  assert.equal(levels.at(-1), 0);
  audio.currentTime = 0.04;
  audio.dispatchEvent(new Event('playing'));
  frame();
  assert.equal(levels.at(-1), 0.75);
});

test('falha de mídia durante a fala encerra a animação e libera repetição', async t => {
  const { player, audio, levels, frame, frames } = setup(t);
  player.setClip(opening);
  player.enable();
  await setImmediate();
  frame();
  audio.error = { code: 3 };
  audio.dispatchEvent(new Event('error'));

  assert.equal(player.state.status, 'error');
  assert.equal(levels.at(-1), 0);
  assert.equal(frames.size, 0);
  player.replay();
  await setImmediate();
  assert.equal(player.state.status, 'playing');
});

test('remover a fala encerra a reprodução e mantém o áudio habilitado para o próximo caso', async t => {
  const { player, audio, levels, frame, frames } = setup(t);
  player.setClip(opening);
  player.enable();
  await setImmediate();
  frame();

  player.setClip(null);
  player.replay();
  assert.deepEqual(player.state, { enabled: true, status: 'idle', clipId: null, error: null });
  assert.equal(audio.paused, true);
  assert.equal(audio.played.length, 1);
  assert.equal(levels.at(-1), 0);
  assert.equal(frames.size, 0);

  player.setClip(answer);
  await setImmediate();
  assert.equal(player.state.status, 'playing');
  assert.equal(audio.played.length, 2);
});

test('descartar o controlador invalida a busca em curso e remove a escuta da aba', async t => {
  const response = deferred();
  const { player, audio, document, states, levels } = setup(t, () => response.promise);
  player.setClip(opening);
  player.enable();
  await setImmediate();
  player.dispose();
  const stateCount = states.length;

  response.resolve(manifestResponse());
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  await setImmediate();
  assert.deepEqual(audio.played, []);
  assert.equal(states.length, stateCount);
  assert.equal(levels.at(-1), 0);
});
