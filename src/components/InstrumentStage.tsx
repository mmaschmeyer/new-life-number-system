import { cx } from '../lib/cx';
import { panel } from '../lib/ui';
import { capoTip, toneSlots, type Chord } from '../theory/music';
import type { Instrument } from '../types';
import { BassBoard } from './BassBoard';
import { DrumGrid } from './DrumGrid';
import { GuitarBoard } from './GuitarBoard';
import { NumberGlyph } from './NumberGlyph';
import { Piano } from './Piano';

export function InstrumentVisual({
  chord,
  instrument,
  fit = false,
}: {
  chord: Chord;
  instrument: Instrument;
  fit?: boolean;
}) {
  const capo = instrument === 'guitar' ? capoTip(chord.keyId, chord.degree) : null;

  return (
    <div className={fit ? 'flex h-full min-h-0 flex-col' : undefined}>
      <div className={fit ? 'relative min-h-0 flex-1' : undefined}>
        <div className={fit ? 'absolute inset-0 overflow-auto' : undefined}>
        {instrument === 'guitar' ? <GuitarBoard chord={chord} fit={fit} /> : null}
        {instrument === 'bass' ? <BassBoard chord={chord} /> : null}
        {instrument === 'keys' ? <Piano chord={chord} /> : null}
        {instrument === 'drums' ? <DrumGrid chord={chord} /> : null}
        </div>
      </div>
      {capo ? (
        <p className="mt-2 shrink-0 rounded-2xl bg-amber/10 px-3 py-2 text-[12.5px] leading-snug text-ivory">
          <span className="font-semibold text-amber">Capo {capo.capo}</span>
          <span className="text-mist"> · {capo.text.replace(/^Capo \d+, /, '')}</span>
        </p>
      ) : null}
    </div>
  );
}

export function StageCard({
  chord,
  instrument,
  badge,
  testId,
  dense = false,
  className,
}: {
  chord: Chord;
  instrument: Instrument;
  badge?: string;
  testId?: string;
  dense?: boolean;
  className?: string;
}) {
  return (
    <section
      data-testid={testId}
      data-hearing={chord.keyId}
      className={cx(panel, dense ? 'flex h-full min-h-0 flex-col px-3 py-2.5' : 'p-4', className)}
    >
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <NumberGlyph symbol={chord.symbol} quality={chord.quality} className={dense ? 'text-[32px]' : 'text-[42px]'} />
            <span data-testid="stage-chord" className={cx('font-display leading-none', dense ? 'text-[28px]' : 'text-[34px]')}>
              {chord.name}
            </span>
            {chord.alias ? (
              <span data-testid="stage-alias" className="text-sm text-mist">
                = {chord.alias}
                {chord.suffix}
              </span>
            ) : null}
          </div>
          <p className={cx('text-mist', dense ? 'mt-0.5 text-[12px]' : 'mt-1 text-[13px]')}>
            <span data-testid="stage-quality">{chord.qualityLabel}</span>
            <span> · </span>
            <span data-testid="stage-degree">{chord.degreeLabel}</span>
            {dense
              ? toneSlots(chord).map((slot) => (
                  <span key={slot.label}>
                    <span className="text-dim"> · </span>
                    <span className="text-dim">{slot.label}</span> {slot.note}
                  </span>
                ))
              : null}
          </p>
        </div>
        {badge ? (
          <span className="shrink-0 rounded-full bg-amber/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber">
            {badge}
          </span>
        ) : null}
      </div>
      {dense ? null : (
        <div className="mt-3 grid shrink-0 grid-cols-3 gap-2">
          {toneSlots(chord).map((slot) => (
            <div key={slot.label} className="rounded-2xl bg-black/30 px-2 py-2 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-dim">
                {slot.label}
                {slot.sub ? <span className="font-medium normal-case tracking-normal text-mist"> · {slot.sub}</span> : null}
              </div>
              <div className="mt-1 font-display text-lg leading-none">{slot.note}</div>
            </div>
          ))}
        </div>
      )}
      <div
        key={`${instrument}-${chord.keyId}-${chord.degree}`}
        className={cx('animate-swap', dense ? 'mt-1.5 min-h-0 flex-1' : 'mt-4')}
      >
        <InstrumentVisual chord={chord} instrument={instrument} fit={dense} />
      </div>
    </section>
  );
}
