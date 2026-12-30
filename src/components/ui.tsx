import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose(): void; title: string; children: ReactNode }) {
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-[#121216] p-4 sm:rounded-3xl"
            initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button className="btn-ghost w-11 !px-0" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Pills<T extends string | number>({ items, value, onChange, label = String }:
  { items: readonly T[]; value: NoInfer<T>; onChange(v: NoInfer<T>): void; label?(v: NoInfer<T>): string }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {items.map((i) => (
        <button key={i} onClick={() => onChange(i)} aria-pressed={i === value}
          className={`btn shrink-0 !rounded-full border ${i === value ? 'border-transparent bg-zinc-100 text-obsidian' : 'border-white/10 bg-white/5 text-zinc-400'}`}>
          {label(i)}
        </button>
      ))}
    </div>
  );
}
