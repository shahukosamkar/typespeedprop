// Web-Audio key-click handler with multi-source fallback (e.g., mp3 then wav)
export class ClickSound {
  constructor(urlOrUrls) {
    this.urls = Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls];
    this.enabled = true;
    this.audioCtx = null;
    this.buffer = null;
    this.volume = 0.2; // default volume
  }

  async init() {
    if (this.buffer) return;
    if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    for (const url of this.urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('fetch failed');
        const arr = await res.arrayBuffer();
        this.buffer = await this.audioCtx.decodeAudioData(arr);
        return;
      } catch (_) {
        continue;
      }
    }
    // If all fail, disable
    this.enabled = false;
  }

  async ensureActive() {
    try {
      if (!this.audioCtx) return;
      if (this.audioCtx.state !== 'running') {
        await this.audioCtx.resume();
      }
    } catch (_) {}
  }

  setVolume(v) {
    const vol = Number(v);
    if (!Number.isFinite(vol)) return;
    this.volume = Math.max(0, Math.min(1, vol));
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  async click(volume = this.volume) {
    if (!this.enabled) return;
    try {
      if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (!this.buffer) await this.init();
      await this.ensureActive();
      const src = this.audioCtx.createBufferSource();
      src.buffer = this.buffer;
      // slight pitch variance for more natural feel
      src.playbackRate.value = 0.95 + Math.random() * 0.1;
      const gain = this.audioCtx.createGain();
      gain.gain.value = volume;
      src.connect(gain).connect(this.audioCtx.destination);
      src.start(0);
    } catch (_) {
      // ignore
    }
  }
}


