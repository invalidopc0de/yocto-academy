/* 8-bit WebAudio sound effects. Audio is a luxury, not a requirement:
   every call is wrapped so a blocked or missing AudioContext is a no-op. */

type Ctor = typeof AudioContext;

class SoundBox {
  ctx: AudioContext | null = null;
  on = true;

  ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC: Ctor | undefined =
        window.AudioContext || (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  tone(freq: number, dur: number, type?: OscillatorType, gain?: number, when?: number) {
    if (!this.on) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(gain || 0.03, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch {
      /* audio is a luxury, not a requirement */
    }
  }

  tick() { this.tone(880, 0.03, "square", 0.012); }
  type() { this.tone(2200 + Math.random() * 400, 0.012, "square", 0.008); }
  blip() { this.tone(1320, 0.05, "square", 0.025); }
  ok() { this.tone(660, 0.09, "square", 0.03); this.tone(990, 0.13, "square", 0.03, 0.09); }
  err() { this.tone(150, 0.2, "sawtooth", 0.035); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.17, "square", 0.035, i * 0.13)); }
  bootjingle() { [196, 262, 330, 392, 523].forEach((f, i) => this.tone(f, 0.1, "triangle", 0.03, i * 0.08)); }
}

export const Sound = new SoundBox();