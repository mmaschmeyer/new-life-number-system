import { cx } from '../lib/cx';
import { WORSHIP_ARC, grooveFor, type Hit } from '../theory/drums';
import type { Chord } from '../theory/music';

const VOICES = [
  { key: 'kick', label: 'Kick' },
  { key: 'snare', label: 'Snare' },
  { key: 'hat', label: 'Hat' },
  { key: 'ride', label: 'Ride' },
] as const;

function HitMark({ kind }: { kind: Hit }) {
  if (kind === 'off') return <span className="block h-1.5 w-1.5 rounded-full bg-white/10" />;
  if (kind === 'soft') return <span className="block h-1.5 w-1.5 rounded-full bg-ivory/35" />;
  if (kind === 'open') return <span className="block h-2.5 w-2.5 rounded-full border border-amber" />;
  if (kind === 'accent') return <span className="block h-3 w-3 rounded-full bg-amber shadow-[0_0_10px_rgba(226,162,58,0.65)]" />;
  return <span className="block h-2.5 w-2.5 rounded-full bg-ivory/80" />;
}

export function DrumGrid({ chord }: { chord: Chord }) {
  const groove = grooveFor(chord.degree);

  return (
    <div data-testid="drum-grid" data-energy={groove.energy}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 data-testid="groove-title" className="font-display text-[26px] leading-none">
            {groove.title}
          </h3>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-dim">4/4 · one bar</p>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl leading-none text-amber">{groove.energy}</div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-dim">Energy</div>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-amber" style={{ width: `${groove.energy}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {WORSHIP_ARC.map((item) => (
          <div
            key={item.zone}
              className={cx(
                'whitespace-nowrap rounded-full px-1 py-1 text-center text-[8px] font-semibold uppercase tracking-tight',
                groove.zone === item.zone ? 'bg-amber text-[#24180a]' : 'bg-white/5 text-dim',
              )}
          >
            {item.label}
          </div>
        ))}
      </div>
      <div className="mt-4">
        <div className="mb-1 ml-12 grid grid-cols-4 gap-1.5 text-center text-[8px] uppercase tracking-wide text-dim">
          {[1, 2, 3, 4].map((beat) => (
            <div key={beat} className="grid grid-cols-4">
              <span className="text-mist">{beat}</span>
              <span>e</span>
              <span>&</span>
              <span>a</span>
            </div>
          ))}
        </div>
        {VOICES.map((voice) => {
          const steps = groove[voice.key];
          return (
            <div key={voice.key} className="mt-1 flex items-center gap-2">
              <div className="w-10 text-[10px] font-semibold uppercase tracking-[0.12em] text-mist">{voice.label}</div>
              <div className="grid flex-1 grid-cols-4 gap-1.5">
                {[0, 1, 2, 3].map((beat) => (
                  <div key={beat} className="grid grid-cols-4 rounded-md bg-black/25 py-1">
                    {steps.slice(beat * 4, beat * 4 + 4).map((hit, index) => (
                      <div key={index} className="flex h-5 items-center justify-center">
                        <HitMark kind={hit} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p data-testid="groove-feel" className="mt-3 text-[13.5px] leading-relaxed text-pretty text-mist">
        {groove.feel}
      </p>
    </div>
  );
}
