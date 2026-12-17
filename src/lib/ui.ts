export const panel =
  'rounded-[22px] border border-white/10 bg-panel shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]';

export const sectionLabel =
  'mb-4 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-dim';

/** 20px page inset on phones, 32px from the sm breakpoint. */
export const pagePad = 'px-5 py-5 sm:px-8 sm:py-8';

export function asset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
