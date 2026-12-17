import { describe, expect, it } from 'vitest';
import { INSTRUMENTS, resolveInstrument } from '../types';
import {
  advanceClick,
  clickVoice,
  clampBpm,
  recordTap,
  secondsPerClick,
  tapTempoBpm,
  type ClickState,
} from './metronome';

describe('stored instrument', () => {
  it('offers guitar, bass, and keys', () => {
    expect(INSTRUMENTS.map((item) => item.id)).toEqual(['guitar', 'bass', 'keys']);
  });

  it('falls back to guitar when an older visit stored drums', () => {
    expect(resolveInstrument('drums')).toBe('guitar');
    expect(resolveInstrument('DRUMS')).toBe('guitar');
    expect(resolveInstrument(null)).toBe('guitar');
    expect(resolveInstrument('piano')).toBe('guitar');
    expect(resolveInstrument('guitar')).toBe('guitar');
    expect(resolveInstrument('bass')).toBe('bass');
    expect(resolveInstrument('keys')).toBe('keys');
  });
});

describe('metronome timing', () => {
  it('clamps tempo to the practice range', () => {
    expect(clampBpm(72)).toBe(72);
    expect(clampBpm(20)).toBe(40);
    expect(clampBpm(240)).toBe(180);
    expect(clampBpm(Number.NaN)).toBe(72);
  });

  it('keeps 4/4 clicks on the audio clock with no drift', () => {
    let state: ClickState = { nextTime: 10, beat: 0, signature: '4/4', bpm: 120 };
    const clicks = [];
    for (let index = 0; index < 8; index += 1) {
      const step = advanceClick(state);
      clicks.push(step);
      state = step.state;
    }
    expect(clicks.map((click) => click.beat)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
    expect(clicks.map((click) => click.accent)).toEqual([true, false, false, false, true, false, false, false]);
    expect(clicks[4].time - clicks[0].time).toBeCloseTo(2);
    expect(clicks[7].time - clicks[0].time).toBeCloseTo(3.5);
    expect(secondsPerClick(120, '4/4')).toBeCloseTo(0.5);
  });

  it('counts 3/4 in three and 6/8 as six eighths under the dotted-quarter pulse', () => {
    expect(secondsPerClick(60, '3/4')).toBeCloseTo(1);
    expect(secondsPerClick(60, '6/8')).toBeCloseTo(1 / 3);

    let state: ClickState = { nextTime: 0, beat: 0, signature: '6/8', bpm: 60 };
    const beats = [];
    for (let index = 0; index < 7; index += 1) {
      const step = advanceClick(state);
      beats.push(step.beat);
      state = step.state;
    }
    expect(beats).toEqual([0, 1, 2, 3, 4, 5, 0]);
    expect(state.nextTime).toBeCloseTo(7 / 3);
  });

  it('uses a short dry click, with a brighter louder accent on beat 1', () => {
    const accent = clickVoice(true);
    const tap = clickVoice(false);
    for (const voice of [accent, tap]) {
      expect(voice.noiseSeconds).toBeGreaterThanOrEqual(0.01);
      expect(voice.noiseSeconds).toBeLessThanOrEqual(0.018);
      expect(voice.clickSeconds).toBeGreaterThanOrEqual(0.02);
      expect(voice.clickSeconds).toBeLessThanOrEqual(0.035);
      expect(voice.noiseGain).toBeGreaterThan(0);
      expect(voice.clickGain).toBeGreaterThan(0);
    }
    expect(accent.noiseHz).toBeGreaterThan(tap.noiseHz);
    expect(accent.clickHz).toBeGreaterThan(tap.clickHz);
    expect(accent.noiseGain).toBeGreaterThan(tap.noiseGain);
    expect(accent.clickGain).toBeGreaterThan(tap.clickGain);
    expect(accent.clickSeconds).toBeGreaterThan(tap.clickSeconds);
  });

  it('turns taps into a clamped tempo and ignores bounce', () => {
    expect(tapTempoBpm([0, 500, 1000, 1500])).toBe(120);
    expect(tapTempoBpm([0])).toBeNull();
    expect(tapTempoBpm([0, 200])).toBe(180);
    expect(tapTempoBpm([0, 2000])).toBe(40);

    expect(recordTap([], 1000)).toEqual([1000]);
    expect(recordTap([1000], 1050)).toEqual([1000]);
    expect(recordTap([1000], 1500)).toEqual([1000, 1500]);
    expect(recordTap([1000, 1500], 4000)).toEqual([4000]);
  });
});
