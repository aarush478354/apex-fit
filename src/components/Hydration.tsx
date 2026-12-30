import { AnimatePresence, motion } from 'framer-motion';
import { Droplets } from 'lucide-react';
import { useEffect } from 'react';
import { useNow } from '../hooks/useNow';
import { useStore } from '../store/useStore';

const MSG = 'Time to hydrate! Drink 300ml of water to keep your muscle recovery optimized.';

/** Runs while the app is open. Closed-app reminders need a service worker plus a push server. */
export function Hydration() {
  const { nextNudge, addWater, snooze } = useStore();
  const due = useNow(1000) >= nextNudge;

  useEffect(() => {
    if (!due) return;
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('APEX FIT', { body: MSG, tag: 'water' });
    } catch { /* some mobile browsers only allow service-worker notifications */ }
  }, [due]);

  return (
    <AnimatePresence>
      {due && (
        <motion.div role="status" initial={{ y: -200 }} animate={{ y: 0 }} exit={{ y: -220 }}
          className="fixed inset-x-3 top-3 z-40 mx-auto max-w-md rounded-3xl border border-cyan/30 bg-[#101419]/95 p-4 shadow-2xl backdrop-blur-xl">
          <p className="flex gap-3 text-sm"><Droplets className="shrink-0 text-cyan" />{MSG}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button className="btn bg-cyan text-obsidian" onClick={() => addWater(250)}>+250ml</button>
            <button className="btn bg-cyan text-obsidian" onClick={() => addWater(500)}>+500ml</button>
            <button className="btn-ghost" onClick={() => snooze(15)}>Snooze</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
