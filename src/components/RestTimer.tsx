import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { clock, useNow } from '../hooks/useNow';
import { chime } from '../lib/audio';
import { useStore } from '../store/useStore';

/** Floating countdown ring. Mounted globally so it survives tab changes. */
export function RestTimer() {
  const { restEndsAt, restTotal, adjustRest, stopRest } = useStore();
  const now = useNow(200);
  const left = restEndsAt ? Math.max(0, (restEndsAt - now) / 1000) : 0;

  useEffect(() => {
    if (restEndsAt && left === 0) {
      if (Date.now() - restEndsAt < 5000) chime(); // stay quiet for stale timers after a reload
      stopRest();
    }
  }, [restEndsAt, left, stopRest]);

  const R = 26, C = 2 * Math.PI * R;
  return (
    <AnimatePresence>
      {restEndsAt && (
        <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center gap-3 rounded-3xl border border-cyan/30 bg-[#101419]/95 p-3 shadow-[0_0_40px_rgba(6,182,212,0.25)] backdrop-blur-xl">
          <div className="relative h-16 w-16 shrink-0" role="timer" aria-label="Rest time remaining">
            <svg viewBox="0 0 64 64" className="-rotate-90">
              <circle cx="32" cy="32" r={R} fill="none" strokeWidth="5" className="stroke-white/10" />
              <circle cx="32" cy="32" r={R} fill="none" strokeWidth="5" strokeLinecap="round" stroke="#06B6D4"
                strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, left / restTotal))} />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-sm font-semibold tabular-nums">{clock(Math.ceil(left))}</span>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
            <button className="btn-ghost !px-1" onClick={() => adjustRest(-15)}>-15s</button>
            <button className="btn-ghost !px-1" onClick={() => adjustRest(30)}>+30s</button>
            <button className="btn bg-cyan !px-1 text-obsidian" onClick={stopRest}>Skip</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
