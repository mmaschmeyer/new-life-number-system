export const INSTRUMENTS = [
  { id: 'guitar', label: 'Guitar' },
  { id: 'bass', label: 'Bass' },
  { id: 'keys', label: 'Keys' },
] as const;

export type Instrument = (typeof INSTRUMENTS)[number]['id'];

/** Stored instrument values from older visits, including removed ones, fall back to guitar. */
export function resolveInstrument(value: unknown): Instrument {
  if (typeof value === 'string' && INSTRUMENTS.some((item) => item.id === value)) {
    return value as Instrument;
  }
  return 'guitar';
}

/**
 * Pages listed in the header menu.
 * A later Notes release adds `{ id: 'notes', label: 'Notes' }` here and a panel
 * in App. No placeholder item is rendered before that exists.
 */
export const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
  { id: 'practice', label: 'Practice' },
] as const;

export type TabId = (typeof TABS)[number]['id'];
