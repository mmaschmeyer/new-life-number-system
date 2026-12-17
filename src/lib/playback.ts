import { FIRST_BEAT_DELAY_S, clickVoice } from './metronome';

export const WOODBLOCK_SAMPLE_RATE = 44100;

export type WoodblockClicks = {
  sampleRate: number;
  accent: Float32Array;
  beat: Float32Array;
  accentWav: Blob;
  beatWav: Blob;
};

export type GestureAudio = {
  playsInline?: boolean;
  preload: string;
  src: string;
  play: () => Promise<void> | void;
  setAttribute?: (name: string, value: string) => void;
};

export type GestureContext = {
  readonly state: string;
  readonly sampleRate: number;
  readonly destination: AudioNode;
  resume: () => Promise<void>;
  createBuffer: (numberOfChannels: number, length: number, sampleRate: number) => AudioBuffer;
  createBufferSource: () => AudioBufferSourceNode;
};

function wavBytes(samples: Int16Array, sampleRate: number): Uint8Array {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let index = 0; index < samples.length; index += 1) {
    view.setInt16(offset, samples[index], true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

function floatToPcm16(samples: Float32Array): Int16Array {
  const pcm = new Int16Array(samples.length);
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index]));
    pcm[index] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }
  return pcm;
}

export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const bytes = wavBytes(floatToPcm16(samples), sampleRate);
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy], { type: 'audio/wav' });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary);
}

/** A real, tiny silent WAV. Playing it switches iOS Safari into the Playback category. */
export function silentWavDataUri(): string {
  const bytes = wavBytes(new Int16Array(8), 8000);
  return `data:audio/wav;base64,${bytesToBase64(bytes)}`;
}

export const SILENT_WAV_DATA_URI = silentWavDataUri();

/**
 * One woodblock strike, rendered offline from the same voice the scheduler uses.
 * Beat 1 is higher and louder. The envelope is a fast pitch drop plus a noise attack,
 * short enough to read as a tap.
 */
export function renderWoodblock(accent: boolean, sampleRate = WOODBLOCK_SAMPLE_RATE): Float32Array {
  const voice = clickVoice(accent);
  const seconds = Math.max(voice.toneSeconds, voice.noiseSeconds);
  const length = Math.max(1, Math.ceil(sampleRate * seconds));
  const data = new Float32Array(length);
  let seed = accent ? 0x00a11ce : 0x00bee75;
  let previous = 0;
  let phase = 0;
  const toneRatio = voice.endHz / voice.startHz;
  const gainRatio = 0.001 / voice.toneGain;
  for (let index = 0; index < length; index += 1) {
    const t = index / sampleRate;
    const glide = Math.min(1, t / voice.toneSeconds);
    const freq = voice.startHz * toneRatio ** glide;
    phase += freq / sampleRate;
    const wrapped = phase - Math.floor(phase);
    const triangle = wrapped < 0.5 ? 4 * wrapped - 1 : 3 - 4 * wrapped;
    const toneEnv = glide >= 1 ? 0 : voice.toneGain * gainRatio ** glide;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const white = seed / 0x100000000 * 2 - 1;
    const bright = white - previous;
    previous = white;
    const noiseEnv = t >= voice.noiseSeconds ? 0 : (1 - t / voice.noiseSeconds) ** 3;
    data[index] = triangle * toneEnv * 0.72 + bright * noiseEnv * voice.noiseGain * 0.38;
  }
  return data;
}

function createWoodblocks(): WoodblockClicks {
  const accent = renderWoodblock(true);
  const beat = renderWoodblock(false);
  return {
    sampleRate: WOODBLOCK_SAMPLE_RATE,
    accent,
    beat,
    accentWav: encodeWav(accent, WOODBLOCK_SAMPLE_RATE),
    beatWav: encodeWav(beat, WOODBLOCK_SAMPLE_RATE),
  };
}

/** Built at startup so Play can schedule the taps without synthesizing on the audio thread. */
export const woodblocks: WoodblockClicks = createWoodblocks();

export function resamplePcm(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;
  const length = Math.max(1, Math.round((input.length * toRate) / fromRate));
  const output = new Float32Array(length);
  const scale = fromRate / toRate;
  for (let index = 0; index < length; index += 1) {
    const position = index * scale;
    const left = Math.floor(position);
    const fraction = position - left;
    const a = input[left] ?? 0;
    const b = input[Math.min(left + 1, input.length - 1)] ?? 0;
    output[index] = a + (b - a) * fraction;
  }
  return output;
}

export function pcmToContextBuffer(ctx: AudioContext, samples: Float32Array, sampleRate: number): AudioBuffer {
  const rendered = resamplePcm(samples, sampleRate, ctx.sampleRate);
  const buffer = ctx.createBuffer(1, rendered.length, ctx.sampleRate);
  buffer.getChannelData(0).set(rendered);
  return buffer;
}

/** iOS uses `interrupted` when the app is backgrounded. Resume any state that is not running. */
export function contextNeedsResume(state: string): boolean {
  return state !== 'running' && state !== 'closed';
}

/**
 * Synchronous Play-gesture unlock. Must run inside the click turn, before any await:
 * playback audio session, a silent HTML audio element, AudioContext.resume(), and a
 * silent buffer started at time 0. That combination keeps the click audible on iOS
 * even when the hardware silent switch is on.
 */
export function primePlayGesture<T extends GestureContext>(input: {
  navigator: object;
  audio: GestureAudio;
  silentSrc: string;
  openContext: () => T;
}): T {
  if ('audioSession' in input.navigator) {
    (input.navigator as { audioSession: { type: string } }).audioSession.type = 'playback';
  }
  input.audio.playsInline = true;
  input.audio.setAttribute?.('playsinline', '');
  input.audio.setAttribute?.('webkit-playsinline', '');
  input.audio.preload = 'auto';
  input.audio.src = input.silentSrc;
  const pending = input.audio.play();
  if (pending && typeof pending.catch === 'function') void pending.catch(() => undefined);

  const ctx = input.openContext();
  if (contextNeedsResume(ctx.state)) void ctx.resume();
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  try {
    source.start(0);
  } catch {
    try {
      source.start();
    } catch {
      /* A past start(0) on a resumed context is already unlocked. */
    }
  }
  return ctx;
}

/** Sample-accurate tap. The clock is read after the source exists, so a quantum jump cannot drop beat 1. */
export function scheduleWoodblockClick(
  ctx: GestureContext & { currentTime?: number },
  output: AudioNode,
  buffer: AudioBuffer,
  time: number,
  now: number,
): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(output);
  const clock = typeof ctx.currentTime === 'number' ? ctx.currentTime : now;
  const at = Math.max(time, clock + FIRST_BEAT_DELAY_S);
  source.start(at);
  if (Number.isFinite(buffer.duration) && buffer.duration > 0) {
    try {
      source.stop(at + buffer.duration + 0.02);
    } catch {
      /* The tap already ended. */
    }
  }
  return source;
}
