import { useEffect, useRef } from 'react';
import { clearRest } from '../core/actions';
import { activeSession, plannedOn } from '../core/calc';
import { toMin } from '../core/dates';
import { act, clock, toast, useStore } from '../core/store';

export const beep = () => {
  try {
    const ctx = new AudioContext();
    [0, 0.18].forEach((t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.15);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.16);
    });
    setTimeout(() => void ctx.close(), 800);
  } catch { /* audio blocked */ }
};

/** Watches the stored end time, so rest finishes correctly from any tab or after a reload. */
export const useAlerts = () => {
  const ends = useStore((s) => activeSession(s.diary)?.rest?.endsAt);
  useEffect(() => {
    if (!ends) return;
    const h = setTimeout(() => {
      const { settings } = useStore.getState().diary;
      const fresh = Date.now() - ends < 3000;
      act(clearRest);
      if (!fresh) return;
      if (settings.restVibrate) navigator.vibrate?.([120, 60, 120]);
      if (settings.restSound) beep();
      toast('Rest is over. Next set');
    }, Math.max(0, ends - Date.now()));
    return () => clearTimeout(h);
  }, [ends]);

  const told = useRef(new Set<string>());
  useEffect(() => {
    const check = () => {
      const { diary, meta } = useStore.getState();
      if (meta.workspace !== 'own' || !diary.settings.mealNudges) return;
      const c = clock();
      const due = plannedOn(diary, c.date).find((p) => p.meal.status === 'pending' && toMin(c.time) >= toMin(p.time) && toMin(c.time) - toMin(p.time) < 60 && !told.current.has(p.meal.id));
      if (due && !useStore.getState().toast) { told.current.add(due.meal.id); toast(`${due.meal.snap.name} is planned for ${due.time}`); }
    };
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, []);
};
