import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BPM,
  advanceClick,
  beatsPerBar,
  clickVoice,
  clampBpm,
  recordTap,
  tapTempoBpm,
  type ClickState,
  type TimeSignatureId,
} from '../lib/metronome';

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.1;

function createAudioContext(): AudioContext {
  const webkit = window as Window & { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? webkit.webkitAudioContext;
  if (!Ctor) throw new Error('Web Audio unavailable');
  return new Ctor();
}

const impulseCache = new WeakMap<AudioContext, AudioBuffer>();

function noiseBurst(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.ceil(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    const remain = 1 - index / length;
    data[index] = (Math.random() * 2 - 1) * remain * remain * remain;
  }
  return buffer;
}

function clickImpulse(ctx: AudioContext): AudioBuffer {
  const cached = impulseCache.get(ctx);
  if (cached) return cached;
  const buffer = ctx.createBuffer(1, 2, ctx.sampleRate);
  buffer.getChannelData(0)[0] = 1;
  impulseCache.set(ctx, buffer);
  return buffer;
}

/**
 * Studio click: a filtered noise tick (about 10–18ms) plus a tight impulse
 * through a short bandpass (about 20–35ms exponential decay). No oscillator,
 * so the click stays dry and does not ring as a pitched beep.
 */
function scheduleClick(ctx: AudioContext, output: AudioNode, time: number, accent: boolean) {
  const voice = clickVoice(accent);

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBurst(ctx, voice.noiseSeconds);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.setValueAtTime(voice.noiseHz, time);
  noiseFilter.Q.setValueAtTime(voice.noiseQ, time);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(voice.noiseGain, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + voice.noiseSeconds);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(output);
  noise.start(time);
  noise.stop(time + voice.noiseSeconds + 0.02);

  const impulse = ctx.createBufferSource();
  impulse.buffer = clickImpulse(ctx);
  const clickFilter = ctx.createBiquadFilter();
  clickFilter.type = 'bandpass';
  clickFilter.frequency.setValueAtTime(voice.clickHz, time);
  clickFilter.Q.setValueAtTime(voice.clickQ, time);
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(voice.clickGain, time);
  clickGain.gain.exponentialRampToValueAtTime(0.001, time + voice.clickSeconds);
  impulse.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(output);
  impulse.start(time);
  impulse.stop(time + voice.clickSeconds + 0.02);

  impulse.onended = () => {
    noise.disconnect();
    noiseFilter.disconnect();
    noiseGain.disconnect();
    impulse.disconnect();
    clickFilter.disconnect();
    clickGain.disconnect();
  };
}

export function useMetronome() {
  const [bpm, setBpmState] = useState(DEFAULT_BPM);
  const [signature, setSignatureState] = useState<TimeSignatureId>('4/4');
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [pulse, setPulse] = useState(0);

  const bpmRef = useRef(DEFAULT_BPM);
  const signatureRef = useRef<TimeSignatureId>('4/4');
  const playingRef = useRef(false);
  const disposedRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const clockRef = useRef<ClickState>({ nextTime: 0, beat: 0, signature: '4/4', bpm: DEFAULT_BPM });
  const timerRef = useRef<number | null>(null);
  const visualsRef = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const epochRef = useRef(0);

  const clearVisuals = () => {
    for (const id of visualsRef.current) window.clearTimeout(id);
    visualsRef.current = [];
  };

  const stopScheduler = () => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    clearVisuals();
  };

  const silence = () => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0, ctx.currentTime);
  };

  const stop = () => {
    epochRef.current += 1;
    playingRef.current = false;
    setPlaying(false);
    setBeat(-1);
    stopScheduler();
    silence();
  };

  const scheduler = () => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master || !playingRef.current) return;
    if (clockRef.current.nextTime < ctx.currentTime - 0.05) {
      clockRef.current = { ...clockRef.current, nextTime: ctx.currentTime + 0.02 };
    }
    const horizon = ctx.currentTime + SCHEDULE_AHEAD_S;
    while (clockRef.current.nextTime < horizon && playingRef.current) {
      clockRef.current = {
        ...clockRef.current,
        bpm: bpmRef.current,
        signature: signatureRef.current,
      };
      const step = advanceClick(clockRef.current);
      clockRef.current = step.state;
      scheduleClick(ctx, master, step.time, step.accent);
      const delay = Math.max(0, (step.time - ctx.currentTime) * 1000);
      const epoch = epochRef.current;
      const id = window.setTimeout(() => {
        visualsRef.current = visualsRef.current.filter((item) => item !== id);
        if (epoch !== epochRef.current || !playingRef.current) return;
        setBeat(step.beat);
        setPulse((value) => value + 1);
      }, delay);
      visualsRef.current.push(id);
    }
    if (!playingRef.current) return;
    timerRef.current = window.setTimeout(scheduler, LOOKAHEAD_MS);
  };

  const start = () => {
    let ctx = ctxRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = createAudioContext();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
    }
    const master = masterRef.current;
    if (!master) return;
    playingRef.current = true;
    setPlaying(true);
    setBeat(-1);
    void ctx.resume().then(() => {
      if (disposedRef.current || !playingRef.current || !ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(1, ctx.currentTime);
      clockRef.current = {
        nextTime: ctx.currentTime + 0.05,
        beat: 0,
        signature: signatureRef.current,
        bpm: bpmRef.current,
      };
      scheduler();
    });
  };

  const toggle = () => {
    if (playingRef.current) {
      stop();
      return;
    }
    try {
      start();
    } catch {
      playingRef.current = false;
      setPlaying(false);
    }
  };

  const setBpm = (value: number) => {
    const next = clampBpm(value);
    bpmRef.current = next;
    setBpmState(next);
  };

  const setSignature = (next: TimeSignatureId) => {
    epochRef.current += 1;
    signatureRef.current = next;
    clockRef.current = { ...clockRef.current, signature: next, beat: 0 };
    setSignatureState(next);
    setBeat(-1);
  };

  const tap = () => {
    const now = performance.now();
    tapsRef.current = recordTap(tapsRef.current, now);
    const next = tapTempoBpm(tapsRef.current);
    if (next != null) setBpm(next);
  };

  useEffect(() => {
    return () => {
      disposedRef.current = true;
      playingRef.current = false;
      stopScheduler();
      const ctx = ctxRef.current;
      ctxRef.current = null;
      masterRef.current = null;
      if (ctx && ctx.state !== 'closed') void ctx.close();
    };
  }, []);

  return {
    bpm,
    setBpm,
    signature,
    setSignature,
    playing,
    beat,
    pulse,
    beats: beatsPerBar(signature),
    toggle,
    tap,
  };
}
