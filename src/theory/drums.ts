export type Hit = 'off' | 'soft' | 'normal' | 'accent' | 'open';

export type GrooveZone = 'pocket' | 'build' | 'drive' | 'break' | 'color' | 'resolve';

export type Groove = {
  title: string;
  energy: number;
  zone: GrooveZone;
  feel: string;
  kick: Hit[];
  snare: Hit[];
  hat: Hit[];
  ride: Hit[];
};

const HIT: Record<string, Hit> = {
  '.': 'off',
  s: 'soft',
  n: 'normal',
  A: 'accent',
  o: 'open',
};

function steps(...groups: [string, string, string, string]): Hit[] {
  const compact = groups.join('');
  if (compact.length !== 16) {
    throw new Error(`Expected 16 steps, received ${compact.length}: ${compact}`);
  }
  return [...compact].map((symbol) => {
    const hit = HIT[symbol];
    if (!hit) throw new Error(`Unknown drum hit "${symbol}"`);
    return hit;
  });
}

export const GROOVES: Groove[] = [
  {
    title: 'Verse pocket',
    energy: 34,
    zone: 'pocket',
    feel: 'Kick on 1 and 3, snare on 2 and 4, closed hats in straight 8ths. Leave the middle of the bar empty so the vocal can sit.',
    kick: steps('A...', '....', 'n...', '....'),
    snare: steps('....', 'n..s', '....', 'n..s'),
    hat: steps('n.n.', 'n.n.', 'n.n.', 'n.n.'),
    ride: steps('....', '....', '....', '....'),
  },
  {
    title: 'Passing lift',
    energy: 48,
    zone: 'color',
    feel: 'Keep the pocket, then add a kick pickup into beat 4 and open the hat at the end of the bar. The 2m is passing — lean forward instead of starting a new groove.',
    kick: steps('A...', '....', 'n.n.', '....'),
    snare: steps('....', 'n.s.', '....', 'A...'),
    hat: steps('n.n.', 'n.n.', 'n.n.', 'n.o.'),
    ride: steps('....', '....', '....', '....'),
  },
  {
    title: 'Color, smaller',
    energy: 30,
    zone: 'color',
    feel: 'Play smaller than the 1. Light snare, quieter hats. The 3m is a color on the way to the 4, not a destination.',
    kick: steps('n...', '....', 's...', '....'),
    snare: steps('....', 's...', '....', 's...'),
    hat: steps('s.s.', 's.s.', 's.s.', 's.s.'),
    ride: steps('....', '....', '....', '....'),
  },
  {
    title: 'Pre-chorus lift',
    energy: 72,
    zone: 'build',
    feel: 'Open the hats across beat 4 and let the snare get wider. The 4 is how the band lifts into the chorus.',
    kick: steps('A...', '..n.', 'A.n.', '..n.'),
    snare: steps('....', 'A.s.', '....', 'A.s.'),
    hat: steps('n.n.', 'n.n.', 'n.o.', 'o.o.'),
    ride: steps('....', '....', '....', '....'),
  },
  {
    title: 'Chorus drive',
    energy: 92,
    zone: 'drive',
    feel: 'Ride the cymbal, kick every beat, snare wide on 2 and 4. The 5 wants to resolve — hold the energy until you are home on the 1.',
    kick: steps('A...', 'A...', 'A...', 'A...'),
    snare: steps('....', 'A...', '....', 'A...'),
    hat: steps('....', '....', '....', '....'),
    ride: steps('A.n.', 'A.n.', 'A.n.', 'A.n.'),
  },
  {
    title: 'Breakdown',
    energy: 18,
    zone: 'break',
    feel: 'Cross-stick on 2 and 4, one soft kick, lots of air. The 6m is the intimate chord. Get out of the vocal’s way.',
    kick: steps('s...', '....', '....', '....'),
    snare: steps('....', 's...', '....', 's...'),
    hat: steps('s...', 's...', 's...', 's...'),
    ride: steps('....', '....', '....', '....'),
  },
  {
    title: 'Leading tone',
    energy: 74,
    zone: 'resolve',
    feel: 'Keep it short. Put a small fill at the end of the bar, then land on the 1. The leading tone is there to resolve.',
    kick: steps('A...', '..A.', '....', 'n..A'),
    snare: steps('....', 'n...', '...s', 'AsAA'),
    hat: steps('n.n.', 'n.n.', 'n.n.', 'A.AA'),
    ride: steps('....', '....', '....', '....'),
  },
];

export function grooveFor(degree: number): Groove {
  return GROOVES[degree] ?? GROOVES[0];
}

export const WORSHIP_ARC: { zone: GrooveZone; label: string }[] = [
  { zone: 'pocket', label: 'Verse pocket' },
  { zone: 'build', label: '4 builds' },
  { zone: 'drive', label: '5 drives' },
  { zone: 'break', label: '6m breaks' },
];
