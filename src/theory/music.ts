export const KEYS = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

export type KeyId = (typeof KEYS)[number];

export const SYMBOLS = ['1', '2m', '3m', '4', '5', '6m', '7°'] as const;

export const DEGREE_LABELS = [
  '1st / Tonic',
  '2nd / Supertonic',
  '3rd / Mediant',
  '4th / Subdominant',
  '5th / Dominant',
  '6th / Submediant',
  '7th / Leading Tone',
] as const;

const QUALITIES = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'] as const;

export type Quality = (typeof QUALITIES)[number];

export const QUALITY_LABEL: Record<Quality, 'Major' | 'Minor' | 'Diminished'> = {
  maj: 'Major',
  min: 'Minor',
  dim: 'Diminished',
};

/** Major scales spelled the way a worship chart would write them. Index is scale degree. */
const SCALES: Record<KeyId, readonly string[]> = {
  C: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  Db: ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'],
  D: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
  Eb: ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'],
  E: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  F: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'],
  Gb: ['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F'],
  G: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
  Ab: ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'],
  A: ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'],
  Bb: ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'],
  B: ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'],
};

export const NOTE_PC: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  'E#': 5,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
};

/** Awkward spellings shown with the note a player would actually grab. */
const ENHARMONIC: Record<string, string> = {
  Cb: 'B',
  Fb: 'E',
  'B#': 'C',
  'E#': 'F',
};

export type Chord = {
  keyId: KeyId;
  degree: number;
  symbol: string;
  root: string;
  suffix: '' | 'm' | '°';
  name: string;
  alias: string | null;
  quality: Quality;
  qualityLabel: 'Major' | 'Minor' | 'Diminished';
  degreeLabel: string;
  tones: [string, string, string];
  tonePcs: [number, number, number];
  pc: number;
};

export function keyPc(key: KeyId): number {
  return KEYS.indexOf(key);
}

export function transposeKey(key: KeyId, semitones: number): KeyId {
  const steps = ((semitones % 12) + 12) % 12;
  return KEYS[(keyPc(key) + steps) % 12];
}

export function signedOffsetLabel(offset: number): string {
  if (offset > 0) return `+${offset}`;
  return `${offset}`;
}

export function transposeReadout(base: KeyId, offset: number): string {
  if (offset === 0) return `Key of ${base}`;
  const target = transposeKey(base, offset);
  return `Key of ${base} → Key of ${target} (${signedOffsetLabel(offset)})`;
}

export function spell(note: string): string {
  const alias = ENHARMONIC[note];
  return alias ? `${note} (${alias})` : note;
}

function suffixFor(quality: Quality): '' | 'm' | '°' {
  if (quality === 'min') return 'm';
  if (quality === 'dim') return '°';
  return '';
}

export function getChord(key: KeyId, degree: number): Chord {
  const scale = SCALES[key];
  const quality = QUALITIES[degree];
  const root = scale[degree];
  const third = scale[(degree + 2) % 7];
  const fifth = scale[(degree + 4) % 7];
  const suffix = suffixFor(quality);
  const alias = ENHARMONIC[root] ?? null;
  const tones: [string, string, string] = [root, third, fifth];
  return {
    keyId: key,
    degree,
    symbol: SYMBOLS[degree],
    root,
    suffix,
    name: `${root}${suffix}`,
    alias,
    quality,
    qualityLabel: QUALITY_LABEL[quality],
    degreeLabel: DEGREE_LABELS[degree],
    tones,
    tonePcs: tones.map((note) => NOTE_PC[note]) as [number, number, number],
    pc: NOTE_PC[root],
  };
}

export function getKeyChords(key: KeyId): Chord[] {
  return SYMBOLS.map((_, degree) => getChord(key, degree));
}

export type ToneSlot = { label: string; sub?: string; note: string };

