import { ChartNoAxesColumn, Dumbbell, House, Play, Utensils, UserRound, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { activeSession } from '../core/calc';
import { duration } from '../core/dates';
import { useStore } from '../core/store';
import { ToastHost } from '../ui/bits';
import { cx } from '../ui/kit';
import { Mark, Word } from '../ui/Logo';
import { spring, useNow, useStill } from '../ui/motion';
import { closeSheet, SheetHost } from '../ui/Sheet';
import { FoodScreen } from '../features/food/FoodScreen';
import { ReplayScreen } from '../features/replay/ReplayScreen';
import { SummaryScreen } from '../features/train/SummaryScreen';
import { TrainScreen } from '../features/train/TrainScreen';
import { RestRing, WorkoutScreen } from '../features/train/WorkoutScreen';
import { useAlerts } from './alerts';
import { paintSystemBars } from './native';
import { focusScreen, go, TABS, useRoute, type Route } from './nav';
import { Onboarding } from './Onboarding';
import { Settings } from './Settings';
import { Today } from './Today';

const ProgressScreen = lazy(() => import('../features/progress/ProgressScreen').then((m) => ({ default: m.ProgressScreen })));
const Loading = () => <div className="grid gap-5" role="status" aria-label="Loading">{[56, 120, 240, 240].map((h, i) => <div key={i} className="skeleton" style={{ height: h }} />)}</div>;

const TAB: Record<(typeof TABS)[number], { label: string; icon: LucideIcon }> = {
  today: { label: 'Today', icon: House }, food: { label: 'Food', icon: Utensils }, train: { label: 'Train', icon: Dumbbell }, progress: { label: 'Progress', icon: ChartNoAxesColumn },
};
const TITLE: Record<Route, string> = { today: 'Today', food: 'Food', train: 'Train', progress: 'Progress', profile: 'Profile and settings', replay: 'Replay', workout: 'Workout', summary: 'Workout finished' };
const tabOf = (r: Route) => (r === 'workout' || r === 'summary' ? 'train' : r === 'replay' ? 'today' : r);

const Splash = ({ onDone }: { onDone: () => void }) => {
  const still = useStill();
  useEffect(() => { const t = setTimeout(onDone, still ? 250 : 1050); return () => clearTimeout(t); }, [onDone, still]);
  return (
    <motion.div className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-5 bg-bg" exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.28 }} onPointerDown={onDone}>
      <div aria-hidden className="ambient absolute inset-x-0 top-0 h-1/2" />
      <Mark size={92} reveal />
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42, type: 'spring', stiffness: 260, damping: 22 }}><Word className="text-[34px]" /></motion.div>
    </motion.div>
  );
};

/** Keeps a running workout one tap away from every tab. */
const MiniPlayer = () => {
  const s = useStore((x) => activeSession(x.diary));
  const now = useNow(1000, Boolean(s));
  if (!s) return null;
  const sets = s.exercises.flatMap((x) => x.sets);
  return (
    <motion.button type="button" onClick={() => go('workout')} initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={spring} aria-label={`Resume ${s.name}`}
      className="mb-2 flex min-h-15 w-full items-center gap-3 rounded-[20px] bg-accent py-2 pl-4 pr-2.5 text-left text-on-accent shadow-(--shadow)">
      <span className="min-w-0 flex-1"><b className="block leading-tight">{s.name}</b><span className="tnum text-[13px] font-medium">{duration(now - s.startedAt)} · {sets.filter((t) => t.status === 'done').length} of {sets.length} sets</span></span>
      {s.rest ? <span className="rounded-full bg-surface text-ink"><RestRing rest={s.rest} size={46} /></span> : null}
      <span className="flex min-h-11 items-center gap-1.5 rounded-[14px] bg-on-accent px-4 font-bold text-accent"><Play size={15} className="fill-current" aria-hidden />Resume</span>
    </motion.button>
  );
};

const Tabs = ({ route, side }: { route: Route; side?: boolean }) => {
  const cur = tabOf(route);
  return (
    <nav aria-label="Main" className={side ? 'grid gap-1' : 'grid grid-cols-4'}>
      {TABS.map((t) => { const { label, icon: I } = TAB[t]; const on = cur === t; return (
        <button key={t} type="button" aria-current={on ? 'page' : undefined} onClick={() => go(t)} className={cx('relative flex items-center', side ? 'min-h-12 gap-3 rounded-2xl px-4 text-[15px]' : 'min-h-15 flex-col justify-center gap-1 text-[12px]', on ? 'font-bold text-ink' : 'font-semibold text-mute')}>
          {on && (side ? <motion.span layoutId="side" transition={spring} className="absolute inset-0 rounded-2xl bg-raised" /> : <motion.span layoutId="tab" transition={spring} className="absolute top-0 h-[5px] w-9 rounded-[2px] bg-ring" style={{ skewX: -18 }} />)}
          <motion.span className="relative" animate={{ y: on && !side ? 1 : 0, scale: on ? 1.08 : 1 }} transition={spring}><I size={22} strokeWidth={on ? 2.6 : 2} className={on ? 'text-accent-ink' : ''} aria-hidden /></motion.span><span className="relative">{label}</span>
        </button>); })}
    </nav>
  );
};

