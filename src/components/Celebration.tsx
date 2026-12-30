import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import { useStore } from '../store/useStore';

const COLORS = ['#10B981', '#06B6D4', '#8B5CF6', '#FBBF24'];

export function Celebration() {
  const { pr, clearPr } = useStore();
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {pr && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-black/70 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={clearPr}>
          <motion.div role="dialog" aria-modal="true" aria-label="New personal record" initial={{ scale: 0.7 }} animate={{ scale: 1 }}
            className="glass w-full max-w-xs !bg-[#141418] p-6 text-center [grid-area:1/1]" onClick={(e) => e.stopPropagation()}>
            <Trophy size={44} className="mx-auto text-amber-400" />
            <h2 className="mt-3 text-xl font-bold">New personal record</h2>
            <p className="mt-1 text-zinc-400">{pr.exercise}</p>
            <p className="mt-3 text-sm text-zinc-500">{pr.kind}</p>
            <p className="text-xl font-semibold text-emerald">{pr.value}</p>
            <button className="btn-primary mt-5 w-full" onClick={clearPr}>Keep going</button>
          </motion.div>
          {!reduced && Array.from({ length: 44 }, (_, i) => {
            const a = (i / 44) * Math.PI * 2, d = 110 + (i % 5) * 34;
            return (
              <motion.i key={i} className="pointer-events-none h-3 w-1.5 rounded-sm [grid-area:1/1]" style={{ background: COLORS[i % 4] }}
                initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 160, rotate: 360 + i * 20, opacity: 0 }}
                transition={{ duration: 1.5, ease: 'easeOut' }} />
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
