import { describe, expect, it } from 'vitest';
import { FIRST_BEAT_DELAY_S, collectDueClicks, startClock } from './metronome';
import {
  SILENT_WAV_DATA_URI,
  WOODBLOCK_SAMPLE_RATE,
  contextNeedsResume,
  primePlayGesture,
  scheduleWoodblockClick,
  woodblocks,
  type GestureAudio,
  type GestureContext,
} from './playback';

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

async function wavHeader(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return String.fromCharCode(...bytes.slice(0, 4));
}

function gestureContext(state: string) {
  const resumes: string[] = [];
  const started: number[] = [];
  const connected: unknown[] = [];
  const ctx = {
    state,
    sampleRate: 44100,
    currentTime: 0,
    destination: {},
    resume() {
      resumes.push(this.state);
      return Promise.resolve();
    },
    createBuffer(channels: number, length: number) {
      return {
        duration: length / 44100,
        numberOfChannels: channels,
        getChannelData: () => new Float32Array(length),
      };
    },
    createBufferSource() {
      const source = {
        buffer: null as { duration: number } | null,
        connect(node: unknown) {
          connected.push(node);
        },
        start(when = 0) {
          started.push(when);
        },
        stop() {},
      };
      return source;
    },
  };
  return { ctx, resumes, started, connected };
}

function gestureAudio(): GestureAudio & { plays: string[] } {
  const audio = {
    playsInline: false,
    preload: 'none',
    src: '',
    plays: [] as string[],
    play() {
      this.plays.push(this.src);
      return Promise.resolve();
    },
  };
  return audio;
}

describe('Play gesture unlocks iOS playback', () => {
  it('sets audioSession.type to playback, plays a silent HTML audio element, and resumes a suspended context', () => {
    const nav = { audioSession: { type: 'ambient' } };
    const audio = gestureAudio();
    const { ctx, resumes, started } = gestureContext('suspended');
    let sessionWhenOpened = '';
    primePlayGesture({
      navigator: nav,
      audio,
      silentSrc: SILENT_WAV_DATA_URI,
      openContext: () => {
        sessionWhenOpened = nav.audioSession.type;
        return ctx as unknown as GestureContext;
      },
    });

    expect(nav.audioSession.type).toBe('playback');
    expect(sessionWhenOpened).toBe('playback');
    expect(audio.playsInline).toBe(true);
    expect(audio.preload).toBe('auto');
    expect(audio.src).toBe(SILENT_WAV_DATA_URI);
    expect(audio.src.startsWith('data:audio/wav;base64,')).toBe(true);
    expect(audio.plays).toEqual([SILENT_WAV_DATA_URI]);
    expect(resumes).toEqual(['suspended']);
    expect(started).toEqual([0]);
  });

  it('resumes an interrupted context inside the same gesture', () => {
    const nav = {};
    const audio = gestureAudio();
    const { ctx, resumes, started } = gestureContext('interrupted');
    primePlayGesture({
      navigator: nav,
      audio,
      silentSrc: SILENT_WAV_DATA_URI,
      openContext: () => ctx as unknown as GestureContext,
    });

    expect('audioSession' in nav).toBe(false);
    expect(audio.plays).toHaveLength(1);
    expect(resumes).toEqual(['interrupted']);
    expect(started).toEqual([0]);
    expect(contextNeedsResume('interrupted')).toBe(true);
    expect(contextNeedsResume('suspended')).toBe(true);
    expect(contextNeedsResume('running')).toBe(false);
    expect(contextNeedsResume('closed')).toBe(false);
  });

  it('leaves a running context playing and still starts the silent unlock buffer', () => {
    const nav = { audioSession: { type: 'auto' } };
    const { ctx, resumes, started } = gestureContext('running');
    primePlayGesture({
      navigator: nav,
      audio: gestureAudio(),
      silentSrc: SILENT_WAV_DATA_URI,
      openContext: () => ctx as unknown as GestureContext,
    });
    expect(nav.audioSession.type).toBe('playback');
    expect(resumes).toEqual([]);
    expect(started).toEqual([0]);
  });
});

describe('woodblock clicks', () => {
  it('pre-synthesizes a louder accent and a softer beat as tiny wav blobs', async () => {
    expect(woodblocks.sampleRate).toBe(WOODBLOCK_SAMPLE_RATE);
    expect(woodblocks.accent.length / WOODBLOCK_SAMPLE_RATE).toBeGreaterThan(0.02);
    expect(woodblocks.accent.length / WOODBLOCK_SAMPLE_RATE).toBeLessThan(0.05);
    expect(woodblocks.beat.length).toBeLessThan(woodblocks.accent.length);
    expect(rms(woodblocks.accent)).toBeGreaterThan(rms(woodblocks.beat));
    expect(woodblocks.accentWav.type).toBe('audio/wav');
    expect(woodblocks.beatWav.type).toBe('audio/wav');
    expect(woodblocks.accentWav.size).toBeLessThan(8000);
    expect(woodblocks.beatWav.size).toBeLessThan(8000);
    expect(await wavHeader(woodblocks.accentWav)).toBe('RIFF');
    expect(await wavHeader(woodblocks.beatWav)).toBe('RIFF');
    expect(SILENT_WAV_DATA_URI.startsWith('data:audio/wav;base64,UklGR')).toBe(true);
  });

  it('schedules accent and beat clicks on the lookahead clock without drift', () => {
    const clock = startClock(10, '4/4', 120);
    const horizon = 10 + FIRST_BEAT_DELAY_S + 1.6;
    const pass = collectDueClicks(clock, 10, horizon);
    expect(pass.clicks.map((click) => click.beat)).toEqual([0, 1, 2, 3]);
    expect(pass.clicks.map((click) => click.accent)).toEqual([true, false, false, false]);
    expect(pass.clicks[1].time - pass.clicks[0].time).toBeCloseTo(0.5);
    expect(pass.clicks[3].time - pass.clicks[0].time).toBeCloseTo(1.5);

    const started: Array<{ accent: boolean; when: number }> = [];
    const output = { name: 'compressor' };
    for (const click of pass.clicks) {
      const buffer = {
        duration: click.accent ? woodblocks.accent.length / WOODBLOCK_SAMPLE_RATE : woodblocks.beat.length / WOODBLOCK_SAMPLE_RATE,
      };
      const ctx = {
        state: 'running',
        sampleRate: 44100,
        destination: output,
        resume: () => Promise.resolve(),
        createBuffer: () => buffer,
        createBufferSource: () => ({
          buffer: null as typeof buffer | null,
          connect() {},
          start(when = 0) {
            started.push({ accent: click.accent, when });
          },
          stop() {},
        }),
      };
      scheduleWoodblockClick(
        ctx as unknown as GestureContext,
        output as unknown as AudioNode,
        buffer as unknown as AudioBuffer,
        click.time,
        10,
      );
    }
    expect(started.map((click) => click.accent)).toEqual([true, false, false, false]);
    expect(started[0].when).toBeCloseTo(pass.clicks[0].time);
    expect(started[3].when - started[0].when).toBeCloseTo(1.5);
  });
});
