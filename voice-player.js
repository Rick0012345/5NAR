const manifestPath = 'assets/audio/manifest.json';
const manifestError = 'Não foi possível carregar as falas.';
const audioError = 'Não foi possível reproduzir esta fala.';

export class VoicePlayer {
  #audio;
  #fetch;
  #document;
  #requestFrame;
  #cancelFrame;
  #onState;
  #onLevel;
  #state = { enabled: false, status: 'off', clipId: null, error: null };
  #manifest;
  #manifestRequest;
  #revision = 0;
  #frame = null;
  #hasSource = false;
  #waiting = false;
  #disposed = false;

  constructor({
    onState = () => {}, onLevel = () => {},
    audio = new Audio(), fetch = globalThis.fetch.bind(globalThis), document = globalThis.document,
    requestFrame = globalThis.requestAnimationFrame?.bind(globalThis),
    cancelFrame = globalThis.cancelAnimationFrame?.bind(globalThis),
  } = {}) {
    this.#audio = audio;
    this.#fetch = fetch;
    this.#document = document;
    this.#requestFrame = requestFrame;
    this.#cancelFrame = cancelFrame;
    this.#onState = onState;
    this.#onLevel = onLevel;

    audio.addEventListener('ended', this.#onEnded);
    audio.addEventListener('error', this.#onAudioError);
    audio.addEventListener('pause', this.#onPause);
    audio.addEventListener('waiting', this.#onWaiting);
    audio.addEventListener('playing', this.#onPlaying);
    document?.addEventListener('visibilitychange', this.#onVisibilityChange);
  }

  get state() { return { ...this.#state }; }

  setClip(clipId) {
    if (this.#disposed || clipId === this.#state.clipId) return;
    this.#state.clipId = clipId;
    if (this.#state.enabled && clipId && !this.#document?.hidden) {
      this.#start();
      return;
    }
    this.stop();
    // Fetch ahead of the first gesture so play() can run during that gesture.
    if (clipId) this.#loadManifest().catch(() => {});
  }

  enable() {
    if (this.#disposed || this.#state.enabled) return;
    this.#state.enabled = true;
    if (this.#state.clipId && !this.#document?.hidden) this.#start();
    else this.stop();
  }

  mute() {
    if (this.#disposed) return;
    this.#state.enabled = false;
    this.stop();
  }

  replay() {
    if (this.#disposed || !this.#state.enabled || !this.#state.clipId || this.#document?.hidden) return;
    this.#start();
  }

  stop() {
    if (this.#disposed) return;
    this.#clearPlayback();
    this.#updateState(this.#state.enabled ? 'idle' : 'off');
  }

  dispose() {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#document?.removeEventListener('visibilitychange', this.#onVisibilityChange);
    this.#audio.removeEventListener('ended', this.#onEnded);
    this.#audio.removeEventListener('error', this.#onAudioError);
    this.#audio.removeEventListener('pause', this.#onPause);
    this.#audio.removeEventListener('waiting', this.#onWaiting);
    this.#audio.removeEventListener('playing', this.#onPlaying);
    this.#clearPlayback();
    this.#updateState(this.#state.enabled ? 'idle' : 'off');
  }

  #updateState(status, error = null) {
    this.#state.status = status;
    this.#state.error = error;
    this.#onState(this.state);
  }

  #loadManifest() {
    if (!this.#manifestRequest) {
      this.#manifestRequest = Promise.resolve()
        .then(() => this.#fetch(manifestPath))
        .then(response => {
          if (!response.ok) throw new Error(manifestError);
          return response.json();
        })
        .then(manifest => {
          if (!manifest?.clips || typeof manifest.clips !== 'object' || Array.isArray(manifest.clips)) {
            throw new Error(manifestError);
          }
          this.#manifest = manifest;
          return manifest;
        })
        .catch(() => {
          this.#manifestRequest = undefined;
          throw new Error(manifestError);
        });
    }
    return this.#manifestRequest;
  }

  async #start() {
    this.#clearPlayback();
    const revision = this.#revision;
    const clipId = this.#state.clipId;
    this.#updateState('loading');

    let manifest;
    try {
      manifest = this.#manifest ?? await this.#loadManifest();
    } catch {
      if (revision === this.#revision) this.#fail(manifestError);
      return;
    }
    if (revision !== this.#revision) return;

    const clip = Object.hasOwn(manifest.clips, clipId) ? manifest.clips[clipId] : null;
    if (!clip?.src || typeof clip.src !== 'string' || !Number.isFinite(clip.fps) || clip.fps <= 0 || !Array.isArray(clip.levels)) {
      this.#fail('O áudio desta fala está indisponível.');
      return;
    }

    try {
      this.#hasSource = true;
      this.#audio.src = clip.src;
      await this.#audio.play();
    } catch (error) {
      if (revision === this.#revision) {
        const message = error?.name === 'NotAllowedError'
          ? 'O navegador bloqueou o áudio. Use Repetir fala para tentar de novo.'
          : audioError;
        this.#fail(message);
      }
      return;
    }
    if (revision !== this.#revision) return;
    if (this.#audio.ended || this.#audio.paused) {
      this.stop();
      return;
    }

    this.#updateState('playing');
    const tick = () => {
      if (revision !== this.#revision) return;
      this.#frame = null;
      if (this.#audio.ended || this.#audio.paused) {
        this.stop();
        return;
      }
      const index = Math.floor(this.#audio.currentTime * clip.fps);
      const level = this.#waiting ? 0 : clip.levels[index];
      this.#onLevel(Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0);
      if (revision === this.#revision) this.#frame = this.#requestFrame(tick);
    };
    if (revision === this.#revision) this.#frame = this.#requestFrame(tick);
  }

  #clearPlayback() {
    this.#revision++;
    this.#waiting = false;
    if (this.#frame !== null) {
      this.#cancelFrame(this.#frame);
      this.#frame = null;
    }
    if (this.#hasSource) {
      this.#hasSource = false;
      this.#audio.pause();
      this.#audio.removeAttribute('src');
      this.#audio.load();
    }
    this.#onLevel(0);
  }

  #fail(message) {
    this.#clearPlayback();
    this.#updateState('error', message);
  }

  #onEnded = () => {
    if (this.#hasSource && this.#audio.ended) this.stop();
  };

  #onAudioError = () => {
    if (this.#hasSource && this.#audio.error) this.#fail(audioError);
  };

  #onPause = () => {
    if (this.#hasSource && this.#state.status === 'playing' && this.#audio.paused) this.stop();
  };

  #onWaiting = () => {
    if (!this.#hasSource) return;
    this.#waiting = true;
    this.#onLevel(0);
  };

  #onPlaying = () => { this.#waiting = false; };

  #onVisibilityChange = () => {
    if (this.#document.hidden) this.stop();
  };
}
