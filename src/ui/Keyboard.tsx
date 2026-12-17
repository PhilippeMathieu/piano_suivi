// Mini-clavier : les touches à jouer s'allument (bleu : main gauche, jaune : main droite).
const WHITE = [0, 2, 4, 5, 7, 9, 11];
export type Mark = { midi: number; hand: 'l' | 'r'; label: string };

const W = 14;
const H = 70;

export function Keyboard({ marks, lo = 36, hi = 76 }: { marks: Mark[]; lo?: number; hi?: number }) {
  const byMidi = new Map(marks.map((m) => [m.midi, m]));
  const whites: number[] = [];
  const blacks: { midi: number; x: number }[] = [];
  for (let m = lo; m <= hi; m++) {
    if (WHITE.includes(((m % 12) + 12) % 12)) whites.push(m);
    else blacks.push({ midi: m, x: whites.length * W - 4.5 });
  }
  const fill = (m: number, dflt: string): string => {
    const k = byMidi.get(m);
    return k ? (k.hand === 'l' ? '#5b6bff' : '#ffc72c') : dflt;
  };
  return (
    <svg class="kbd" viewBox={`0 0 ${whites.length * W} ${H}`} role="img" aria-label="Clavier : notes à jouer">
      {whites.map((m, i) => (
        <g>
          <rect x={i * W + 0.5} y={0.5} width={W - 1} height={H - 1} rx={2} fill={fill(m, '#fdfdff')} stroke="#9aa0c8" stroke-width={0.8} />
          {byMidi.get(m) && (
            <text x={i * W + W / 2} y={H - 6} text-anchor="middle" font-size={7.5} font-weight={800} fill="#11143a">
              {byMidi.get(m)!.label}
            </text>
          )}
          {m % 12 === 0 && !byMidi.get(m) && (
            <text x={i * W + W / 2} y={H - 4} text-anchor="middle" font-size={6} fill="#8087b8">
              C{Math.floor(m / 12) - 1}
            </text>
          )}
        </g>
      ))}
      {blacks.map((b) => (
        <g>
          <rect x={b.x} y={0.5} width={9} height={H * 0.6} rx={1.5} fill={fill(b.midi, '#262a55')} />
          {byMidi.get(b.midi) && (
            <text x={b.x + 4.5} y={H * 0.6 - 4} text-anchor="middle" font-size={6.5} font-weight={800} fill="#11143a">
              {byMidi.get(b.midi)!.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
