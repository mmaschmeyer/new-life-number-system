import { describe, expect, it } from 'vitest';
import { BASS_STRINGS, bassLayout } from './bass';
import { GROOVES } from './drums';
import { GUITAR_STRING_PC, fretsAttribute, guitarShape } from './guitar';
import {
  KEYS,
  capoTip,
  getChord,
  getKeyChords,
  keyPc,
  transposeKey,
  transposeReadout,
  type KeyId,
  type Quality,
} from './music';

const EXPECTED: Record<KeyId, string[]> = {
  C: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°'],
  Db: ['Db', 'Ebm', 'Fm', 'Gb', 'Ab', 'Bbm', 'C°'],
  D: ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#°'],
  Eb: ['Eb', 'Fm', 'Gm', 'Ab', 'Bb', 'Cm', 'D°'],
  E: ['E', 'F#m', 'G#m', 'A', 'B', 'C#m', 'D#°'],
  F: ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'E°'],
  Gb: ['Gb', 'Abm', 'Bbm', 'Cb', 'Db', 'Ebm', 'F°'],
  G: ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#°'],
  Ab: ['Ab', 'Bbm', 'Cm', 'Db', 'Eb', 'Fm', 'G°'],
  A: ['A', 'Bm', 'C#m', 'D', 'E', 'F#m', 'G#°'],
  Bb: ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'A°'],
  B: ['B', 'C#m', 'D#m', 'E', 'F#', 'G#m', 'A#°'],
};

const STEPS = [2, 2, 1, 2, 2, 2, 1];

function triadPcs(pc: number, quality: Quality): number[] {
  if (quality === 'maj') return [pc, (pc + 4) % 12, (pc + 7) % 12];
  if (quality === 'min') return [pc, (pc + 3) % 12, (pc + 7) % 12];
  return [pc, (pc + 3) % 12, (pc + 6) % 12];
}

describe('nashville spelling', () => {
  it('spells every key the way a worship chart would', () => {
    for (const key of KEYS) {
      expect(getKeyChords(key).map((chord) => chord.name)).toEqual(EXPECTED[key]);
    }
  });

  it('keeps real scale steps and one of each letter', () => {
    for (const key of KEYS) {
      const chords = getKeyChords(key);
      const pcs = chords.map((chord) => chord.pc);
      const steps = pcs.map((pc, index) => (pcs[(index + 1) % 7] - pc + 12) % 12);
      expect(steps).toEqual(STEPS);
      const letters = chords.map((chord) => chord.root[0]);
      expect(new Set(letters).size).toBe(7);
    }
  });

  it('spells tricky flats exactly', () => {
    expect(getChord('Eb', 0).tones).toEqual(['Eb', 'G', 'Bb']);
    expect(getChord('Eb', 6).tones).toEqual(['D', 'F', 'Ab']);
    expect(getChord('F', 3)).toMatchObject({ root: 'Bb', name: 'Bb', tones: ['Bb', 'D', 'F'] });
    expect(getChord('Gb', 3)).toMatchObject({
      name: 'Cb',
      alias: 'B',
      qualityLabel: 'Major',
      tones: ['Cb', 'Eb', 'Gb'],
    });
    expect(getChord('Gb', 1).tones).toEqual(['Ab', 'Cb', 'Eb']);
    expect(getChord('Gb', 6).tones).toEqual(['F', 'Ab', 'Cb']);
    expect(getChord('G', 5).name).toBe('Em');
    expect(getChord('A', 5).name).toBe('F#m');
    expect(getChord('B', 5).name).toBe('G#m');
    expect(getChord('Db', 5).name).toBe('Bbm');
  });

  it('builds triads with the right intervals', () => {
    for (const key of KEYS) {
      for (const chord of getKeyChords(key)) {
        const [root, third, fifth] = chord.tonePcs;
        const thirdInterval = (third - root + 12) % 12;
        const fifthInterval = (fifth - root + 12) % 12;
        if (chord.quality === 'maj') expect([thirdInterval, fifthInterval]).toEqual([4, 7]);
        if (chord.quality === 'min') expect([thirdInterval, fifthInterval]).toEqual([3, 7]);
        if (chord.quality === 'dim') expect([thirdInterval, fifthInterval]).toEqual([3, 6]);
      }
    }
  });
});

describe('transpose', () => {
  it('moves by semitone and wraps through the worship spellings', () => {
    expect(transposeKey('G', 2)).toBe('A');
    expect(transposeKey('G', -1)).toBe('Gb');
    expect(transposeKey('B', 1)).toBe('C');
    expect(transposeKey('Eb', 1)).toBe('E');
    expect(transposeKey('C', 0)).toBe('C');
    expect(transposeReadout('G', 2)).toBe('Key of G → Key of A (+2)');
    expect(transposeReadout('G', -1)).toBe('Key of G → Key of Gb (-1)');
    expect(transposeReadout('G', 0)).toBe('Key of G');
    expect(keyPc('Gb')).toBe(6);
  });
});

