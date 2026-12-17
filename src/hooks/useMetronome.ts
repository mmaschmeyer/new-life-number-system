import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BPM,
  MASTER_GAIN,
  beatsPerBar,
  clampBpm,
  collectDueClicks,
  recordTap,
  startClock,
  tapTempoBpm,
  type ClickState,
  type TimeSignatureId,
} from '../lib/metronome';
import {
  SILENT_WAV_DATA_URI,
  contextNeedsResume,
  pcmToContextBuffer,
  primePlayGesture,
  scheduleWoodblockClick,
  woodblocks,
} from '../lib/playback';

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.1;

function createAudioContext(): AudioContext {
  const webkit = window as Window & { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? webkit.webkitAudioContext;
  if (!Ctor) throw new Error('Web Audio unavailable');
  return new Ctor();
}

const bufferCache = new WeakMap<AudioContext, { accent: AudioBuffer; beat: AudioBuffer }>();

function woodblockBuffers(ctx: AudioContext): { accent: AudioBuffer; beat: AudioBuffer } {
  const cached = bufferCache.get(ctx);
  if (cached) return cached;
  const pair = {
    accent: pcmToContextBuffer(ctx, woodblocks.accent, woodblocks.sampleRate),
    beat: pcmToContextBuffer(ctx, woodblocks.beat, woodblocks.sampleRate),
  };
  bufferCache.set(ctx, pair);
  return pair;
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
  const liveRef = useRef<AudioBufferSourceNode[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
    if (contextNeedsResume(ctx.state)) void ctx.resume();
    const prepared = woodblockBuffers(ctx);
    clockRef.current = {
      ...clockRef.current,
      bpm: bpmRef.current,
      signature: signatureRef.current,
    };
    const due = collectDueClicks(clockRef.current, ctx.currentTime, ctx.currentTime + SCHEDULE_AHEAD_S);
    clockRef.current = due.state;
    for (const click of due.clicks) {
      if (!playingRef.current) break;
      const buffer = click.accent ? prepared.accent : prepared.beat;
      const source = scheduleWoodblockClick(ctx, output, buffer, click.time, ctx.currentTime);
      liveRef.current.push(source);
      source.onended = () => {
        const index = liveRef.current.indexOf(source);
        if (index >= 0) liveRef.current.splice(index, 1);
        try {
          source.disconnect();
        } catch {
          /* already disconnected */
        }
      };
      const delay = Math.max(0, (click.time - ctx.currentTime) * 1000);
      const epoch = epochRef.current;
      const id = window.setTimeout(() => {
        visualsRef.current = visualsRef.current.filter((item) => item !== id);
        if (epoch !== epochRef.current || !playingRef.current) return;
        setBeat(click.beat);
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
    ctx.onstatechange = () => {
      if (disposedRef.current || !playingRef.current) return;
      if (contextNeedsResume(ctx.state)) void ctx.resume();
    };
    ctxRef.current = ctx;
    masterRef.current = master;
    compressorRef.current = compressor;
    return ctx;
  };

  const unlockElement = () => {
    if (audioRef.current) return audioRef.current;
    const audio = document.createElement('audio');
    audio.preload = 'auto';
    audio.hidden = true;
    audio.setAttribute('aria-hidden', 'true');
    audio.tabIndex = -1;
    document.body.appendChild(audio);
    audioRef.current = audio;
    return audio;
  };

  const toggle = () => {
    if (playingRef.current) {
      stop();
      return;
    }
    try {
      // Same synchronous turn as Play's onClick. Session, HTML audio, resume,
      // and the silent buffer all run before this function returns.
      const ctx = primePlayGesture({
        navigator,
        audio: unlockElement(),
        silentSrc: SILENT_WAV_DATA_URI,
        openContext: () => ensureGraph(),
      });
      const master = masterRef.current;
      if (!master || disposedRef.current) return;
      if (contextNeedsResume(ctx.state)) void ctx.resume();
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
      const audio = audioRef.current;
      audioRef.current = null;
      if (audio) {
        audio.pause();
        audio.remove();
      }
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
