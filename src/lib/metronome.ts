export const BPM_MIN = 40;
export const BPM_MAX = 180;
export const DEFAULT_BPM = 72;

export const TIME_SIGNATURES = [
  { id: '4/4', beats: 4 },
  { id: '3/4', beats: 3 },
  { id: '6/8', beats: 6 },
] as const;

export type TimeSignatureId = (typeof TIME_SIGNATURES)[number]['id'];

export function clampBpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BPM;
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(value)));
}

export function beatsPerBar(signature: TimeSignatureId): number {
  return TIME_SIGNATURES.find((item) => item.id === signature)?.beats ?? 4;
}

/**
 * Seconds from one click to the next.
 * 4/4 and 3/4 click a quarter note at the BPM.
 * 6/8 keeps the BPM on the dotted-quarter pulse and clicks three eighths
 * inside each felt beat, so a bar is six clicks.
 */
export function secondsPerClick(bpm: number, signature: TimeSignatureId): number {
  const beat = 60 / clampBpm(bpm);
  return signature === '6/8' ? beat / 3 : beat;
}

export type ClickState = {
  nextTime: number;
  beat: number;
  signature: TimeSignatureId;
  bpm: number;
};

export function advanceClick(state: ClickState): {
  state: ClickState;
  time: number;
  beat: number;
  accent: boolean;
} {
  const beats = beatsPerBar(state.signature);
  const beat = ((state.beat % beats) + beats) % beats;
  return {
    time: state.nextTime,
    beat,
    accent: beat === 0,
    state: {
      ...state,
      nextTime: state.nextTime + secondsPerClick(state.bpm, state.signature),
      beat: (beat + 1) % beats,
    },
  };
}

/** Keep the last few taps. A long gap starts over. Very short gaps are bounce, not tempo. */
export function recordTap(previous: readonly number[], now: number, resetAfterMs = 2000): number[] {
  const last = previous[previous.length - 1];
  if (last == null || now - last > resetAfterMs) return [now];
  if (now - last < 200) return [...previous];
  return [...previous, now].slice(-5);
}

/**
 * Dry click voice. A short noise transient plus a fast-decaying impulse.
 * Beat 1 is a brighter, louder accent. Other beats are a softer, lower tap.
 * Nothing here is a sustained pitch, so the click does not fight the song key.
 */
export type ClickVoice = {
  noiseSeconds: number;
  noiseHz: number;
  noiseQ: number;
  noiseGain: number;
  clickSeconds: number;
  clickHz: number;
  clickQ: number;
  clickGain: number;
};

export function clickVoice(accent: boolean): ClickVoice {
  if (accent) {
    return {
      noiseSeconds: 0.016,
      noiseHz: 4800,
      noiseQ: 0.7,
      noiseGain: 0.36,
      clickSeconds: 0.032,
      clickHz: 2650,
      clickQ: 3.2,
      clickGain: 0.78,
    };
  }
  return {
    noiseSeconds: 0.012,
    noiseHz: 1900,
    noiseQ: 0.85,
    noiseGain: 0.2,
    clickSeconds: 0.024,
    clickHz: 980,
    clickQ: 2.2,
    clickGain: 0.42,
  };
}

export function tapTempoBpm(timestamps: readonly number[]): number | null {
  if (timestamps.length < 2) return null;
  let total = 0;
  let count = 0;
  for (let index = 1; index < timestamps.length; index += 1) {
    const gap = timestamps[index] - timestamps[index - 1];
    if (gap > 0) {
      total += gap;
      count += 1;
    }
  }
  if (count === 0) return null;
  return clampBpm(60000 / (total / count));
}
