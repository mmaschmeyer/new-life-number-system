import { keyboardAdvice, NOTE_PC, type Chord } from '../theory/music';

const WHITE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const WHITE_PC: Record<(typeof WHITE)[number], number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const BLACKS = [
  { after: 0, pc: 1 },
  { after: 1, pc: 3 },
  { after: 3, pc: 6 },
  { after: 4, pc: 8 },
  { after: 5, pc: 10 },
];

const WHITE_W = 22;
const WHITE_H = 92;
const BLACK_W = 13;
const BLACK_H = 56;

const ROLE_FILL = {
  root: '#e2a23a',
  third: '#8fd0c8',
  fifth: '#e7d3a1',
} as const;

type Role = keyof typeof ROLE_FILL;

function roleFor(pc: number, chord: Chord): Role | null {
  if (pc === chord.tonePcs[0]) return 'root';
  if (pc === chord.tonePcs[1]) return 'third';
  if (pc === chord.tonePcs[2]) return 'fifth';
  return null;
}

function spelled(pc: number, chord: Chord): string | null {
  return chord.tones.find((tone) => NOTE_PC[tone] === pc) ?? null;
}

export function Piano({ chord, fit = false }: { chord: Chord; fit?: boolean }) {
  const advice = keyboardAdvice(chord);
  const width = 15 * WHITE_W;
  const height = WHITE_H;
  const whites = Array.from({ length: 15 }, (_, index) => {
    const name = WHITE[index % 7];
    const pc = WHITE_PC[name];
    return { index, name, pc, role: roleFor(pc, chord), label: spelled(pc, chord) ?? name };
  });
  const blacks = [0, 1].flatMap((octave) =>
    BLACKS.map((black) => {
      const whiteIndex = octave * 7 + black.after;
      return {
        id: `${octave}-${black.pc}`,
        x: whiteIndex * WHITE_W + WHITE_W - BLACK_W / 2,
        pc: black.pc,
        role: roleFor(black.pc, chord),
        label: spelled(black.pc, chord),
      };
    }),
  );

  return (
    <div className={fit ? 'relative h-full min-h-[5rem]' : undefined}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className={fit ? 'absolute inset-0 h-full w-full' : 'block h-auto w-full'}
        role="img"
        aria-label={`${chord.name} on piano`}
        data-testid="piano-board"
        data-tones={chord.tonePcs.join(',')}
      >
        {whites.map((key) => (
          <g key={key.index}>
            <rect
              x={key.index * WHITE_W + 0.6}
              y="1"
              width={WHITE_W - 1.2}
              height={WHITE_H - 2}
              rx="3"
              fill={key.role ? ROLE_FILL[key.role] : '#f4f0e8'}
              stroke="#d5cec3"
            />
            {key.role ? (
              <text
                x={key.index * WHITE_W + WHITE_W / 2}
                y={WHITE_H - 14}
                textAnchor="middle"
                fontSize="10"
                fontFamily="Outfit Variable, sans-serif"
                fill="#24180a"
                fontWeight="700"
              >
                {key.label}
              </text>
            ) : null}
          </g>
        ))}
        {blacks.map((key) => (
          <g key={key.id}>
            <rect
              x={key.x}
              y="1"
              width={BLACK_W}
              height={BLACK_H}
              rx="2"
              fill={key.role ? ROLE_FILL[key.role] : '#141210'}
              stroke={key.role ? '#24180a' : '#000'}
              strokeWidth="0.6"
            />
            {key.role && key.label ? (
              <text
                x={key.x + BLACK_W / 2}
                y={BLACK_H - 8}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#24180a"
                fontFamily="Outfit Variable, sans-serif"
              >
                {key.label}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      {fit ? null : (
      <>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {advice.inversions.map((inversion) => (
          <div
            key={inversion.name}
            className={
              inversion.recommended
                ? 'rounded-2xl bg-amber/15 px-2 py-2 text-center ring-1 ring-amber/40'
                : 'rounded-2xl bg-black/25 px-2 py-2 text-center'
            }
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-dim">
              {inversion.name}
              {inversion.recommended ? ' · use' : ''}
            </div>
            <div className="mt-1 font-display text-[13px] leading-tight text-ivory">{inversion.notes}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[13px] leading-snug text-mist">{advice.tip}</p>
      </>
      )}
    </div>
  );
}
