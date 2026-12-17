import { spell, type Chord } from './music';

export const BASS_STRINGS = [
  { name: 'E', openMidi: 28 },
  { name: 'A', openMidi: 33 },
  { name: 'D', openMidi: 38 },
  { name: 'G', openMidi: 43 },
] as const;

export type BassRole = 'R' | '5' | 'b5' | '8';

export type BassMarker = {
  string: number;
  fret: number;
  role: BassRole;
  primary: boolean;
};

export type BassLayout = {
  markers: BassMarker[];
  primary: { string: number; fret: number } | null;
  blurb: string;
};

type Spot = { string: number; fret: number; midi: number };

export function bassLayout(chord: Chord): BassLayout {
  const fifthPc = chord.tonePcs[2];
  const roots: Spot[] = [];
  const fifths: Spot[] = [];

  BASS_STRINGS.forEach((string, index) => {
    for (let fret = 0; fret <= 12; fret += 1) {
      const midi = string.openMidi + fret;
      const pc = midi % 12;
      if (pc === chord.pc) roots.push({ string: index, fret, midi });
      else if (pc === fifthPc) fifths.push({ string: index, fret, midi });
    }
  });

  const playable = roots
    .filter((spot) => spot.string <= 1 && spot.fret <= 10)
    .sort((a, b) => a.fret - b.fret || a.string - b.string);
  const primary = playable[0] ?? roots.slice().sort((a, b) => a.midi - b.midi)[0] ?? null;

  const markers: BassMarker[] = [];
  const fifthShift = chord.quality === 'dim' ? 1 : 2;
  const fifthRole: BassRole = chord.quality === 'dim' ? 'b5' : '5';

  if (primary) {
    const primaryMidi = BASS_STRINGS[primary.string].openMidi + primary.fret;
    for (const spot of roots) {
      const same = spot.string === primary.string && spot.fret === primary.fret;
      const octave =
        spot.string === primary.string + 2 && spot.fret === primary.fret + 2 && spot.midi === primaryMidi + 12;
      markers.push({
        string: spot.string,
        fret: spot.fret,
        role: spot.midi === primaryMidi ? 'R' : '8',
        primary: same || octave,
      });
    }
    for (const spot of fifths) {
      const chosen = spot.string === primary.string + 1 && spot.fret === primary.fret + fifthShift;
      markers.push({
        string: spot.string,
        fret: spot.fret,
        role: fifthRole,
        primary: chosen,
      });
    }
  }

  const stringName = primary ? BASS_STRINGS[primary.string].name : 'E';
  const place = !primary
    ? 'the neck'
    : primary.fret === 0
      ? `open ${stringName} string`
      : `${stringName} string, fret ${primary.fret}`;
  const fifthName = chord.quality === 'dim' ? 'diminished 5th' : '5th';
  const shift = chord.quality === 'dim' ? 'one fret' : 'two frets';
  const blurb = `Root ${spell(chord.root)} on the ${place}. The ${fifthName} ${spell(chord.tones[2])} is ${shift} up on the next string, and the octave sits two frets up, two strings over.`;

  return {
    markers,
    primary: primary ? { string: primary.string, fret: primary.fret } : null,
    blurb,
  };
}

export function primaryAttribute(layout: BassLayout): string {
  if (!layout.primary) return '';
  return `${BASS_STRINGS[layout.primary.string].name}:${layout.primary.fret}`;
}
