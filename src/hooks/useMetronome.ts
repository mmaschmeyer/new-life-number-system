import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BPM,
  FIRST_BEAT_DELAY_S,
  MASTER_GAIN,
  advanceClick,
  beatsPerBar,
  catchUpClock,
  clickVoice,
  clampBpm,
  recordTap,
  startClock,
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

/**
 * Woodblock tap: a triangle pitch-drop plus a short band-passed noise attack.
 * Beat 1 is higher and louder. Other beats are a softer, lower tap.
 * Both are short enough to read as a strike, not a beep.
 */
function scheduleClick(
  ctx: AudioContext,
  output: AudioNode,
  time: number,
  accent: boolean,
  live: AudioScheduledSourceNode[],
) {
  const voice = clickVoice(accent);
  const nodes: AudioNode[] = [];
  const sources: AudioScheduledSourceNode[] = [];

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  const oscGain = ctx.createGain();
  osc.connect(oscGain);
  oscGain.connect(output);

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBurst(ctx, voice.noiseSeconds);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  const noiseGain = ctx.createGain();
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(output);

  // Creating nodes syncs the audio clock and can jump currentTime by a render
  // quantum. Sample after the graph exists so beat 1 stays in the future.
  const at = Math.max(time, ctx.currentTime + FIRST_BEAT_DELAY_S);
  osc.frequency.setValueAtTime(voice.startHz, at);
  osc.frequency.exponentialRampToValueAtTime(voice.endHz, at + voice.toneSeconds);
  oscGain.gain.setValueAtTime(voice.toneGain, at);
  oscGain.gain.exponentialRampToValueAtTime(0.001, at + voice.toneSeconds);
  noiseFilter.frequency.setValueAtTime(voice.noiseHz, at);
  noiseFilter.Q.setValueAtTime(0.9, at);
  noiseGain.gain.setValueAtTime(voice.noiseGain, at);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, at + voice.noiseSeconds);
  osc.start(at);
  osc.stop(at + voice.toneSeconds + 0.02);
  noise.start(at);
  noise.stop(at + voice.noiseSeconds + 0.02);
  nodes.push(osc, oscGain, noise, noiseFilter, noiseGain);
  sources.push(osc, noise);

  live.push(...sources);
  let pending = sources.length;
  const release = () => {
    pending -= 1;
    if (pending > 0) return;
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  };
  for (const source of sources) {
    source.onended = () => {
      const index = live.indexOf(source);
      if (index >= 0) live.splice(index, 1);
      release();
    };
  }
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
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const clockRef = useRef<ClickState>({ nextTime: 0, beat: 0, signature: '4/4', bpm: DEFAULT_BPM });
  const timerRef = useRef<number | null>(null);
  const visualsRef = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const epochRef = useRef(0);
  const liveRef = useRef<AudioScheduledSourceNode[]>([]);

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
    const pending = liveRef.current.splice(0, liveRef.current.length);
    for (const source of pending) {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    }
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
    const ctx = ctxRef.current;
    if (ctx && ctx.state === 'running') void ctx.suspend();
  };

  const scheduler = () => {
    const ctx = ctxRef.current;
    const output = compressorRef.current;
    if (!ctx || !output || !playingRef.current) return;
    clockRef.current = catchUpClock(
      { ...clockRef.current, bpm: bpmRef.current, signature: signatureRef.current },
      ctx.currentTime,
    );
    const horizon = ctx.currentTime + SCHEDULE_AHEAD_S;
    while (clockRef.current.nextTime < horizon && playingRef.current) {
      const step = advanceClick(clockRef.current);
      clockRef.current = step.state;
      scheduleClick(ctx, output, step.time, step.accent, liveRef.current);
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

  const ensureGraph = () => {
    let ctx = ctxRef.current;
    if (ctx && ctx.state !== 'closed' && masterRef.current && compressorRef.current) return ctx;
    ctx = createAudioContext();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -2;
    compressor.knee.value = 0;
    compressor.ratio.value = 12;
    compressor.attack.value = 0.001;
    compressor.release.value = 0.05;
    const master = ctx.createGain();
    master.gain.value = 0;
    compressor.connect(master);
    master.connect(ctx.destination);
    ctxRef.current = ctx;
    masterRef.current = master;
    compressorRef.current = compressor;
    return ctx;
  };

  const toggle = () => {
    if (playingRef.current) {
      stop();
      return;
    }
    try {
      const ctx = ensureGraph();
      const master = masterRef.current;
      if (!master || disposedRef.current) return;
      // Play's onClick calls this directly. resume() and beat 1 have to run in
      // this turn — waiting on the resume promise drops the first tap on iOS.
      void ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(MASTER_GAIN, ctx.currentTime);
      epochRef.current += 1;
      playingRef.current = true;
      clockRef.current = startClock(ctx.currentTime, signatureRef.current, bpmRef.current);
      stopScheduler();
      scheduler();
      setPlaying(true);
      setBeat(-1);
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
      epochRef.current += 1;
      stopScheduler();
      silence();
      const ctx = ctxRef.current;
      ctxRef.current = null;
      masterRef.current = null;
      compressorRef.current = null;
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