export const App = () => {
  const route = useRoute();
  const { meta, memoryOnly, recovered } = useStore();
  const still = useStill();
  const [splash, setSplash] = useState(() => { try { if (sessionStorage.getItem('sr-splash')) return false; sessionStorage.setItem('sr-splash', '1'); } catch { /* show it */ } return true; });
  const [endSplash] = useState(() => () => setSplash(false));
  const prev = useRef(route);
  const order: Route[] = ['today', 'food', 'train', 'progress', 'profile'];
  const dir = Math.sign(order.indexOf(tabOf(route)) - order.indexOf(tabOf(prev.current))) || 1;
  useEffect(() => {
    if (prev.current !== route) {
      // The tab bar stays put, so focus may stay there. Anything else is leaving with the old screen.
      const a = document.activeElement;
      if (!a || a === document.body || !a.closest('nav, aside') || a.closest('main')) focusScreen();
      document.title = `${TITLE[route]} · Waykau`;
    }
    prev.current = route; closeSheet(); scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)');
    const f = () => { const l = meta.theme === 'light' || (meta.theme === 'system' && mq.matches); document.documentElement.dataset.theme = l ? 'light' : 'dark'; document.querySelector('meta[name="theme-color"]')?.setAttribute('content', l ? '#f2f5ed' : '#080d0a'); paintSystemBars(l); };
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [meta.theme]);
  useAlerts();

  const focus = route === 'workout' || route === 'summary' || route === 'replay';
  const screen = { today: <Today />, food: <FoodScreen />, train: <TrainScreen />, progress: <Suspense fallback={<Loading />}><ProgressScreen /></Suspense>, profile: <Settings />, replay: <ReplayScreen />, workout: <WorkoutScreen />, summary: <SummaryScreen /> }[route];

  return (
    <MotionConfig reducedMotion={meta.reduceMotion ? 'always' : 'user'}>
      <div data-still={still || undefined}>
        {!meta.workspace ? <Onboarding key="on" /> : (
          <div className="lg:pl-[232px]">
            <aside className="fixed inset-y-0 left-0 hidden w-[232px] flex-col justify-between border-r border-line p-4 lg:flex">
              <div><div className="mb-7 flex items-center gap-2.5 px-2 pt-2"><Mark size={32} /><Word className="text-[19px]" /></div><Tabs route={route} side /></div>
              <div>{route !== 'workout' && <AnimatePresence><MiniPlayer /></AnimatePresence>}<button type="button" aria-current={route === 'profile' ? 'page' : undefined} onClick={() => go('profile')} className={cx('flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 font-semibold', route === 'profile' ? 'bg-raised text-ink' : 'text-mute')}><UserRound size={21} aria-hidden />Profile</button></div>
            </aside>
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:pt-6">
              {!focus && (
                <header className="flex items-center justify-between pb-2 pt-[max(10px,env(safe-area-inset-top))] lg:hidden">
                  <span className="flex items-center gap-2"><Mark size={27} /><Word /></span>
                  <span className="flex items-center gap-1">{meta.workspace === 'sample' && <span className="rounded-full bg-raised px-2.5 py-1 text-[12px] font-bold">Sample data</span>}
                    <button type="button" aria-label="Profile and settings" aria-current={route === 'profile' ? 'page' : undefined} onClick={() => go('profile')} className={cx('-mr-2 grid size-11 place-items-center rounded-full', route === 'profile' && 'text-accent-ink')}><UserRound size={22} aria-hidden /></button></span>
                </header>
              )}
              {memoryOnly && <p role="alert" className="mb-3 rounded-2xl border border-warn px-4 py-2.5 text-[14px]"><b className="text-warn">Not saving.</b> This browser is blocking storage, or it is full. Changes last until you close the page.</p>}
              {recovered && <p role="alert" className="mb-3 rounded-2xl border border-warn px-4 py-2.5 text-[14px]"><b className="text-warn">Started fresh.</b> The saved diary couldn’t be read. The unreadable copy is kept in this browser’s storage.</p>}
              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                <motion.main key={route} data-route={route} initial={focus ? { opacity: 0, y: 28 } : { opacity: 0, x: dir * 34 }} animate={{ opacity: 1, x: 0, y: 0 }} exit={{ opacity: 0 }} transition={{ ...spring, opacity: { duration: 0.16 } }}
                  className={cx(focus ? 'pt-[max(10px,env(safe-area-inset-top))]' : 'pb-52 pt-1 lg:pb-16')}>{screen}</motion.main>
              </AnimatePresence>
            </div>
            {!focus && (
              <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden [&>*]:pointer-events-auto">
                <div className="mx-auto max-w-md"><AnimatePresence><MiniPlayer /></AnimatePresence><div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-(--shadow)"><Tabs route={route} /></div></div>
              </div>
            )}
          </div>
        )}
        <SheetHost />
        <ToastHost at={route === 'workout' ? 'workout' : route === 'replay' ? 'dock' : 'tabs'} />
        <AnimatePresence>{splash && <Splash onDone={endSplash} />}</AnimatePresence>
      </div>
    </MotionConfig>
  );
};
