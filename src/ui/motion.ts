import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { useStore } from '../core/store';

export const spring = { type: 'spring', stiffness: 420, damping: 34 } as const;
export const soft = { type: 'spring', stiffness: 210, damping: 25 } as const;
/** The Replay "tow": meals follow the workout a beat behind, with a little give. */
export const tow = { type: 'spring', stiffness: 150, damping: 17, mass: 0.9 } as const;

/** True when either the OS or the in-app switch asks for less motion. */
export const useStill = () => {
  const os = useReducedMotion();
  return useStore((s) => s.meta.reduceMotion) || Boolean(os);
};

/** Counts from the previous value to the next one. Jumps straight there under reduced motion. */
export const useCount = (value: number, dur = 0.7) => {
  const still = useStill();
  const [shown, setShown] = useState(still ? value : 0);
  const from = useRef(still ? value : 0);
  useEffect(() => {
    if (still) { from.current = value; setShown(value); return; }
    const c = animate(from.current, value, { duration: dur, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { from.current = v; setShown(v); } });
    return () => c.stop();
  }, [value, still, dur]);
  return shown;
};

export const useNow = (ms = 500, on = true) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms, on]);
  return now;
};
