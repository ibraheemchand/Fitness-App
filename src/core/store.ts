import { produce } from 'immer';
import { create } from 'zustand';
import type { Diary, ISODate } from '../contracts/types';
import { makeOwn, makeSample, SAMPLE_TODAY } from '../fixtures/sample';
import { localTime, localToday } from './dates';
import { clearDiary, loadDiary, loadMeta, onOtherTab, saveDiary, saveMeta, storageAvailable, type Meta, type Workspace } from './storage';

export interface Toast { id: number; text: string; undo?: () => void }

interface State {
  meta: Meta;
  diary: Diary;
  today: ISODate;
  /** The day being viewed; shared by Today, Food and Progress. */
  date: ISODate;
  memoryOnly: boolean;
  recovered: boolean;
  toast: Toast | null;
}

const boot = (): State => {
  const meta = loadMeta();
  const w = meta.workspace ?? 'own';
  const { diary, recovered } = loadDiary(w);
  const today = w === 'sample' ? SAMPLE_TODAY : localToday();
  return {
    meta, diary: diary ?? (w === 'sample' ? makeSample() : makeOwn()), today,
    date: meta.workspace && meta.date ? meta.date : today, memoryOnly: !storageAvailable(), recovered, toast: null,
  };
};

export const useStore = create<State>(() => boot());
const { getState: get, setState: set } = useStore;

const persist = (diary: Diary) => {
  const w = get().meta.workspace;
  if (w && !saveDiary(w, diary) && !get().memoryOnly) set({ memoryOnly: true });
};
const setMeta = (p: Partial<Meta>) => { const meta = { ...get().meta, ...p }; set({ meta }); saveMeta(meta); };

let toastId = 0;
export const toast = (text: string, undo?: () => void) => set({ toast: { id: ++toastId, text, undo } });
export const dismissToast = (id?: number) => { if (id === undefined || get().toast?.id === id) set({ toast: null }); };

/** Runs a recipe, saves it, and (with a message) offers a one-step Undo back to the exact prior state. */
export const act = (recipe: (d: Diary) => void, message?: string) => {
  const before = get().diary;
  const after = produce(before, (d) => { recipe(d); });
  if (after === before) return;
  set({ diary: after });
  persist(after);
  if (message) toast(message, () => {
    if (get().diary !== after) { toast('Something changed since then, so there is nothing to undo.'); return; }
    set({ diary: before }); persist(before); toast('Undone');
  });
  // A newer silent change makes an older Undo unsafe, so retire it.
  else if (get().toast?.undo) set({ toast: null });
};

export const clock = () => {
  const own = get().meta.workspace !== 'sample';
  return { date: get().today, time: own ? localTime() : '14:30' };
};
export const setDate = (date: ISODate) => { set({ date }); setMeta({ date }); };
export const setTheme = (theme: Meta['theme']) => setMeta({ theme });
export const setReduceMotion = (reduceMotion: boolean) => setMeta({ reduceMotion });

/** Sample and own diaries are stored under different keys, so neither can overwrite the other. */
export const openWorkspace = (w: Workspace) => {
  const { diary, recovered } = loadDiary(w);
  const today = w === 'sample' ? SAMPLE_TODAY : localToday();
  set({ diary: diary ?? (w === 'sample' ? makeSample() : makeOwn()), today, date: today, recovered, toast: null });
  setMeta({ workspace: w, date: today });
  persist(get().diary);
};
export const createOwn = (setup: (d: Diary) => void) => {
  const diary = produce(makeOwn(), (d) => { setup(d); });
  const today = localToday();
  set({ diary, today, date: today, toast: null, recovered: false });
  setMeta({ workspace: 'own', date: today });
  persist(diary);
};
export const hasOwn = () => loadDiary('own').diary !== null || (!storageAvailable() && get().meta.workspace === 'own');
export const resetSample = () => {
  clearDiary('sample');
  if (get().meta.workspace === 'sample') openWorkspace('sample');
};
export const eraseOwn = () => { clearDiary('own'); setMeta({ workspace: null, date: null }); set({ diary: makeOwn(), toast: null }); };
export const leaveWorkspace = () => setMeta({ workspace: null });

if (typeof window !== 'undefined') {
  onOtherTab((w) => {
    if (w !== get().meta.workspace) return;
    const { diary } = loadDiary(w);
    if (diary) set({ diary, toast: null });
  });
  // Roll the real diary over at midnight or when the app comes back to the foreground.
  const roll = () => {
    if (get().meta.workspace !== 'own') return;
    const t = localToday();
    if (t !== get().today) { const follow = get().date === get().today; set({ today: t }); if (follow) setDate(t); }
  };
  document.addEventListener('visibilitychange', roll);
  setInterval(roll, 60_000);
}
