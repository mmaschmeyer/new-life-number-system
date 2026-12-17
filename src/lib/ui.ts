export const panel =
  'rounded-[22px] border border-white/10 bg-panel shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]';

export const sectionLabel =
  'mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-dim';

export function asset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
