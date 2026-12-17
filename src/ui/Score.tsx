// Partition d'une phrase (VexFlow, chargé seulement quand une phrase s'affiche).
import { useEffect, useRef } from 'preact/hooks';
import type { Phrase } from '../core/transpose';

const vexKey = (name: string): string => {
  const m = /^([A-G])([♭♯]?)(-?\d)$/.exec(name);
  return m ? m[1].toLowerCase() + (m[2] === '♭' ? 'b' : m[2] === '♯' ? '#' : '') + '/' + m[3] : 'b/4';
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function draw(V: any, el: HTMLElement, phrase: Phrase): void {
  const { Renderer, Stave, StaveNote, Voice, Formatter, Beam, Accidental } = V;
  el.innerHTML = '';
  const width = Math.max(260, el.clientWidth || 340);
  const perLine = width < 520 ? 2 : 4;
  const lines = Math.ceil(phrase.bars.length / perLine);
  const LH = 140;
  const renderer = new Renderer(el, Renderer.Backends.SVG);
  renderer.resize(width, lines * LH + 6);
  const ctx = renderer.getContext();
  const avail = width - 8;
  const rest = phrase.clef === 'bass' ? 'd/3' : 'b/4';
  phrase.bars.forEach((bar, i) => {
    const line = Math.floor(i / perLine);
    const y = line * LH;
    const col = i % perLine;
    const extra = line === 0 ? 78 : 46; // place de la clé (et du chiffrage) dans la première mesure de la ligne
    const noteW = (avail - extra) / perLine;
    const stave = new Stave(4 + (col === 0 ? 0 : extra + col * noteW), y, col === 0 ? noteW + extra : noteW);
    if (col === 0) stave.addClef(phrase.clef);
    if (i === 0) stave.addTimeSignature('4/4');
    stave.setContext(ctx).draw();
    const notes = bar.notes.map((n) => new StaveNote({ clef: phrase.clef, keys: [n.midi === null ? rest : vexKey(n.name)], duration: (n.dur === 'e' ? '8' : n.dur) + (n.midi === null ? 'r' : '') }));
    const voice = new Voice({ num_beats: 4, beat_value: 4 }).setStrict(false);
    voice.addTickables(notes);
    Accidental.applyAccidentals([voice], 'C');
    const beams = Beam.generateBeams(notes);
    new Formatter().joinVoices([voice]).format([voice], Math.max(40, stave.getNoteEndX() - stave.getNoteStartX() - 12));
    voice.draw(ctx, stave);
    beams.forEach((b: { setContext: (c: unknown) => { draw: () => void } }) => b.setContext(ctx).draw());
    if (bar.chord) {
      ctx.save();
      ctx.setFont('Arial', 12, 'bold');
      ctx.fillText(bar.chord, stave.getNoteStartX() + 2, y + 12);
      ctx.restore();
    }
  });
}

export function Score({ phrase }: { phrase: Phrase }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let off = false;
    const render = (): void => {
      void import('vexflow').then((m) => {
        if (off || !ref.current) return;
        const V = (m as unknown as { Renderer?: unknown; default?: unknown }).Renderer ? m : (m as unknown as { default: unknown }).default;
        try {
          draw(V, ref.current, phrase);
        } catch (e) {
          console.error('partition', e);
          if (ref.current) ref.current.textContent = 'Partition indisponible.';
        }
      });
    };
    render();
    window.addEventListener('resize', render);
    return () => {
      off = true;
      window.removeEventListener('resize', render);
    };
  }, [phrase]);
  return <div class="score" ref={ref} aria-label="Partition de la phrase" />;
}
