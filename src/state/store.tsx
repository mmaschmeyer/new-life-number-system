import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { KEYS, PROGRESSIONS, keyPc, transposeKey, type KeyId } from '../theory/music';
import type { Instrument, TabId } from '../types';

const STORAGE_KEY = 'nlc.number-system.v1';

type Persisted = {
  instrument: Instrument;
  keyId: KeyId;
  degree: number;
  tab: TabId;
  hideNames: boolean;
  offset: number;
  compare: boolean;
  progressionId: string | null;
  progressionIndex: number | null;
};

const DEFAULTS: Persisted = {
  instrument: 'guitar',
  keyId: 'G',
  degree: 0,
  tab: 'home',
  hideNames: false,
  offset: 0,
  compare: false,
  progressionId: null,
  progressionIndex: null,
};

function isInstrument(value: unknown): value is Instrument {
  return value === 'guitar' || value === 'bass' || value === 'keys' || value === 'drums';
}

function isKey(value: unknown): value is KeyId {
  return typeof value === 'string' && (KEYS as readonly string[]).includes(value);
}

function isTab(value: unknown): value is TabId {
  return value === 'home' || value === 'learn' || value === 'practice';
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    const progressionId =
      typeof parsed.progressionId === 'string' && PROGRESSIONS.some((item) => item.id === parsed.progressionId)
        ? parsed.progressionId
        : null;
    return {
      instrument: isInstrument(parsed.instrument) ? parsed.instrument : DEFAULTS.instrument,
      keyId: isKey(parsed.keyId) ? parsed.keyId : DEFAULTS.keyId,
      degree: typeof parsed.degree === 'number' && parsed.degree >= 0 && parsed.degree <= 6 ? parsed.degree : 0,
      tab: isTab(parsed.tab) ? parsed.tab : DEFAULTS.tab,
      hideNames: parsed.hideNames === true,
      offset: typeof parsed.offset === 'number' && parsed.offset >= -11 && parsed.offset <= 11 ? parsed.offset : 0,
      compare: parsed.compare === true,
      progressionId,
      progressionIndex:
        typeof parsed.progressionIndex === 'number' && parsed.progressionIndex >= 0 && parsed.progressionIndex <= 3
          ? parsed.progressionIndex
          : null,
    };
  } catch {
    return DEFAULTS;
  }
}

type Store = Persisted & {
  setInstrument: (instrument: Instrument) => void;
  setKeyId: (keyId: KeyId) => void;
  setDegree: (degree: number) => void;
  setTab: (tab: TabId) => void;
  setHideNames: (hideNames: boolean) => void;
  setCompare: (compare: boolean) => void;
  stepOffset: (direction: -1 | 1) => void;
  selectTarget: (target: KeyId) => void;
  resetTranspose: () => void;
  loadProgression: (id: string) => void;
  advanceProgression: (direction: -1 | 1) => void;
  clearProgression: () => void;
  soundingKey: KeyId;
};

const StoreContext = createContext<Store | null>(null);

export function Provider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const value = useMemo<Store>(() => {
    const patch = (partial: Partial<Persisted>) => setState((current) => ({ ...current, ...partial }));
    const progression = PROGRESSIONS.find((item) => item.id === state.progressionId) ?? null;

    return {
      ...state,
      soundingKey: state.compare && state.offset !== 0 ? transposeKey(state.keyId, state.offset) : state.keyId,
      setInstrument: (instrument) => patch({ instrument }),
      setKeyId: (keyId) => patch({ keyId }),
      setDegree: (degree) => {
        const found = progression ? progression.degrees.indexOf(degree) : -1;
        patch({ degree, progressionIndex: found === -1 ? null : found });
      },
      setTab: (tab) => patch({ tab }),
      setHideNames: (hideNames) => patch({ hideNames }),
      setCompare: (compare) => patch({ compare: compare && state.offset !== 0 }),
      stepOffset: (direction) => {
        const nextRaw = state.offset + direction;
        const offset = nextRaw > 11 || nextRaw < -11 ? 0 : nextRaw;
        patch({ offset, compare: offset !== 0 });
      },
      selectTarget: (target) => {
        let delta = (keyPc(target) - keyPc(state.keyId) + 12) % 12;
        if (delta > 6) delta -= 12;
        patch({ offset: delta, compare: delta !== 0 });
      },
      resetTranspose: () => patch({ offset: 0, compare: false }),
      loadProgression: (id) => {
        const next = PROGRESSIONS.find((item) => item.id === id);
        if (!next) return;
        patch({
          progressionId: id,
          progressionIndex: 0,
          degree: next.degrees[0],
          tab: 'practice',
        });
      },
      advanceProgression: (direction) => {
        if (!progression) return;
        const length = progression.degrees.length;
        const start = state.progressionIndex ?? (direction === 1 ? -1 : 0);
        const progressionIndex = (start + direction + length) % length;
        patch({ progressionIndex, degree: progression.degrees[progressionIndex] });
      },
      clearProgression: () => patch({ progressionId: null, progressionIndex: null }),
    };
  }, [state]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside Provider');
  return store;
}
