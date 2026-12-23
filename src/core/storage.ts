import type { Diary } from '../contracts/types';

/** Browser-local persistence. Swap this file for Supabase or Firebase later; nothing else touches storage. */
export type Workspace = 'sample' | 'own';
// The app was first called SetReplay. The old prefix stays so diaries saved under it still open.
const KEY = { sample: 'setreplay:v1:sample', own: 'setreplay:v1:own', meta: 'setreplay:v1:meta' } as const;
export interface Meta { workspace: Workspace | null; theme: 'dark' | 'light' | 'system'; reduceMotion: boolean; date: string | null }

let ok = true;
try {
  localStorage.setItem('setreplay:probe', '1');
  localStorage.removeItem('setreplay:probe');
} catch { ok = false; }
export const storageAvailable = () => ok;

const write = (k: string, v: unknown): boolean => {
  if (!ok) return false;
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
};
const ARRAYS = ['customFoods', 'customExercises', 'favourites', 'entries', 'weighIns', 'routines', 'sessions', 'plans', 'templates', 'completeDays'] as const;
export const validDiary = (x: unknown): x is Diary => {
  const d = x as Diary | null;
  return Boolean(d && typeof d === 'object' && d.schema === 1 && d.profile && d.settings && ARRAYS.every((k) => Array.isArray(d[k])));
};
/** Unreadable data is set aside under a backup key instead of being silently overwritten. */
export const loadDiary = (w: Workspace): { diary: Diary | null; recovered: boolean } => {
  if (!ok) return { diary: null, recovered: false };
  const raw = localStorage.getItem(KEY[w]);
  if (!raw) return { diary: null, recovered: false };
  try {
    const d: unknown = JSON.parse(raw);
    if (validDiary(d)) return { diary: d, recovered: false };
  } catch { /* fall through */ }
  try { localStorage.setItem(`${KEY[w]}:unreadable`, raw); } catch { /* full */ }
  return { diary: null, recovered: true };
};
export const saveDiary = (w: Workspace, d: Diary) => write(KEY[w], d);
export const clearDiary = (w: Workspace) => { if (ok) { localStorage.removeItem(KEY[w]); localStorage.removeItem(`${KEY[w]}:unreadable`); } };
export const loadMeta = (): Meta => {
  const base: Meta = { workspace: null, theme: 'dark', reduceMotion: false, date: null };
  if (!ok) return base;
  try { return { ...base, ...JSON.parse(localStorage.getItem(KEY.meta) ?? '{}') }; } catch { return base; }
};
export const saveMeta = (m: Meta) => write(KEY.meta, m);
export const onOtherTab = (fn: (w: Workspace) => void) =>
  addEventListener('storage', (e) => { if (e.key === KEY.sample) fn('sample'); if (e.key === KEY.own) fn('own'); });
