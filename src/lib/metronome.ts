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

/** Beat 1 is scheduled this soon after Play, inside the same tap. */
export const FIRST_BEAT_DELAY_S = 0.01;

/** Output level. Loud on phone speakers, with a little headroom so taps do not clip. */
export const MASTER_GAIN = 0.9;

/**
 * Woodblock / rim-tap voice.
 * Beat 1 is a high, punchy hit. Other beats are a slightly lower, softer tap.
 * The tone is a fast pitch drop, not a held beep, plus a short noise attack.
 */
export type ClickVoice = {
  startHz: number;
  endHz: number;
  toneSeconds: number;
  toneGain: number;
  noiseSeconds: number;
  noiseHz: number;
  noiseGain: number;
};

export function clickVoice(accent: boolean): ClickVoice {
  if (accent) {
    return {
      startHz: 1600,
      endHz: 850,
      toneSeconds: 0.035,
      toneGain: 0.85,
      noiseSeconds: 0.015,
      noiseHz: 3200,
      noiseGain: 0.55,
    };
  }
  return {
    startHz: 1100,
    endHz: 600,
    toneSeconds: 0.03,
    toneGain: 0.55,
    noiseSeconds: 0.012,
    noiseHz: 1800,
    noiseGain: 0.35,
  };
}

/** Clock for the instant Play is pressed: beat 1 sounds immediately, not a beat later. */
export function startClock(now: number, signature: TimeSignatureId, bpm: number): ClickState {
  return {
    nextTime: now + FIRST_BEAT_DELAY_S,
    beat: 0,
    signature,
    bpm,
  };
}

/**
 * If the audio clock jumped (resume on a phone) and the pending click is already
 * late, play that same beat a hair from now instead of dropping it.
 */
export function catchUpClock(state: ClickState, now: number): ClickState {
  if (state.nextTime >= now + 0.005) return state;
  return { ...state, nextTime: now + FIRST_BEAT_DELAY_S };
}

export type ScheduledClick = {
  time: number;
  beat: number;
  accent: boolean;
};

/** Clicks the lookahead clock should arm between now and the horizon. Beat 1 is the accent. */
export function collectDueClicks(state: ClickState, now: number, horizon: number): {
  state: ClickState;
  clicks: ScheduledClick[];
} {
  let clock = catchUpClock(state, now);
  const clicks: ScheduledClick[] = [];
  while (clock.nextTime < horizon && clicks.length < 64) {
    const step = advanceClick(clock);
    clock = step.state;
    clicks.push({ time: step.time, beat: step.beat, accent: step.accent });
  }
  return { state: clock, clicks };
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
