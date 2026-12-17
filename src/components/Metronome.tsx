import { cx } from '../lib/cx';
import { panel } from '../lib/ui';
import { useMetronome } from '../hooks/useMetronome';
import { BPM_MAX, BPM_MIN, TIME_SIGNATURES } from '../lib/metronome';

function BeatDots({ count, beat, pulse }: { count: number; beat: number; pulse: number }) {
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center gap-3" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const current = beat === index;
        const accent = index === 0;
        return (
          <span
            key={current ? `${index}-${pulse}` : `rest-${index}`}
            data-testid={`beat-dot-${index}`}
            data-current={current ? 'true' : 'false'}
            data-accent={accent ? 'true' : 'false'}
            className={cx(
              'shrink-0 rounded-full',
              current && 'animate-metro',
              accent ? 'bg-amber' : current ? 'bg-ivory' : 'bg-white/20',
              current ? 'h-3.5 w-3.5' : accent ? 'h-3 w-3' : 'h-2.5 w-2.5',
              current && accent && 'shadow-[0_0_12px_rgba(226,162,58,0.85)]',
            )}
          />
        );
      })}
    </div>
  );
}

export function Metronome({ className }: { className?: string }) {
  const metro = useMetronome();

  return (
    <section
      data-testid="metronome"
      data-playing={metro.playing ? 'true' : 'false'}
      aria-label="Metronome"
      className={cx(panel, 'shrink-0 p-5', className)}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 shrink-0">
            <div data-testid="metro-bpm" className="font-display text-[40px] leading-none tabular-nums">
              {metro.bpm}
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">BPM</div>
          </div>
          <div className="flex shrink-0 gap-2" role="radiogroup" aria-label="Time signature">
            {TIME_SIGNATURES.map((item) => {
              const active = metro.signature === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`metro-${item.id.replace('/', '')}`}
                  onClick={() => metro.setSignature(item.id)}
                  className={cx(
                    'h-10 rounded-full px-3 text-sm font-semibold tabular-nums',
                    active ? 'bg-amber text-[#24180a]' : 'bg-black/30 text-mist',
                  )}
                >
                  {item.id}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="metro-down"
            aria-label="Slower"
            disabled={metro.bpm <= BPM_MIN}
            onClick={() => metro.setBpm(metro.bpm - 1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/30 font-display text-2xl leading-none disabled:opacity-30"
          >
            −
          </button>
          <input
            type="range"
            min={BPM_MIN}
            max={BPM_MAX}
            step={1}
            value={metro.bpm}
            aria-label="Tempo"
            data-testid="metro-slider"
            onChange={(event) => metro.setBpm(Number(event.target.value))}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-amber"
          />
          <button
            type="button"
            data-testid="metro-up"
            aria-label="Faster"
            disabled={metro.bpm >= BPM_MAX}
            onClick={() => metro.setBpm(metro.bpm + 1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/30 font-display text-2xl leading-none disabled:opacity-30"
          >
            +
          </button>
          <button
            type="button"
            data-testid="metro-tap"
            onClick={metro.tap}
            className="flex h-11 shrink-0 items-center justify-center rounded-full border border-white/10 px-4 text-sm font-medium"
          >
            Tap
          </button>
        </div>
        <div className="flex items-center gap-3">
          <BeatDots count={metro.beats} beat={metro.beat} pulse={metro.pulse} />
          <button
            type="button"
            data-testid="metro-toggle"
            aria-pressed={metro.playing}
            aria-label={metro.playing ? 'Stop metronome' : 'Start metronome'}
            onClick={() => {
              // Same turn as the tap: unlock iOS playback audio and schedule beat 1 now.
              metro.toggle();
            }}
            className={cx(
              'flex h-11 min-w-[4.75rem] shrink-0 items-center justify-center rounded-full px-5 text-sm font-semibold',
              metro.playing ? 'bg-white/10 text-ivory' : 'bg-amber text-[#24180a]',
            )}
          >
            {metro.playing ? 'Stop' : 'Play'}
          </button>
        </div>
      </div>
    </section>
  );
}
