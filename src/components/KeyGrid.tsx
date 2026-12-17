import { cx } from '../lib/cx';
import { useStore } from '../state/store';
import { KEYS, type KeyId } from '../theory/music';

export function KeyGrid({
  dense = false,
  compact = false,
  onPicked,
}: {
  dense?: boolean;
  compact?: boolean;
  onPicked?: (key: KeyId) => void;
}) {
  const { keyId, setKeyId } = useStore();

  return (
    <div
      className={cx(
        'grid',
        compact ? 'grid-cols-6 gap-2.5 p-5 sm:gap-3' : 'grid-cols-4 gap-3',
        !compact && !dense && 'p-1.5',
      )}
      role="radiogroup"
      aria-label="Key"
    >
      {KEYS.map((key) => {
        const active = key === keyId;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            data-testid={`key-${key}`}
            data-active={active ? 'true' : 'false'}
            onClick={() => {
              setKeyId(key);
              onPicked?.(key);
            }}
            className={cx(
              'font-display transition duration-150 active:scale-[0.98]',
              compact ? 'h-10 rounded-xl px-0 text-[15px]' : 'rounded-2xl',
              !compact && (dense ? 'min-h-11 text-lg' : 'min-h-[54px] text-[22px]'),
              active
                ? 'bg-amber text-[#24180a] shadow-[0_8px_18px_rgba(226,162,58,0.22)]'
                : 'bg-black/25 text-ivory',
            )}
          >
            {key}
          </button>
        );
      })}
    </div>
  );
}
