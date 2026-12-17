import type { Chord } from '../theory/music';
import { BASS_STRINGS, bassLayout, primaryAttribute, type BassMarker } from '../theory/bass';

const LABEL = 22;
const NUT = 40;
const FRET_W = 22;
const TOP = 16;
const GAP = 26;
const FRETS = 12;

function stringY(string: number): number {
  return TOP + string * GAP;
}

function dotX(fret: number): number {
  if (fret === 0) return NUT - 12;
  return NUT + (fret - 0.5) * FRET_W;
}

const FILL: Record<BassMarker['role'], string> = {
  R: '#e2a23a',
  '5': '#8fd0c8',
  b5: '#e4b2a8',
  '8': 'none',
};

const INK: Record<BassMarker['role'], string> = {
  R: '#24180a',
  '5': '#10221f',
  b5: '#2a1614',
  '8': '#f3e2c2',
};

export function BassBoard({ chord, fit = false }: { chord: Chord; fit?: boolean }) {
  const layout = bassLayout(chord);
  const width = NUT + FRETS * FRET_W + 14;
  const height = TOP + 3 * GAP + 24;
  const primaries = layout.markers.filter((marker) => marker.primary);
  const box =
    primaries.length >= 2
      ? {
          x: Math.min(...primaries.map((marker) => dotX(marker.fret))) - 14,
          y: Math.min(...primaries.map((marker) => stringY(marker.string))) - 13,
          w:
            Math.max(...primaries.map((marker) => dotX(marker.fret))) -
            Math.min(...primaries.map((marker) => dotX(marker.fret))) +
            28,
          h:
            Math.max(...primaries.map((marker) => stringY(marker.string))) -
            Math.min(...primaries.map((marker) => stringY(marker.string))) +
            26,
        }
      : null;

  return (
    <div className={fit ? 'flex h-full min-h-0 flex-col' : undefined}>
      <div className={fit ? 'relative min-h-[5rem] flex-1 overflow-hidden' : undefined}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className={fit ? 'absolute inset-0 h-full w-full' : 'block h-auto w-full'}
        role="img"
        aria-label={`${chord.name} on bass, root fifth and octave`}
        data-testid="bass-board"
        data-primary={primaryAttribute(layout)}
        data-tones={chord.tonePcs.join(',')}
      >
        <rect x={NUT - 8} y={TOP - 12} width={FRETS * FRET_W + 16} height={3 * GAP + 24} rx="10" fill="#2a211b" />
        {Array.from({ length: FRETS + 1 }, (_, fret) => (
          <line
            key={fret}
            x1={NUT + fret * FRET_W}
            x2={NUT + fret * FRET_W}
            y1={TOP - 10}
            y2={stringY(3) + 10}
            stroke={fret === 0 ? '#f4efe6' : '#cfc4b6'}
            strokeWidth={fret === 0 ? 3 : 1.1}
          />
        ))}
        {BASS_STRINGS.map((string, index) => (
          <g key={string.name}>
            <line
              x1={LABEL}
              x2={NUT + FRETS * FRET_W}
              y1={stringY(index)}
              y2={stringY(index)}
              stroke="#f3ecdf"
              strokeWidth={2.1 - index * 0.28}
              strokeLinecap="round"
            />
            <text
              x="2"
              y={stringY(index)}
              fill="#c9bfb2"
              fontSize="11"
              fontFamily="Outfit Variable, sans-serif"
              dominantBaseline="central"
            >
              {string.name}
            </text>
          </g>
        ))}
        {[3, 5, 7, 9, 12].map((fret) =>
          fret === 12 ? (
            <g key={fret}>
              <circle cx={dotX(fret)} cy={stringY(1) + GAP / 2 - 5} r="2.2" fill="#efe8dc" opacity="0.45" />
              <circle cx={dotX(fret)} cy={stringY(1) + GAP / 2 + 5} r="2.2" fill="#efe8dc" opacity="0.45" />
            </g>
          ) : (
            <circle
              key={fret}
              cx={dotX(fret)}
              cy={stringY(1) + GAP / 2}
              r="2.3"
              fill="#efe8dc"
              opacity="0.4"
            />
          ),
        )}
        {box ? (
          <rect
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            rx="12"
            fill="rgba(226,162,58,0.08)"
            stroke="rgba(226,162,58,0.4)"
          />
        ) : null}
        {layout.markers
          .filter((marker) => !marker.primary)
          .map((marker) => (
            <circle
              key={`ghost-${marker.string}-${marker.fret}-${marker.role}`}
              cx={dotX(marker.fret)}
              cy={stringY(marker.string)}
              r="3.2"
              fill={marker.role === 'R' || marker.role === '8' ? '#e2a23a' : FILL[marker.role]}
              opacity="0.45"
            />
          ))}
        {layout.markers
          .filter((marker) => marker.primary)
          .map((marker) => {
            const label = marker.role === 'b5' ? '♭' : marker.role;
            return (
              <g key={`${marker.string}-${marker.fret}-${marker.role}`}>
                <circle
                  cx={dotX(marker.fret)}
                  cy={stringY(marker.string)}
                  r="8.2"
                  fill={FILL[marker.role]}
                  stroke={marker.role === '8' ? '#e2a23a' : 'none'}
                  strokeWidth={marker.role === '8' ? 1.7 : 0}
                />
                <text
                  x={dotX(marker.fret)}
                  y={stringY(marker.string)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="9"
                  fontWeight="700"
                  fill={INK[marker.role]}
                  fontFamily="Outfit Variable, sans-serif"
                >
                  {label}
                </text>
              </g>
            );
          })}
        {[3, 5, 7, 9, 12].map((fret) => (
          <text
            key={`n-${fret}`}
            x={dotX(fret)}
            y={height - 4}
            textAnchor="middle"
            fill="#a3988c"
            fontSize="8"
            fontFamily="Outfit Variable, sans-serif"
          >
            {fret}
          </text>
        ))}
      </svg>
      </div>
      <div className="mt-2 flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-mist">
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-amber" /> Root
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full border border-amber" /> Octave
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className={chord.quality === 'dim' ? 'h-2.5 w-2.5 rounded-full bg-rose' : 'h-2.5 w-2.5 rounded-full bg-foam'} />
          {chord.quality === 'dim' ? '♭5' : '5th'}
        </span>
      </div>
      {fit ? null : <p className="mt-2 text-center text-[13px] leading-snug text-mist">{layout.blurb}</p>}
    </div>
  );
}
