import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BPM,
  advanceClick,
  beatsPerBar,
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

function scheduleClick(ctx: AudioContext, output: AudioNode, time: number, accent: boolean) {
  const osc = ctx.createOscillator();
  const click = ctx.createOscillator();
  const gain = ctx.createGain();
  const clickGain = ctx.createGain();
  osc.type = 'sine';
  click.type = 'triangle';
  const freq = accent ? 1680 : 980;
  osc.frequency.setValueAtTime(freq, time);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.45, time + 0.03);
  click.frequency.setValueAtTime(accent ? 2400 : 1700, time);
  const peak = accent ? 0.62 : 0.26;
  gain.gain.setValueAtTime(peak, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + (accent ? 0.055 : 0.03));
  clickGain.gain.setValueAtTime(accent ? 0.14 : 0.05, time);
  clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.008);
  osc.connect(gain);
  click.connect(clickGain);
  gain.connect(output);
  clickGain.connect(output);
  osc.start(time);
  click.start(time);
  osc.stop(time + 0.07);
  click.stop(time + 0.02);
  osc.onended = () => {
    osc.disconnect();
    click.disconnect();
    gain.disconnect();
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
