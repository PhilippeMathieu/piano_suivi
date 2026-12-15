// Métronome précis : les clics sont programmés un peu à l'avance sur l'horloge audio.
export class Metronome {
  bpm = 100;
  beat = 0;
  running = false;
  onBeat: (beat: number) => void = () => {};
  /** Positions (0 à 7 par mesure) où joue le rythme de la main droite, hors décompte. */
  slots: number[] = [];
  swing = false;
  /** Clic seulement sur les temps 2 et 4 (le décompte reste complet). */
  only24 = false;
  countIn = 4;
  private ac: AudioContext | null = null;
  private next = 0;
  private timer: number | undefined;

  private click(accent: boolean, t: number): void {
    const ac = this.ac;
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = accent ? 1500 : 1000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.6 : 0.35, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.06);
  }

  private tick(t: number): void {
    const ac = this.ac;
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'triangle';
    o.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.12);
  }

  start(): boolean {
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ac = this.ac ?? new Ctx();
      void this.ac.resume();
    } catch {
      return false;
    }
    const ac = this.ac;
    this.running = true;
    this.beat = 0;
    this.next = ac.currentTime + 0.08;
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      while (this.next < ac.currentTime + 0.12) {
        const b = this.beat;
        const pos = b % 4;
        const dur = 60 / this.bpm;
        if (b < this.countIn || !this.only24 || pos === 1 || pos === 3) this.click(pos === 0, this.next);
        if (b >= this.countIn) for (const sl of this.slots) if (sl >> 1 === pos) this.tick(this.next + (sl & 1 ? dur * (this.swing ? 2 / 3 : 1 / 2) : 0));
        window.setTimeout(() => this.onBeat(b), Math.max(0, (this.next - ac.currentTime) * 1000));
        this.beat++;
        this.next += 60 / this.bpm;
      }
    }, 25);
    return true;
  }

  stop(): void {
    window.clearInterval(this.timer);
    this.running = false;
    this.onBeat(-1);
  }
}
