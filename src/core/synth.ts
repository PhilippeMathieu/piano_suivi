// Petit son de piano pour écouter une phrase : deux oscillateurs à enveloppe courte.
export type Ev = { midi: number; t: number; d: number; v?: number };

export class Synth {
  private ac: AudioContext | null = null;
  private nodes: OscillatorNode[] = [];
  private timer: number | undefined;

  private ctx(): AudioContext | null {
    if (this.ac) return this.ac;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ac = new AC();
    return this.ac;
  }

  /** Joue les notes (temps en secondes). Renvoie false si le son est indisponible. */
  play(evs: Ev[], onEnd: () => void): boolean {
    const ac = this.ctx();
    if (!ac) return false;
    this.stop();
    void ac.resume();
    const t0 = ac.currentTime + 0.08;
    let end = 0;
    for (const e of evs) {
      const f = 440 * Math.pow(2, (e.midi - 69) / 12);
      const t = t0 + e.t;
      const len = Math.max(e.d, 0.12);
      const g = ac.createGain();
      const peak = 0.22 * (e.v ?? 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
      g.gain.exponentialRampToValueAtTime(peak * 0.4, t + Math.min(len, 0.5));
      g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.25);
      g.connect(ac.destination);
      for (const [type, mul] of [['triangle', 1], ['sine', 2]] as const) {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = f * mul;
        const gg = mul === 1 ? g : ac.createGain();
        if (mul !== 1) {
          gg.gain.value = 0.25;
          o.connect(gg);
          gg.connect(g);
        } else o.connect(g);
        o.start(t);
        o.stop(t + len + 0.3);
        this.nodes.push(o);
      }
      end = Math.max(end, e.t + len + 0.3);
    }
    this.timer = window.setTimeout(() => {
      this.nodes = [];
      onEnd();
    }, (end + 0.2) * 1000);
    return true;
  }

  stop(): void {
    window.clearTimeout(this.timer);
    for (const o of this.nodes) {
      try {
        o.stop();
      } catch {
        /* déjà arrêté */
      }
    }
    this.nodes = [];
  }
}
