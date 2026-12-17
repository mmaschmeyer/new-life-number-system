export const INSTRUMENTS = [
  { id: 'guitar', label: 'Guitar' },
  { id: 'bass', label: 'Bass' },
  { id: 'keys', label: 'Keys' },
  { id: 'drums', label: 'Drums' },
] as const;

export type Instrument = (typeof INSTRUMENTS)[number]['id'];

/**
 * Tabs rendered in the bottom bar.
 * A later Notes release adds `{ id: 'notes', label: 'Notes' }` here and a panel
 * in App. No placeholder tab is rendered before that exists.
 */
export const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
  { id: 'practice', label: 'Practice' },
] as const;

export type TabId = (typeof TABS)[number]['id'];
