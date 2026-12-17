import { useId } from 'react';
import type { Chord } from '../theory/music';
import { GUITAR_STRING_PC, barresOf, fretWindow, fretsAttribute, guitarShape } from '../theory/guitar';

const STRING_GAP = 16;
const FRET_GAP = 24;
const LEFT = 24;
const RIGHT = 12;
const MARKER = 22;
const BOTTOM = 18;
const STRING_WIDTH = [1.9, 1.55, 1.25, 1.05, 0.85, 0.7];

export function GuitarBoard({ chord, fit = false }: { chord: Chord; fit?: boolean }) {
  const rawId = useId();
  const gradientId = `wood-${rawId.replace(/:/g, '')}`;
  const shape = guitarShape(chord.pc, chord.quality);
  const frame = fretWindow(shape);
  const barres = barresOf(shape);
  const width = LEFT + 5 * STRING_GAP + RIGHT;
  const height = MARKER + frame.count * FRET_GAP + BOTTOM;
  const stringX = (string: number) => LEFT + string * STRING_GAP;
  const dotY = (fret: number) => {
    const space = fret - frame.start;
    return MARKER + space * FRET_GAP + FRET_GAP / 2;
  };

  return (
    <div className={fit ? 'flex h-full min-h-0 flex-col' : 'mx-auto w-full max-w-[230px]'}>
      <div className={fit ? 'relative min-h-[5rem] flex-1 overflow-hidden' : undefined}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className={fit ? 'absolute inset-0 h-full w-full' : 'block h-auto w-full'}
        role="img"
        aria-label={`${chord.name} guitar chord`}
        data-testid="guitar-board"
        data-frets={fretsAttribute(shape)}
        data-tones={chord.tonePcs.join(',')}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3c2e25" />
            <stop offset="1" stopColor="#221812" />
          </linearGradient>
        </defs>
        <rect
          x={LEFT - 11}
          y={MARKER}
          width={5 * STRING_GAP + 22}
          height={frame.count * FRET_GAP}
          rx="8"
          fill={`url(#${gradientId})`}
        />
        {frame.showNut ? (
          <rect x={stringX(0)} y={MARKER - 3} width={stringX(5) - stringX(0)} height="5" rx="1" fill="#f4efe6" />
        ) : null}
        {Array.from({ length: frame.count + 1 }, (_, index) => {
          if (frame.showNut && index === 0) return null;
          const y = MARKER + index * FRET_GAP;
          return (
            <line
              key={index}
              x1={LEFT - 11}
              x2={LEFT + 5 * STRING_GAP + 11}
              y1={y}
              y2={y}
              stroke="#d9cfc2"
              strokeWidth={index === 0 ? 2.4 : 1.2}
            />
          );
        })}
        {shape.frets.map((_, string) => (
          <line
            key={string}
            x1={stringX(string)}
            x2={stringX(string)}
            y1={MARKER}
            y2={MARKER + frame.count * FRET_GAP}
            stroke="#f3ecdf"
            strokeWidth={STRING_WIDTH[string]}
            strokeLinecap="round"
            opacity={0.9}
          />
        ))}
        {Array.from({ length: frame.count }, (_, space) => (
          <text
            key={space}
            x="8"
            y={MARKER + space * FRET_GAP + FRET_GAP / 2}
            fill="#a3988c"
            fontSize="8"
            fontFamily="Outfit Variable, sans-serif"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {frame.start + space}
          </text>
        ))}
        {barres.map((barre) => {
          const y = dotY(barre.fret);
          const x1 = stringX(barre.from) - 5;
          const x2 = stringX(barre.to) + 5;
          return (
            <rect
              key={`${barre.fret}-${barre.from}`}
              x={x1}
              y={y - 7}
              width={x2 - x1}
              height="14"
              rx="7"
              fill="#f4efe4"
              opacity="0.92"
            />
          );
        })}
        {shape.frets.map((fret, string) => {
          if (fret == null || fret === 0) return null;
          const isRoot = (GUITAR_STRING_PC[string] + fret) % 12 === chord.pc;
          const x = stringX(string);
          const y = dotY(fret);
          const finger = shape.fingers[string];
          return (
            <g key={string}>
              <circle cx={x} cy={y} r="7.4" fill={isRoot ? '#e2a23a' : '#f4efe4'} />
              {finger ? (
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="10"
                  fontWeight="700"
                  fill="#24180a"
                  fontFamily="Outfit Variable, sans-serif"
                >
                  {finger}
                </text>
              ) : null}
            </g>
          );
        })}
        {shape.frets.map((fret, string) => {
          const x = stringX(string);
          if (fret === 0) {
            const isRoot = GUITAR_STRING_PC[string] % 12 === chord.pc;
            return (
              <circle
                key={`open-${string}`}
                cx={x}
                cy="10"
                r="4.5"
                fill="none"
                stroke={isRoot ? '#e2a23a' : '#f4efe4'}
                strokeWidth="1.5"
              />
            );
          }
          if (fret == null) {
            return (
              <text
                key={`mute-${string}`}
                x={x}
                y="11"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#8d867c"
                fontSize="13"
                fontFamily="Outfit Variable, sans-serif"
              >
                ×
              </text>
            );
          }
          return null;
        })}
        {['E', 'A', 'D', 'G', 'B', 'e'].map((name, string) => (
          <text
            key={name}
            x={stringX(string)}
            y={height - 5}
            textAnchor="middle"
            fill="#a3988c"
            fontSize="8"
            fontFamily="Outfit Variable, sans-serif"
          >
            {name}
          </text>
        ))}
      </svg>
      </div>
      <div className="mt-1 flex shrink-0 items-center justify-center gap-4 text-[11px] text-mist">
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-amber" />
          Root
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-[#f4efe4]" />
          Chord tone
        </span>
      </div>
    </div>
  );
}
