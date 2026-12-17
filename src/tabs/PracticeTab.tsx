import { useState } from 'react';
import { cx } from '../lib/cx';
import { pagePad, panel } from '../lib/ui';
import { useStore } from '../state/store';
import {
  KEYS,
  PROGRESSIONS,
  SYMBOLS,
  getChord,
  signedOffsetLabel,
  transposeKey,
  transposeReadout,
} from '../theory/music';
import { Metronome } from '../components/Metronome';
import { NumberGlyph } from '../components/NumberGlyph';
import { StageCard } from '../components/InstrumentStage';

export function PracticeTab() {
  const store = useStore();
  const {
    instrument,
    degree,
    setDegree,
    hideNames,
    setHideNames,
    compare,
    soundingKey,
    offset,
    progressionId,
    progressionIndex,
    advanceProgression,
    clearProgression,
  } = store;
  const soundingChords = Array.from({ length: 7 }, (_, index) => getChord(soundingKey, index));
  const progression = PROGRESSIONS.find((item) => item.id === progressionId) ?? null;
  const badge = compare && offset !== 0 ? signedOffsetLabel(offset) : undefined;

  return (
    <div
      data-testid="practice-scroll"
      className={cx(
        pagePad,
        'flex h-full min-h-0 flex-1 flex-col gap-5 overflow-x-hidden overflow-y-auto md:grid md:grid-cols-[minmax(0,440px)_minmax(0,1fr)] md:items-start md:gap-6',
      )}
    >
      <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6">
      <KeyTransposeBar className="order-1 md:order-none" />

      <Metronome className="order-2 md:order-none" />

      <section
        data-testid="numbers-dock"
        className={cx(panel, 'order-4 shrink-0 p-5 md:order-none')}
      >
          {progression ? (
            <div className="mb-4 flex items-center gap-3">
              <button
                type="button"
                data-testid="prog-prev"
                aria-label="Previous chord in the progression"
                onClick={() => advanceProgression(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 text-lg"
              >
                ‹
              </button>
              <div className="flex min-w-0 flex-1 gap-2">
                {progression.degrees.map((step, index) => (
                  <button
                    key={`${progression.id}-${index}`}
                    type="button"
                    data-testid={`prog-step-${index}`}
                    onClick={() => setDegree(step)}
                    className={cx(
                      'min-h-11 flex-1 rounded-xl font-display text-sm',
                      progressionIndex === index ? 'bg-amber text-[#24180a]' : 'bg-black/30 text-mist',
                    )}
                  >
                    {SYMBOLS[step]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-testid="prog-next"
                aria-label="Next chord in the progression"
                onClick={() => advanceProgression(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 text-lg"
              >
                ›
              </button>
              <button
                type="button"
                data-testid="prog-clear"
                aria-label="Clear progression"
                onClick={clearProgression}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-mist"
              >
                ×
              </button>
            </div>
          ) : null}
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-dim">Numbers</span>
            <button
              type="button"
              role="switch"
              aria-checked={hideNames}
              data-testid="hide-names"
              onClick={() => setHideNames(!hideNames)}
              className="flex items-center gap-2 text-[12px] text-mist"
            >
              Hide names
              <span className={cx('flex h-5 w-9 rounded-full p-0.5 transition', hideNames ? 'bg-amber' : 'bg-white/15')}>
                <span className={cx('block h-4 w-4 rounded-full bg-ivory transition', hideNames && 'translate-x-4')} />
              </span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {soundingChords.slice(0, 4).map((chord) => (
              <PadButton key={chord.degree} chord={chord} active={degree === chord.degree} hideNames={hideNames} onPick={setDegree} />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {soundingChords.slice(4).map((chord) => (
              <PadButton key={chord.degree} chord={chord} active={degree === chord.degree} hideNames={hideNames} onPick={setDegree} />
            ))}
          </div>
        </section>
      </div>

      <div className="order-3 min-w-0 md:order-none">
        <StageCard
          chord={soundingChords[degree]}
          instrument={instrument}
          badge={badge}
          testId="stage"
        />
      </div>
    </div>
  );
}

function KeyTransposeBar({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { keyId, offset, compare, setCompare, stepOffset, selectTarget, resetTranspose, soundingKey } = useStore();
  const target = transposeKey(keyId, offset);

  return (
    <section data-testid="key-bar" className={cx(panel, 'shrink-0 p-5', className)}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          data-testid="step-down"
          aria-label="Down a semitone"
          onClick={() => stepOffset(-1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/30 font-display text-2xl leading-none"
        >
          −
        </button>
        <button
          type="button"
          data-testid="key-expand"
          aria-expanded={open}
          aria-controls="key-picker"
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-2 text-center"
        >
          <span data-testid="transpose-readout" className="min-w-0 whitespace-normal font-display text-[18px] leading-tight tracking-tight">
            {transposeReadout(keyId, offset)}
          </span>
          <span aria-hidden="true" className="shrink-0 text-[11px] text-dim">
            {open ? '▴' : '▾'}
          </span>
        </button>
        <button
          type="button"
          data-testid="step-up"
          aria-label="Up a semitone"
          onClick={() => stepOffset(1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/30 font-display text-2xl leading-none"
        >
          +
        </button>
      </div>
      {open ? (
        <div id="key-picker">
          <p className="mt-4 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-dim">
            Hearing {soundingKey}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-full bg-black/30 p-1.5" role="group" aria-label="Hearing">
            <button
              type="button"
              data-testid="hearing-base"
              aria-pressed={!compare}
              onClick={() => setCompare(false)}
              className={cx(
                'min-h-11 rounded-full px-2 text-sm font-medium',
                !compare ? 'bg-amber text-[#24180a]' : 'text-mist',
              )}
            >
              Base · {keyId}
            </button>
            <button
              type="button"
              data-testid="hearing-transposed"
              aria-pressed={compare}
              disabled={offset === 0}
              onClick={() => setCompare(true)}
              className={cx(
                'min-h-11 rounded-full px-2 text-sm font-medium disabled:opacity-40',
                compare ? 'bg-amber text-[#24180a]' : 'text-mist',
              )}
            >
              Transposed · {target}
            </button>
          </div>
          <div className="mt-4 grid grid-cols-6 gap-2">
            {KEYS.map((key) => {
              const hearing = key === soundingKey;
              const marked = key === target && offset !== 0 && !hearing;
              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`target-${key}`}
                  onClick={() => selectTarget(key)}
                  className={cx(
                    'h-10 rounded-full font-display text-[13px]',
                    hearing ? 'bg-amber text-[#24180a]' : marked ? 'border border-amber text-amber' : 'bg-black/25 text-mist',
                  )}
                >
                  {key}
                </button>
              );
            })}
          </div>
          {offset !== 0 ? (
            <button
              type="button"
              onClick={resetTranspose}
              className="mt-4 text-xs font-medium text-mist underline-offset-2 hover:underline"
            >
              Reset to {keyId}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function PadButton({
  chord,
  active,
  hideNames,
  onPick,
}: {
  chord: ReturnType<typeof getChord>;
  active: boolean;
  hideNames: boolean;
  onPick: (degree: number) => void;
}) {
  return (
    <button
      type="button"
      data-testid={`pad-${chord.degree}`}
      aria-pressed={active}
      aria-label={hideNames ? chord.symbol : `${chord.symbol}, ${chord.name}`}
      onClick={() => onPick(chord.degree)}
      className={cx(
        'flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border px-1 transition active:scale-[0.98]',
        active
          ? 'border-amber bg-amber text-[#24180a] shadow-[0_8px_20px_rgba(226,162,58,0.24)]'
          : 'border-white/10 bg-panel text-ivory',
      )}
    >
      <NumberGlyph symbol={chord.symbol} quality={chord.quality} active={active} className="text-[26px]" />
      <span
        data-testid={`pad-name-${chord.degree}`}
        className={cx('mt-1 h-3 text-[10px] leading-none', active ? 'text-[#24180a]/70' : 'text-mist', hideNames && 'invisible')}
      >
        {chord.name}
      </span>
    </button>
  );
}
