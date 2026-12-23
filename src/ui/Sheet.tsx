import { X } from 'lucide-react';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import { focusScreen } from '../app/nav';
import { dismissToast } from '../core/store';
import { IconBtn } from './kit';
import { soft } from './motion';

interface SheetSpec { key: number; title: string; body: ReactNode; tall?: boolean }
const useSheet = create<{ sheet: SheetSpec | null }>(() => ({ sheet: null }));
let key = 0;
let opener: HTMLElement | null = null;
export const openSheet = (title: string, body: ReactNode, opts: { tall?: boolean } = {}) => {
  if (!useSheet.getState().sheet) opener = document.activeElement as HTMLElement | null;
  dismissToast(); // a toast must never sit on top of a sheet's buttons
  useSheet.setState({ sheet: { key: ++key, title, body, ...opts } });
};
export const closeSheet = () => useSheet.setState({ sheet: null });
export const sheetOpen = () => useSheet.getState().sheet !== null;
export const useSheetOpen = () => useSheet((s) => s.sheet !== null);

const rescue = (free: () => boolean) => { if (free()) focusScreen(); };
const FOCUS = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

const Panel = ({ s }: { s: SheetSpec }) => {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, [s.key]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
      if (e.key !== 'Tab' || !ref.current) return;
      const els = [...ref.current.querySelectorAll<HTMLElement>(FOCUS)].filter((x) => x.offsetParent !== null);
      if (!els.length) return;
      const [a, z] = [els[0], els[els.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey && (at === a || at === ref.current)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && at === z) { e.preventDefault(); a.focus(); }
      else if (!ref.current.contains(at)) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, []);
  // Return focus to whatever opened the sheet, if it is still on the page.
  useEffect(() => () => {
    const o = opener;
    const free = () => !useSheet.getState().sheet && (!document.activeElement || document.activeElement === document.body);
    setTimeout(() => { if (free() && o?.isConnected) o.focus({ preventScroll: true }); rescue(free); }, 0);
    // The opener may itself be on its way out, for example a planned meal that was just logged.
    setTimeout(() => rescue(free), 700);
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={closeSheet} />
      <motion.div
        ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.03, bottom: 0.9 }}
        onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) closeSheet(); }}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '105%' }} transition={soft}
        className={`relative flex w-full max-w-[560px] flex-col rounded-t-[30px] border border-line bg-surface shadow-(--shadow) outline-none md:rounded-[30px] ${s.tall ? 'h-[92dvh] md:h-[84dvh]' : 'max-h-[92dvh]'}`}
      >
        <div className="touch-none px-5 pt-2.5" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('button')) drag.start(e); }}>
          <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-line md:invisible" />
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 id={id} className="text-[20px] font-bold">{s.title}</h2>
            <IconBtn label="Close" icon={X} onClick={closeSheet} className="-mr-2" />
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))]">{s.body}</div>
      </motion.div>
    </div>
  );
};
export const SheetHost = () => {
  const s = useSheet((x) => x.sheet);
  return <AnimatePresence>{s && <Panel key="sheet" s={s} />}</AnimatePresence>;
};

/** In-app confirmation; native dialogs are blocked in many embedded previews. */
export const confirmSheet = (title: string, text: string, yes: string, onYes: () => void, danger = true) =>
  openSheet(title, (
    <div className="pb-2">
      <p className="mb-5 text-mute">{text}</p>
      <div className="grid gap-2">
        <button type="button" onClick={() => { closeSheet(); onYes(); }} className={`min-h-13 rounded-2xl font-bold ${danger ? 'bg-danger text-bg' : 'bg-accent text-on-accent'}`}>{yes}</button>
        <button type="button" onClick={closeSheet} className="min-h-13 rounded-2xl bg-raised font-semibold">Keep things as they are</button>
      </div>
    </div>
  ));
