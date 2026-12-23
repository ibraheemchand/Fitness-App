import { useSyncExternalStore } from 'react';

export const ROUTES = ['today', 'food', 'train', 'progress', 'profile', 'replay', 'workout', 'summary'] as const;
export type Route = (typeof ROUTES)[number];
export const TABS = ['today', 'food', 'train', 'progress'] as const;

const read = (): Route => {
  const h = location.hash.slice(1) as Route;
  return ROUTES.includes(h) ? h : 'today';
};
let route = read();
const subs = new Set<() => void>();
addEventListener('hashchange', () => { route = read(); subs.forEach((f) => f()); });

export const go = (r: Route, replace = false) => {
  if (read() === r) return;
  if (replace) { history.replaceState(null, '', `#${r}`); route = r; subs.forEach((f) => f()); } else location.hash = r;
};
/** Moves focus to the current screen's heading, so keyboard and screen reader users land on what changed. */
export const focusScreen = () => {
  const main = document.querySelector<HTMLElement>(`main[data-route="${route}"]`);
  const el = main?.querySelector<HTMLElement>('h1') ?? main;
  if (!el) return;
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
};
export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => route);
