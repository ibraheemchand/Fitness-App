import { Table2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from './kit';

export interface Pt { key: string; label: string; v: number | null; /** second series, e.g. rolling mean */ w?: number | null; note?: string }

const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
};
const ticks = (lo: number, hi: number, n = 3) => {
  const raw = (hi - lo) / n || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const st = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const a = Math.floor(lo / st + 1e-9) * st;
  const out: number[] = [];
  for (let t = a; t < hi + st * 0.999; t += st) out.push(Number(t.toFixed(6)));
  return out;
};

interface Props {
  data: Pt[]; kind: 'line' | 'bar'; fmt: (v: number) => string; name: string; wName?: string; color?: string;
  target?: { v: number; label: string } | null; selected?: string | null; onSelect?: (key: string) => void; height?: number;
}

/** One small SVG chart used everywhere: thin marks, one axis, crosshair and tooltip, arrow-key access. */
export const Chart = ({ data, kind, fmt, name, wName, color = 'var(--ring)', target, selected, onSelect, height = 176 }: Props) => {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const tip = useId();
  const vals = data.flatMap((d) => [d.v, d.w]).filter((x): x is number => x != null);
  if (target) vals.push(target.v);
  const lo0 = kind === 'bar' ? 0 : Math.min(...vals);
  const hi0 = Math.max(...vals);
  const pad = kind === 'line' ? Math.max((hi0 - lo0) * 0.12, 0.2) : 0;
  const ts = vals.length ? ticks(lo0 - pad, hi0 + pad) : [0, 1];
  const [lo, hi] = [ts[0], ts[ts.length - 1]];
  const L = 40, R = 10, T = 10, B = 22;
  const iw = Math.max(1, W - L - R), ih = height - T - B;
  const band = iw / Math.max(1, data.length);
  const X = (i: number) => L + band * (i + 0.5);
  const Y = (v: number) => T + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const path = (k: 'v' | 'w') => data.reduce((p, d, i) => (d[k] == null ? p : `${p}${p ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(d[k]!).toFixed(1)}`), '');
  const at = (e: PointerEvent) => {
    const x = e.clientX - ref.current!.getBoundingClientRect().left - L;
    return Math.min(data.length - 1, Math.max(0, Math.floor(x / band)));
  };
  const selI = data.findIndex((d) => d.key === selected);
  const cur = hover ?? (selI >= 0 ? selI : null);
  const c = cur === null ? null : data[cur];
  const onKey = (e: KeyboardEvent) => {
    const from = cur ?? data.length - 1;
    const n = e.key === 'ArrowLeft' ? from - 1 : e.key === 'ArrowRight' ? from + 1 : null;
    if (n === null || !data[n]) return;
    e.preventDefault(); setHover(null); if (onSelect) onSelect(data[n].key); else setHover(n);
  };
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 62)));
  const bw = Math.min(22, Math.max(3, band - Math.min(6, band * 0.35)));
  const describe = (d: Pt) => [d.label, d.v == null ? 'no entry' : `${name} ${fmt(d.v)}`, wName && d.w != null ? `${wName} ${fmt(d.w)}` : '', d.note].filter(Boolean).join(', ');
  return (
    <div ref={ref} className="relative select-none" style={{ height }} role={onSelect ? 'slider' : 'img'} tabIndex={0} aria-label={`${name} chart. Use left and right arrow keys.`}
      {...(onSelect ? { 'aria-valuemin': 0, 'aria-valuemax': data.length - 1, 'aria-valuenow': Math.max(0, cur ?? 0), 'aria-valuetext': c ? describe(c) : 'No day selected' } : { 'aria-describedby': tip })}
      onKeyDown={onKey} onPointerMove={(e) => setHover(at(e))} onPointerLeave={() => setHover(null)} onClick={(e) => { if (onSelect && data.length) onSelect(data[at(e as unknown as PointerEvent)].key); }}>
      {W > 0 && (
        <svg width={W} height={height} className="block" aria-hidden>
          {ts.map((t) => (
            <g key={t}><line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="var(--line)" /><text x={L - 7} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="var(--mute)" className="tnum">{t >= 10000 ? `${t / 1000}K` : t.toLocaleString('en-GB')}</text></g>
          ))}
          {data.map((d, i) => ((data.length - 1 - i) % every === 0 ? <text key={d.key} x={i === data.length - 1 && X(i) + 20 > W ? W - 2 : X(i)} y={height - 5} textAnchor={i === data.length - 1 && X(i) + 20 > W ? 'end' : 'middle'} fontSize="11" fill={i === selI ? 'var(--ink)' : 'var(--mute)'} fontWeight={i === selI ? 700 : 500}>{d.label}</text> : null))}
          {cur !== null && <rect x={X(cur) - band / 2} y={T} width={band} height={ih} rx="6" fill="var(--raised)" opacity={0.75} />}
          {kind === 'bar' && data.map((d, i) => d.v ? (
            <motion.path key={d.key} fill={color} opacity={cur === null || cur === i ? 1 : 0.6}
              initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: 'spring', stiffness: 150, damping: 22, delay: i * 0.012 }} style={{ transformOrigin: `${X(i)}px ${Y(0)}px`, transformBox: 'view-box' }}
              d={(() => { const x = X(i) - bw / 2, y = Y(d.v), h = Y(0) - y, r = Math.min(4, bw / 2, h); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${y + h}Z`; })()} />
          ) : null)}
          {target && <g><line x1={L} x2={W - R} y1={Y(target.v)} y2={Y(target.v)} stroke="var(--mute)" strokeWidth="1.5" strokeDasharray="6 4" /><text x={W - R} y={Y(target.v) - 5} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--ink)" stroke="var(--surface)" strokeWidth="4" paintOrder="stroke">{target.label}</text></g>}
          {kind === 'line' && (
            <>
              {(() => { const main = wName ? path('w') : path('v'); return <motion.path key={main.length} d={main} fill="none" stroke={color} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.3, 0.7, 0.2, 1] }} />; })()}
              {data.map((d, i) => d.v == null ? null : (
                <motion.circle key={d.key} cx={X(i)} cy={Y(d.v)} r={i === cur ? 5.5 : wName ? 3 : 4} fill={wName ? 'var(--mute)' : color} stroke="var(--surface)" strokeWidth="2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 + i * 0.015 }} />
              ))}
              {c?.w != null && wName && <circle cx={X(cur!)} cy={Y(c.w)} r="5" fill={color} stroke="var(--surface)" strokeWidth="2" />}
            </>
          )}
        </svg>
      )}
      {c && hover !== null && (
        <div id={tip} className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-[13px] leading-snug text-bg shadow-(--shadow)" style={X(cur!) > W / 2 ? { right: W - X(cur!) + 12 } : { left: X(cur!) + 12 }}>
          <b>{c.label}</b><br />{c.v == null ? 'No entry' : `${name}: ${fmt(c.v)}`}{wName && c.w != null && <><br />{wName}: {fmt(c.w)}</>}{c.note && <><br />{c.note}</>}
        </div>
      )}
      <span className="sr-only" aria-live="polite">{c && hover === null ? describe(c) : ''}</span>
    </div>
  );
};

export const Legend = ({ items }: { items: { label: string; color: string; dot?: boolean }[] }) => (
  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-mute">
    {items.map((i) => <span key={i.label} className="inline-flex items-center gap-1.5"><span className={i.dot ? 'size-2 rounded-full' : 'h-[3px] w-4 rounded-full'} style={{ background: i.color }} />{i.label}</span>)}
  </div>
);

/** Wraps a chart with its headline and a plain table of the same numbers. */
export const ChartCard = ({ title, value, sub, legend, children, rows, cols, className, control }: {
  title: string; value?: ReactNode; sub?: ReactNode; legend?: ReactNode; children: ReactNode; cols: string[]; rows: string[][]; className?: string; control?: ReactNode;
}) => {
  const [table, setTable] = useState(false);
  return (
    <section className={cx('min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-5', className)}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0"><h2 className="text-[15px] font-bold">{title}</h2>{value && <div className="mt-1 text-[28px] big">{value}</div>}{sub && <p className="mt-1.5 text-[13px] text-mute">{sub}</p>}</div>
        <button type="button" aria-pressed={table} onClick={() => setTable(!table)} className={cx('flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold', table ? 'bg-raised text-ink' : 'text-mute')}><Table2 size={15} aria-hidden />{table ? 'Chart' : 'Table'}</button>
      </div>
      {control}
      {table ? (
        <div className="max-h-56 overflow-y-auto" tabIndex={0} role="region" aria-label={`${title} table`}>
          <table className="w-full text-[13px] tnum"><thead><tr>{cols.map((c, i) => <th key={c} className={cx('sticky top-0 bg-surface py-1.5 font-semibold text-mute', i ? 'text-right' : 'text-left')}>{c}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r.join()} className="border-t border-line">{r.map((x, i) => <td key={cols[i]} className={cx('py-1.5', i ? 'text-right' : 'text-left')}>{x}</td>)}</tr>)}</tbody></table>
        </div>
      ) : <>{legend}{children}</>}
    </section>
  );
};
