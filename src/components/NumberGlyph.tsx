import { cx } from '../lib/cx';
import type { Quality } from '../theory/music';

export function NumberGlyph({
  symbol,
  quality,
  active = false,
  className,
}: {
  symbol: string;
  quality: Quality;
  active?: boolean;
  className?: string;
}) {
  const suffix = symbol.endsWith('°') ? '°' : symbol.endsWith('m') ? 'm' : '';
  const body = suffix ? symbol.slice(0, -suffix.length) : symbol;
  const tone = active ? '' : quality === 'min' ? 'text-foam' : quality === 'dim' ? 'text-rose' : 'text-ivory';

  return (
    <span className={cx('font-display leading-none', tone, className)}>
      {body}
      {suffix ? <span className="relative -top-[0.28em] text-[0.58em]">{suffix}</span> : null}
    </span>
  );
}
