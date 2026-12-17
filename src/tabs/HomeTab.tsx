import { cx } from '../lib/cx';
import { panel, sectionLabel } from '../lib/ui';
import { useStore } from '../state/store';
import { getChord, getKeyChords, progressionLabel, PROGRESSIONS, spell } from '../theory/music';
import { InstrumentPicker } from '../components/InstrumentPicker';
import { KeyGrid } from '../components/KeyGrid';
import { NumberGlyph } from '../components/NumberGlyph';

export function HomeTab() {
  const { keyId, degree, setDegree, setTab, loadProgression } = useStore();
  const chords = getKeyChords(keyId);
  const relative = getChord(keyId, 5);

  return (
    <div className="px-4 pb-8 pt-4 md:grid md:grid-cols-2 md:items-start md:gap-6 md:px-5">
      <div>
        <section>
          <h2 className={sectionLabel}>Instrument</h2>
          <InstrumentPicker />
        </section>
        <section className="mt-7">
          <h2 className={sectionLabel}>Key</h2>
          <div className={panel}>
            <KeyGrid />
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 px-4 py-3.5">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">Tonal center</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span data-testid="tonal-center" className="font-display text-[28px] leading-none">
                    {keyId}
                  </span>
                  <span className="text-sm text-mist">major</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">Relative minor</div>
                <div className="mt-1 flex items-baseline justify-end gap-1.5">
                  <span data-testid="relative-minor" className="font-display text-[28px] leading-none text-foam">
                    {relative.name}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-dim">6m</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div className="mt-7 md:mt-0">
        <section>
          <h2 className={sectionLabel}>In this key</h2>
          <div className={cx(panel, 'grid grid-cols-7 overflow-hidden')}>
            {chords.map((chord, index) => (
              <button
                key={chord.symbol}
                type="button"
                onClick={() => {
                  setDegree(index);
                  setTab('learn');
                }}
                className={cx(
                  'flex flex-col items-center px-0.5 py-3 transition active:bg-white/5',
                  index > 0 && 'border-l border-white/10',
                  degree === index && 'bg-amber/10',
                )}
                aria-label={`${chord.symbol}, ${chord.name}, open in Learn`}
              >
                <NumberGlyph symbol={chord.symbol} quality={chord.quality} className="text-[18px]" />
                <span data-testid={`snapshot-chord-${index}`} className="mt-1 whitespace-nowrap text-[9px] leading-none tracking-tight text-mist">
                  {chord.name}
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="mt-7">
          <h2 className={sectionLabel}>Progressions</h2>
          <div className="space-y-2">
            {PROGRESSIONS.map((progression) => (
              <button
                key={progression.id}
                type="button"
                data-testid={`progression-${progression.id}`}
                onClick={() => loadProgression(progression.id)}
                className={cx(panel, 'w-full px-4 py-3 text-left transition active:scale-[0.99]')}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-[22px] leading-none tracking-tight">
                    {progressionLabel(progression.degrees)}
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber">
                    Practice
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-mist">
                  {progression.degrees.map((step, index) => {
                    const chord = chords[step];
                    return (
                      <span key={`${progression.id}-${index}`} className={chord.quality === 'min' ? 'text-foam' : chord.quality === 'dim' ? 'text-rose' : undefined}>
                        {spell(chord.root)}
                        {chord.suffix}
                      </span>
                    );
                  })}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
