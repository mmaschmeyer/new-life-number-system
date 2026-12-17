import { cx } from '../lib/cx';
import { panel } from '../lib/ui';
import { useDesktop } from '../hooks/useDesktop';
import { useStore } from '../state/store';
import { getKeyChords, spell } from '../theory/music';
import { InstrumentVisual, StageCard } from '../components/InstrumentStage';
import { NumberGlyph } from '../components/NumberGlyph';

export function LearnTab() {
  const desktop = useDesktop();
  const { keyId, instrument, degree, setDegree } = useStore();
  const chords = getKeyChords(keyId);
  const selected = chords[degree];

  return (
    <div className="flex flex-col gap-4 px-5 pb-[max(2.25rem,env(safe-area-inset-bottom))] pt-5 md:grid md:grid-cols-[minmax(0,400px)_minmax(0,1fr)] md:items-start md:gap-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4">
        {chords.map((chord, index) => {
          const active = degree === index;
          return (
            <div
              key={chord.symbol}
              data-learn-row
              className={cx(panel, 'scroll-mt-3 overflow-hidden', active && 'ring-1 ring-amber/50')}
            >
              <button
                type="button"
                data-testid={`degree-${index}`}
                aria-pressed={active}
                onClick={(event) => {
                  setDegree(index);
                  if (!desktop) {
                    event.currentTarget.closest('[data-learn-row]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="flex w-full items-center gap-3 px-4 py-4 text-left"
              >
                <span
                  className={cx(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
                    active ? 'bg-amber' : 'bg-black/30',
                  )}
                >
                  <NumberGlyph symbol={chord.symbol} quality={chord.quality} active={active} className="text-[22px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span data-testid={`learn-chord-${index}`} className="font-display text-[26px] leading-none">
                      {chord.name}
                    </span>
                    {chord.alias ? (
                      <span data-testid={`learn-alias-${index}`} className="text-xs text-mist">
                        = {chord.alias}
                        {chord.suffix}
                      </span>
                    ) : null}
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-dim">{chord.qualityLabel}</span>
                  </span>
                  <span className="mt-1 block text-[13px] text-mist">{chord.degreeLabel}</span>
                  <span className="mt-0.5 block text-xs text-dim">{chord.tones.map((tone) => spell(tone)).join(' · ')}</span>
                </span>
              </button>
              {active && !desktop ? (
                <div className="border-t border-white/10 px-4 py-4">
                  <InstrumentVisual chord={chord} instrument={instrument} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {desktop ? (
        <StageCard chord={selected} instrument={instrument} className="sticky top-32" />
      ) : null}
    </div>
  );
}
