import { cx } from '../lib/cx';
import { panel, sectionLabel } from '../lib/ui';
import { useStore } from '../state/store';
import { getKeyChords, progressionLabel, PROGRESSIONS } from '../theory/music';
import { InstrumentPicker } from '../components/InstrumentPicker';
import { KeyGrid } from '../components/KeyGrid';
import { NumberGlyph } from '../components/NumberGlyph';

export function HomeTab() {
  const { keyId, degree, setDegree, setTab, loadProgression, clearProgression } = useStore();
  const chords = getKeyChords(keyId);

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3 md:px-5 md:pt-4">
      <InstrumentPicker />

      <section className={cx(panel, 'mt-4')} aria-label={`${keyId} major number system`} data-testid="home-chart">
        <KeyGrid compact />
        <div className="border-t border-white/10" role="group" aria-label="Nashville numbers">
          {chords.map((chord, index) => {
            const active = degree === index;
            const cue = chord.quality === 'dim' ? 'Dim' : chord.qualityLabel;
            return (
              <button
                key={chord.symbol}
                type="button"
                data-testid={`home-number-${index}`}
                onClick={() => {
                  setDegree(index);
                  clearProgression();
                  setTab('practice');
                }}
                className={cx(
                  'flex min-h-[52px] w-full items-center gap-3 px-3 text-left transition active:bg-white/5',
                  index > 0 && 'border-t border-white/10',
                  active && 'bg-amber/10 shadow-[inset_3px_0_0_var(--color-amber)]',
                )}
                aria-label={`${chord.symbol}, ${chord.name}, ${chord.qualityLabel}, open in Practice`}
                aria-pressed={active}
              >
                <span className="flex w-11 shrink-0 justify-center">
                  <NumberGlyph symbol={chord.symbol} quality={chord.quality} className="text-[26px]" />
                </span>
                <span data-testid={`snapshot-chord-${index}`} className="min-w-0 flex-1 font-display text-[22px] leading-none tracking-tight">
                  {chord.name}
                </span>
                <span className="w-14 shrink-0 text-right text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">
                  {cue}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5">
        <h2 className={sectionLabel}>Progressions</h2>
        <div className="grid grid-cols-2 gap-2">
          {PROGRESSIONS.map((progression) => (
            <button
              key={progression.id}
              type="button"
              data-testid={`progression-${progression.id}`}
              onClick={() => loadProgression(progression.id)}
              className={cx(panel, 'min-w-0 px-3 py-3 text-left transition active:scale-[0.99]')}
            >
              <span className="block truncate font-display text-[18px] leading-none tracking-tight">
                {progressionLabel(progression.degrees)}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
