import { motion } from 'motion/react';

export const Mark = ({ size = 32, reveal }: { size?: number; reveal?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
    <motion.rect width="32" height="32" rx="9" fill="#c9f53c" initial={reveal ? { scale: 0.4, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} style={{ transformOrigin: 'center' }} />
    {['M12 9h6l-5 14H7z', 'M20 9h6l-5 14h-6z'].map((d, i) => (
      <motion.path key={d} d={d} fill="#0f2119" initial={reveal ? { x: -22, opacity: 0 } : false} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 17, delay: 0.22 + i * 0.11 }} />
    ))}
  </svg>
);
export const Word = ({ className = 'text-[17px]' }: { className?: string }) => <span className={`font-extrabold tracking-[-0.045em] ${className}`}>SetReplay</span>;
