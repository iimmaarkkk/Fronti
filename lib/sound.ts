// Motor de sonido: SFX sintetizados + música.
// La música es SPICY de Fronti (preview de 30 s de Apple Music, en bucle); si el audio falla, cae a un trap generado.
// Arranca en silencio: los navegadores solo dejan sonar audio tras un gesto, y el usuario
// lo activa con el botón de sonido (unlock() va dentro de ese clic).

import { SPICY_PREVIEW } from "./data";
import { I } from "./stage";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private track: HTMLAudioElement | null = null;
  private musicWanted = false;
  private musicTimer: ReturnType<typeof setTimeout> | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextStep = 0;
  private stepIdx = 0;
  muted = true;

  /** Comprueba (sin descargar todo) si hay un tema real subido. */
  async probeTrack() {
    /* la música es remota: nada que comprobar */
  }

  unlock() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(comp).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0;
    this.musicBus.connect(this.master);

    // reverb de sala de museo (impulso sintético, ~3 s)
    const len = ctx.sampleRate * 3;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    this.reverb.connect(wet).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // SPICY: elemento <audio> directo (el CDN de Apple no tiene CORS, no se puede pasar por Web Audio)
    const a = new Audio(SPICY_PREVIEW);
    a.loop = true;
    a.volume = 0.85;
    a.preload = "auto";
    // se "desbloquea" dentro del gesto del usuario para que iOS deje reproducirlo luego
    void a.play().catch(() => {});
    a.pause();
    this.track = a;
  }

  get now() {
    return this.ctx?.currentTime ?? 0;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.08);
    if (this.track) {
      if (m) this.track.pause();
      else if (this.musicWanted) void this.track.play().catch(() => {});
    }
  }

  /* ---------- primitivas ---------- */

  private tone(type: OscillatorType, f0: number, t: number, dur: number, vol: number, f1?: number, send = 0, dest?: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest ?? this.sfxBus);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s).connect(this.reverb);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private hiss(t: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q = 1, send = 0, dest?: AudioNode, sweepTo?: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest ?? this.sfxBus);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s).connect(this.reverb);
    }
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  /** zumbido sostenido con envolvente propia (drones, láser, alarma) */
  private hold(type: OscillatorType, freq: number, t: number, dur: number, vol: number, lp: number, lfo = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = lp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.4);
    g.gain.setValueAtTime(vol, t + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (lfo) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = lfo;
      lg.gain.value = lp * 0.5;
      l.connect(lg).connect(f.frequency);
      l.start(t);
      l.stop(t + dur);
    }
    o.connect(f).connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /* ---------- efectos ---------- */

  click() {
    if (!this.ctx) return;
    const t = this.now;
    this.hiss(t, 0.35, 0.12, "bandpass", 600, 1.2, 0.3, undefined, 4000);
    this.tone("sine", 1320, t, 0.12, 0.05, 660, 0.4);
  }

  hover() {
    if (!this.ctx) return;
    this.tone("sine", 2400, this.now, 0.06, 0.02, undefined, 0.5);
  }

  private clack(t: number) {
    this.hiss(t, 0.05, 0.5, "highpass", 1800);
    this.tone("sine", 140, t, 0.12, 0.5, 60, 0.6);
  }

  private boom(t: number) {
    this.tone("sine", 70, t, 2.4, 1, 28, 0.5);
    this.hiss(t, 1.2, 0.5, "lowpass", 260, 0.7, 0.6);
    this.tone("triangle", 140, t, 0.3, 0.3, 40);
  }

  private step(t: number) {
    this.hiss(t, 0.09, 0.35, "bandpass", 900, 1.4, 0.35);
    this.tone("sine", 95, t, 0.1, 0.35, 60);
  }

  private creak(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(70, t);
    o.frequency.linearRampToValueAtTime(115, t + 0.9);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 6;
    f.frequency.setValueAtTime(600, t);
    f.frequency.linearRampToValueAtTime(1500, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
    o.connect(f).connect(g).connect(this.sfxBus);
    const s = ctx.createGain();
    s.gain.value = 0.5;
    g.connect(s).connect(this.reverb);
    o.start(t);
    o.stop(t + 1.05);
  }

  /** Banda sonora de la intro desde el segundo `from` (por si se activa el sonido a mitad). */
  playIntro(from = 0) {
    if (!this.ctx) return;
    const t0 = this.now + 0.03 - from;
    const at = (s: number, fn: (t: number) => void) => s >= from - 0.05 && fn(t0 + Math.max(s, from));
    // fuera: viento, lluvia lejana y pasos sobre piedra
    at(0, (t) => this.hiss(t, Math.max(0.3, I.inside - from), 0.12, "lowpass", 420, 0.7, 0.2));
    at(0, (t) => this.hiss(t, Math.max(0.3, I.inside - from), 0.05, "highpass", 4200, 0.5));
    [0.35, 0.9, 1.45, 2.0, 2.55, 3.1, 3.65].forEach((s) => at(s, (t) => this.step(t)));
    // la cerradura y las puertas
    at(I.walk, (t) => {
      this.hiss(t, 0.06, 0.6, "highpass", 2500);
      this.tone("sine", 180, t, 0.15, 0.5, 70, 0.5);
      this.creak(t + 0.12);
      this.hiss(t + 0.2, 1.2, 0.12, "bandpass", 300, 1, 0.5, undefined, 2400);
    });
    // la sala respira: reverb y luces que se encienden una a una
    for (let i = 0; i < 5; i++) at(I.lights + i * 0.18, (t) => this.clack(t));
    at(I.doorsClose + 0.4, (t) => this.boom(t));
    at(I.reveal, (t) => this.startMusic(t));
  }

  /** Activar/desactivar desde el botón de sonido. `introAt` = segundo de la intro si está en curso. */
  toggle(on: boolean, introAt: number | null) {
    if (on) {
      this.unlock();
      this.setMuted(false);
      if (introAt != null && introAt < I.end) this.playIntro(introAt);
      else this.startMusic(this.now + 0.05);
    } else this.setMuted(true);
  }

  /** Saltar intro: corta los SFX programados y, si suena, arranca la música ya. */
  skipIntro() {
    if (!this.ctx) return;
    this.sfxBus.disconnect();
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.connect(this.master);
    this.nextStep = this.now;
    if (!this.muted) this.startMusic(this.now + 0.02);
  }

  /* ---------- música ---------- */

  private startMusic(at: number) {
    this.musicWanted = true;
    if (this.musicTimer) clearTimeout(this.musicTimer);
    const track = this.track;
    if (track) {
      const go = () => {
        if (this.muted) return;
        track.currentTime = 0;
        track.play().catch(() => this.startSynth(this.now));
      };
      const delay = (at - this.now) * 1000;
      // dentro del gesto del usuario se reproduce al instante (iOS exige esto)
      if (delay <= 60) go();
      else this.musicTimer = setTimeout(go, delay);
      return;
    }
    this.startSynth(at);
  }

  private startSynth(at: number) {
    const ctx = this.ctx!;
    this.musicBus.gain.cancelScheduledValues(at);
    this.musicBus.gain.setValueAtTime(0.0001, at);
    this.musicBus.gain.exponentialRampToValueAtTime(0.55, at + 1.2);
    if (this.timer) return;
    this.nextStep = Math.max(at, ctx.currentTime);
    this.stepIdx = 0;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  // trap oscuro a 140 BPM: 808, hats con redobles, palmada, pad y campanas
  private schedule() {
    const ctx = this.ctx!;
    const step = 60 / 140 / 4;
    const notes808 = [32.7, 32.7, 38.9, 29.1]; // Do, Do, Mib, Sib (por compás)
    const bells = [523.3, 622.3, 784, 698.5, 622.3, 466.2, 523.3, 392];
    while (this.nextStep < ctx.currentTime + 0.12) {
      const t = this.nextStep;
      const i = this.stepIdx % 64;
      const s = i % 16;
      const bar = Math.floor(i / 16);
      const bus = this.musicBus;

      if (s === 0 || s === 7 || s === 10) {
        const f = notes808[bar] * (s === 10 ? 1.5 : 1);
        this.tone("sine", f * 3, t, 0.9, 0.9, f, 0, bus);
        this.tone("triangle", f * 2, t, 0.06, 0.4, f, 0, bus);
      }
      if (s === 4 || s === 12) this.hiss(t, 0.22, 0.4, "bandpass", 1700, 0.9, 0.5, bus);
      const roll = bar === 3 && s >= 12;
      if (s % 2 === 0 || roll) this.hiss(t, 0.035, roll ? 0.12 : 0.16, "highpass", 8500, 1, 0, bus);
      if (roll) this.hiss(t + step / 2, 0.03, 0.1, "highpass", 8500, 1, 0, bus);
      if (s % 4 === 2 && (bar + s) % 3 !== 0) this.tone("triangle", bells[(i / 2) % 8 | 0], t, 0.7, 0.05, undefined, 0.7, bus);
      if (i % 32 === 0) {
        const root = bar < 2 ? 130.8 : 103.8;
        [1, 1.19, 1.5].forEach((m) => this.hold("sawtooth", root * m, t, step * 32, 0.022, 900));
      }

      this.nextStep += step;
      this.stepIdx++;
    }
  }
}

export const sound = new SoundEngine();
