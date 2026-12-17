import { cx } from '../lib/cx';
import { useStore } from '../state/store';
import { INSTRUMENTS, type Instrument } from '../types';
import { InstrumentIcon } from './icons';

export function InstrumentPicker({
  dense = false,
  onPicked,
}: {
  dense?: boolean;
  onPicked?: (instrument: Instrument) => void;
}) {
  const { instrument, setInstrument } = useStore();

  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Instrument">
      {INSTRUMENTS.map((item) => {
        const active = instrument === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={active}
            data-testid={`instrument-${item.id}`}
            data-active={active ? 'true' : 'false'}
            onClick={() => {
              setInstrument(item.id);
              onPicked?.(item.id);
            }}
            className={cx(
              'flex flex-col items-center justify-center gap-1.5 rounded-[20px] border transition duration-150 active:scale-[0.98]',
              dense ? 'min-h-[72px]' : 'min-h-[80px]',
              active
                ? 'border-amber bg-amber text-[#24180a] shadow-[0_10px_26px_rgba(226,162,58,0.24)]'
                : 'border-white/10 bg-panel text-mist',
            )}
          >
            <InstrumentIcon id={item.id} className={dense ? 'h-6 w-6' : 'h-7 w-7'} />
            <span className={cx('text-[13px] font-medium tracking-tight', active ? 'text-[#24180a]' : 'text-ivory')}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
