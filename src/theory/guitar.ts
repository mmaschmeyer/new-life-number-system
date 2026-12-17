import type { Quality } from './music';

export type GuitarShape = {
  frets: (number | null)[];
  fingers: (number | null)[];
};

const OPEN_MAJOR: Partial<Record<number, GuitarShape>> = {
  0: { frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  2: { frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  4: { frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  7: { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  9: { frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null] },
};

const OPEN_MINOR: Partial<Record<number, GuitarShape>> = {
  9: { frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  2: { frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  4: { frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
};

function eFret(pc: number): number {
  return (pc - 4 + 12) % 12;
}

function aFret(pc: number): number {
  return (pc - 9 + 12) % 12;
}

function barre(pc: number, quality: 'maj' | 'min'): GuitarShape {
  const e = eFret(pc);
  const a = aFret(pc);
  const eOk = e >= 1;
  const aOk = a >= 1;
  const useE = eOk && (!aOk || e <= a);

  if (useE) {
    if (quality === 'maj') {
      return {
        frets: [e, e + 2, e + 2, e + 1, e, e],
        fingers: [1, 3, 4, 2, 1, 1],
      };
    }
    return {
      frets: [e, e + 2, e + 2, e, e, e],
      fingers: [1, 3, 4, 1, 1, 1],
    };
  }

  if (quality === 'maj') {
    return {
      frets: [null, a, a + 2, a + 2, a + 2, a],
      fingers: [null, 1, 2, 3, 4, 1],
    };
  }
  return {
    frets: [null, a, a + 2, a + 2, a + 1, a],
    fingers: [null, 1, 3, 4, 2, 1],
  };
}

function diminished(pc: number): GuitarShape {
  const a = aFret(pc);
  const e = eFret(pc);
  const aCost = a;
  const eCost = e >= 1 ? e - 1 : 99;
  if (aCost <= eCost) {
    return {
      frets: [null, a, a + 1, a + 2, a + 1, null],
      fingers: [null, a === 0 ? null : 1, 2, 4, 3, null],
    };
  }
  const low = e - 1;
  return {
    frets: [e, e + 1, null, e, low, null],
    fingers: [2, 3, null, 4, low === 0 ? null : 1, null],
  };
}

export function guitarShape(pc: number, quality: Quality): GuitarShape {
  if (quality === 'maj' && OPEN_MAJOR[pc]) return OPEN_MAJOR[pc];
  if (quality === 'min' && OPEN_MINOR[pc]) return OPEN_MINOR[pc];
  if (quality === 'dim') return diminished(pc);
  return barre(pc, quality);
}

export function fretsAttribute(shape: GuitarShape): string {
  return shape.frets.map((fret) => (fret == null ? 'x' : String(fret))).join(',');
}

export function fretWindow(shape: GuitarShape): { showNut: boolean; start: number; count: number } {
  let min = Infinity;
  let max = 0;
  let open = false;
  for (const fret of shape.frets) {
    if (fret == null) continue;
    if (fret === 0) open = true;
    else {
      min = Math.min(min, fret);
      max = Math.max(max, fret);
    }
  }
  if (!Number.isFinite(min)) return { showNut: true, start: 1, count: 4 };
  const showNut = open || min <= 1;
  const start = showNut ? 1 : min;
  const count = Math.max(4, max - start + 1);
  return { showNut, start, count };
}

export type Barre = { fret: number; from: number; to: number };

export function barresOf(shape: GuitarShape): Barre[] {
  const groups = new Map<string, number[]>();
  shape.frets.forEach((fret, string) => {
    const finger = shape.fingers[string];
    if (fret == null || fret <= 0 || finger == null) return;
    const key = `${finger}@${fret}`;
    const list = groups.get(key) ?? [];
    list.push(string);
    groups.set(key, list);
  });

  const barres: Barre[] = [];
  for (const [key, strings] of groups) {
    if (strings.length < 2) continue;
    const fret = Number(key.split('@')[1]);
    const from = Math.min(...strings);
    const to = Math.max(...strings);
    let mutedInside = false;
    for (let string = from; string <= to; string += 1) {
      if (shape.frets[string] == null) mutedInside = true;
    }
    if (!mutedInside) barres.push({ fret, from, to });
  }
  return barres;
}

export const GUITAR_STRING_PC = [4, 9, 2, 7, 11, 4];
