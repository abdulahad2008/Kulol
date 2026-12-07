import * as THREE from "three";
// Original plant-inspired brush ornament, generated locally; no image assets.
export function createGlaze() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f2ecd6";
  x.fillRect(0, 0, 1024, 512);
  x.fillStyle = "#ad704c";
  x.fillRect(0, 478, 1024, 34);
  x.lineCap = "round";
  for (const y of [35, 49, 133, 148, 447]) {
    x.strokeStyle = y === 49 || y === 148 ? "#369e9a" : "#22517f";
    x.lineWidth = y === 35 ? 6 : 3;
    x.beginPath();
    for (let i = 0; i <= 1024; i += 4) {
      const yy = y + Math.sin(i * 0.07 + y) * 1.2;
      i ? x.lineTo(i, yy) : x.moveTo(i, yy);
    }
    x.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 64;
    x.strokeStyle = "#235582";
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(a + 7, 121);
    x.bezierCurveTo(a + 54, 110, a + 9, 76, a + 52, 65);
    x.stroke();
    for (let j = 0; j < 3; j++) {
      const px = a + 19 + j * 8,
        py = 110 - j * 15;
      x.fillStyle = j % 2 ? "#369e9a" : "#285580";
      x.beginPath();
      x.ellipse(
        px + (j % 2 ? 8 : -4),
        py,
        12,
        4,
        j % 2 ? -0.8 : 0.7,
        0,
        Math.PI * 2,
      );
      x.fill();
    }
  }
  for (let i = 0; i < 12; i++) {
    x.strokeStyle = "#2d668a";
    x.lineWidth = 2;
    x.beginPath();
    x.arc(i * 85 + 30, 280 + Math.sin(i * 2) * 8, 9, 0, Math.PI * 1.4);
    x.stroke();
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}
export class Sound {
  private lastQuarter = -1;
  wheel(angle: number, speed: number, contact: boolean) {
    const quarter = Math.floor(angle / (Math.PI * 0.5));
    if (quarter !== this.lastQuarter && speed > 0.05) {
      this.lastQuarter = quarter;
      this.tone(70 + speed * 9, 0.18, contact ? 0.018 : 0.006);
    }
  }

  private isMuted = false;
  private master?: GainNode;
  get muted() {
    return this.isMuted;
  }
  set muted(value: boolean) {
    this.isMuted = value;
    if (this.master && this.context)
      this.master.gain.setValueAtTime(value ? 0 : 1, this.context.currentTime);
  }
  private context?: AudioContext;
  private last = 0;
  unlock() {
    if (!this.context)
      try {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.setValueAtTime(
          this.isMuted ? 0 : 1,
          this.context.currentTime,
        );
        this.master.connect(this.context.destination);
      } catch {}
    if (this.context?.state === "suspended")
      void this.context.resume().catch(() => {});
  }
  private tone(freq: number, duration: number, volume: number) {
    if (this.muted || !this.context || this.context.state !== "running") return;
    const ctx = this.context,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    g.gain.setValueAtTime(volume, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    o.connect(g).connect(this.master!);
    o.start();
    o.stop(ctx.currentTime + duration);
  }
  clay() {
    if (performance.now() - this.last < 130) return;
    this.last = performance.now();
    this.tone(95 + Math.random() * 25, 0.12, 0.014);
  }
  finish(record: boolean) {
    this.tone(record ? 660 : 440, 0.55, 0.05);
    if (record) setTimeout(() => this.tone(880, 0.65, 0.04), 130);
  }
}

// Looping background sound. Track 0 is silence, 1 birdsong, 2 dutor.
// Both recordings are original (generated for Kulol), not existing songs.
const TRACKS = ["", "audio/qushlar.mp3", "audio/dutor.mp3"];
const VOLUME = [0, 0.7, 0.45];
const STORE = "kulol.music.v1";
export class Ambience {
  track = 0;
  private audio: HTMLAudioElement | null = null;
  private isMuted = false;
  constructor() {
    try {
      const saved = Number(localStorage.getItem(STORE));
      if (saved > 0 && saved < TRACKS.length) this.track = saved;
    } catch {}
  }
  get muted() {
    return this.isMuted;
  }
  set muted(value: boolean) {
    this.isMuted = value;
    if (this.audio) this.audio.muted = value;
  }
  cycle() {
    this.track = (this.track + 1) % TRACKS.length;
    try {
      localStorage.setItem(STORE, String(this.track));
    } catch {}
    this.play();
  }
  // Called from the first user gesture so a remembered track can start.
  resume() {
    if (this.track && !this.audio) this.play();
  }
  private play() {
    this.audio?.pause();
    this.audio = null;
    if (!this.track || typeof Audio === "undefined") return;
    try {
      const audio = new Audio(
        new URL(TRACKS[this.track], document.baseURI).href,
      );
      audio.loop = true;
      audio.volume = VOLUME[this.track];
      audio.muted = this.isMuted;
      const started = audio.play();
      if (started && typeof started.catch === "function")
        started.catch(() => {});
      this.audio = audio;
    } catch {}
  }
}

export function createRidges() {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < 256; y++) {
    const value = Math.round(128 + Math.sin(y * 0.9) * 22);
    ctx.fillStyle = `rgb(${value},${value},${value})`;
    ctx.fillRect(0, y, 8, 1);
  }
  return new THREE.CanvasTexture(canvas);
}