describe('guitar shapes', () => {
  it('uses familiar open and barre chords', () => {
    expect(fretsAttribute(guitarShape(0, 'maj'))).toBe('x,3,2,0,1,0');
    expect(fretsAttribute(guitarShape(2, 'maj'))).toBe('x,x,0,2,3,2');
    expect(fretsAttribute(guitarShape(4, 'maj'))).toBe('0,2,2,1,0,0');
    expect(fretsAttribute(guitarShape(7, 'maj'))).toBe('3,2,0,0,0,3');
    expect(fretsAttribute(guitarShape(9, 'maj'))).toBe('x,0,2,2,2,0');
    expect(fretsAttribute(guitarShape(5, 'maj'))).toBe('1,3,3,2,1,1');
    expect(fretsAttribute(guitarShape(10, 'maj'))).toBe('x,1,3,3,3,1');
    expect(fretsAttribute(guitarShape(11, 'maj'))).toBe('x,2,4,4,4,2');
    expect(fretsAttribute(guitarShape(3, 'maj'))).toBe('x,6,8,8,8,6');
    expect(fretsAttribute(guitarShape(4, 'min'))).toBe('0,2,2,0,0,0');
    expect(fretsAttribute(guitarShape(9, 'min'))).toBe('x,0,2,2,1,0');
    expect(fretsAttribute(guitarShape(2, 'min'))).toBe('x,x,0,2,3,1');
  });

  it('sounds only the chord tones for every triad', () => {
    const qualities: Quality[] = ['maj', 'min', 'dim'];
    for (let pc = 0; pc < 12; pc += 1) {
      for (const quality of qualities) {
        const shape = guitarShape(pc, quality);
        expect(shape.frets).toHaveLength(6);
        const sounded = shape.frets.flatMap((fret, string) =>
          fret == null ? [] : [(GUITAR_STRING_PC[string] + fret) % 12],
        );
        expect(sounded.length).toBeGreaterThanOrEqual(3);
        expect([...new Set(sounded)].sort()).toEqual(triadPcs(pc, quality).sort());
        expect(Math.max(...shape.frets.map((fret) => fret ?? 0))).toBeLessThanOrEqual(12);
        shape.frets.forEach((fret, index) => {
          const finger = shape.fingers[index];
          if (fret == null || fret === 0) expect(finger).toBeNull();
          else expect(finger).toBeGreaterThanOrEqual(1);
        });
      }
    }
  });
});

describe('bass geometry', () => {
  it('locks root, fifth, and octave for every diatonic chord', () => {
    for (const key of KEYS) {
      for (let degree = 0; degree < 7; degree += 1) {
        const chord = getChord(key, degree);
        const layout = bassLayout(chord);
        expect(layout.primary).not.toBeNull();
        const root = layout.markers.find((marker) => marker.primary && marker.role === 'R');
        const fifth = layout.markers.find((marker) => marker.primary && (marker.role === '5' || marker.role === 'b5'));
        const octave = layout.markers.find((marker) => marker.primary && marker.role === '8');
        expect(root && fifth && octave).toBeTruthy();
        if (!root || !fifth || !octave) continue;
        const midi = (marker: { string: number; fret: number }) => BASS_STRINGS[marker.string].openMidi + marker.fret;
        expect(midi(octave) - midi(root)).toBe(12);
        expect(midi(fifth) - midi(root)).toBe(chord.quality === 'dim' ? 6 : 7);
        expect(fifth.string).toBe(root.string + 1);
        expect(octave.string).toBe(root.string + 2);
        const primaryMidi = midi(root);
        for (const marker of layout.markers) {
          const note = midi(marker);
          const pc = note % 12;
          if (marker.role === 'R' || marker.role === '8') {
            expect(pc).toBe(chord.pc);
            expect(marker.role === 'R' ? note === primaryMidi : note !== primaryMidi).toBe(true);
          } else {
            expect(pc).toBe(chord.tonePcs[2]);
            expect(marker.role).toBe(chord.quality === 'dim' ? 'b5' : '5');
          }
        }
      }
    }
  });

  it('uses the low comfortable root for G and Bb', () => {
    const g = bassLayout(getChord('G', 0));
    const bb = bassLayout(getChord('Bb', 0));
    expect(g.primary).toEqual({ string: 0, fret: 3 });
    expect(bb.primary).toEqual({ string: 1, fret: 1 });
  });
});

describe('capo tips', () => {
  it('offers a low capo into a friendly open key', () => {
    expect(capoTip('G', 0)).toBeNull();
    expect(capoTip('C', 3)).toBeNull();
    expect(capoTip('Eb', 0)?.text).toBe('Capo 1, think in D. This 1 is a D shape and sounds Eb.');
    expect(capoTip('Eb', 3)?.text).toBe('Capo 1, think in D. This 4 is a G shape and sounds Ab.');
    expect(capoTip('F', 3)?.text).toBe('Capo 1, think in E. This 4 is an A shape and sounds Bb.');
    expect(capoTip('Ab', 0)).toMatchObject({ capo: 1, shapeKey: 'G' });
    expect(capoTip('Db', 0)).toMatchObject({ capo: 1, shapeKey: 'C' });
    expect(capoTip('Gb', 0)).toMatchObject({ capo: 2, shapeKey: 'E' });
    expect(capoTip('Bb', 0)).toMatchObject({ capo: 1, shapeKey: 'A' });
    expect(capoTip('B', 2)).toMatchObject({ capo: 2, shapeKey: 'A' });
  });
});

describe('drums', () => {
  it('gives every number its own 16-step worship role', () => {
    expect(GROOVES).toHaveLength(7);
    const signatures = GROOVES.map((groove) => groove.kick.join('') + groove.snare.join('') + groove.hat.join('') + groove.ride.join(''));
    expect(new Set(signatures).size).toBe(7);
    expect(GROOVES[4].energy).toBeGreaterThan(GROOVES[3].energy);
    expect(GROOVES[3].energy).toBeGreaterThan(GROOVES[0].energy);
    expect(GROOVES[0].energy).toBeGreaterThan(GROOVES[5].energy);
    expect(GROOVES[5].feel.toLowerCase()).toContain('cross-stick');
  });
});