export function toneSlots(chord: Chord): ToneSlot[] {
  const subs: (string | undefined)[] =
    chord.quality === 'min'
      ? [undefined, 'minor', undefined]
      : chord.quality === 'dim'
        ? [undefined, 'minor', 'dim']
        : [undefined, undefined, undefined];
  return (['Root', '3rd', '5th'] as const).map((label, index) => ({
    label,
    sub: subs[index],
    note: spell(chord.tones[index]),
  }));
}

export type KeyboardAdvice = {
  inversions: { name: string; notes: string; recommended: boolean }[];
  tip: string;
};

export function keyboardAdvice(chord: Chord): KeyboardAdvice {
  const [root, third, fifth] = chord.tones.map(spell);
  const recommended = [0, 1, 0, 2, 0, 1, 0][chord.degree];
  const inversions = [
    { name: 'Root', notes: `${root}   ${third}   ${fifth}` },
    { name: '1st', notes: `${third}   ${fifth}   ${root}` },
    { name: '2nd', notes: `${fifth}   ${root}   ${third}` },
  ].map((inversion, index) => ({ ...inversion, recommended: index === recommended }));

  const tips = [
    `Left hand on ${root}. Right hand plays ${third} and ${fifth}.`,
    `1st inversion moves in smaller steps: ${third} under ${fifth}, with ${root} on top.`,
    `Stay close to wherever you voiced the 1. ${root}, ${third}, ${fifth} is color, not a jump.`,
    `2nd inversion opens the lift — put ${fifth} on the bottom of the right hand.`,
    `Keep ${third} on top. It is the leading tone, and it wants ${chord.keyId}.`,
    `1st inversion, ${third} ${fifth} ${root}, stays out of the way of a low vocal.`,
    `Voice ${root} ${third} ${fifth} thin and short, then resolve ${spell(chord.root)} up to ${chord.keyId}.`,
  ];

  return { inversions, tip: tips[chord.degree] };
}

const SHAPE_KEYS: { id: KeyId; preference: number }[] = [
  { id: 'G', preference: 0 },
  { id: 'D', preference: 1 },
  { id: 'C', preference: 2 },
  { id: 'A', preference: 3 },
  { id: 'E', preference: 4 },
];

export type CapoTip = {
  capo: number;
  shapeKey: KeyId;
  text: string;
};

export function capoTip(key: KeyId, degree: number): CapoTip | null {
  if (SHAPE_KEYS.some((shape) => shape.id === key)) return null;

  let best: { capo: number; shapeKey: KeyId; score: number } | null = null;
  for (const shape of SHAPE_KEYS) {
    const capo = (keyPc(key) - keyPc(shape.id) + 12) % 12;
    if (capo < 1 || capo > 5) continue;
    const score = capo * 10 + shape.preference;
    if (!best || score < best.score) best = { capo, shapeKey: shape.id, score };
  }
  if (!best) return null;

  const sounding = getChord(key, degree);
  const shapeChord = getChord(best.shapeKey, degree);
  const soundingName = sounding.alias
    ? `${sounding.name} (= ${sounding.alias}${sounding.suffix})`
    : sounding.name;
  const article = /^[AEIOU]/i.test(shapeChord.name) ? 'an' : 'a';
  return {
    capo: best.capo,
    shapeKey: best.shapeKey,
    text: `Capo ${best.capo}, think in ${best.shapeKey}. This ${sounding.symbol} is ${article} ${shapeChord.name} shape and sounds ${soundingName}.`,
  };
}

export const PROGRESSIONS: { id: string; degrees: number[] }[] = [
  { id: 'canon', degrees: [0, 4, 5, 3] },
  { id: 'lift', degrees: [3, 0, 4, 5] },
  { id: 'six', degrees: [5, 3, 0, 4] },
  { id: 'turn', degrees: [0, 3, 5, 4] },
];

export function progressionLabel(degrees: number[]): string {
  return degrees.map((degree) => SYMBOLS[degree]).join(' – ');
}
