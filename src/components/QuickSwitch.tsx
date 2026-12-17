import { useEffect, useRef, useState } from 'react';
import { cx } from '../lib/cx';
import { useStore } from '../state/store';
import { INSTRUMENTS } from '../types';
import { InstrumentPicker } from './InstrumentPicker';
import { KeyGrid } from './KeyGrid';
import { InstrumentIcon } from './icons';

export function QuickSwitch({ suspended = false, onOpen }: { suspended?: boolean; onOpen?: () => void }) {
  const { instrument, keyId } = useStore();
  const [open, setOpen] = useState<'instrument' | 'key' | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const label = INSTRUMENTS.find((item) => item.id === instrument)?.label ?? 'Guitar';

  useEffect(() => {
    if (suspended) setOpen(null);
  }, [suspended]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative px-5 pb-4 md:flex md:justify-end md:px-8">
      <div className="flex gap-2 md:w-auto">
        <button
          type="button"
          data-testid="quick-instrument"
          aria-expanded={open === 'instrument'}
          onClick={() => {
            onOpen?.();
            setOpen((current) => (current === 'instrument' ? null : 'instrument'));
          }}
          className="flex min-h-11 flex-1 items-center gap-2 rounded-full border border-white/10 bg-panel px-3 text-left md:max-w-52 md:flex-none"
        >
          <InstrumentIcon id={instrument} className="h-4 w-4 text-amber" />
          <span className="text-sm font-medium">{label}</span>
        </button>
        <button
          type="button"
          data-testid="quick-key"
          aria-expanded={open === 'key'}
          onClick={() => {
            onOpen?.();
            setOpen((current) => (current === 'key' ? null : 'key'));
          }}
          className="flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-panel px-3.5"
        >
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">Key</span>
          <span className="font-display text-xl leading-none">{keyId}</span>
        </button>
      </div>
      {open ? (
        <div
          className={cx(
            'absolute inset-x-0 top-full z-50 mt-1 rounded-[22px] border border-white/10 bg-[#14120f] p-2 shadow-[0_18px_50px_rgba(0,0,0,0.45)] md:left-auto md:w-[400px]',
          )}
        >
          {open === 'instrument' ? (
            <InstrumentPicker dense onPicked={() => setOpen(null)} />
          ) : (
            <KeyGrid dense onPicked={() => setOpen(null)} />
          )}
        </div>
      ) : null}
    </div>
  );
}
