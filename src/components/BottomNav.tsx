import { motion } from 'framer-motion';
import { Apple, Camera, Dumbbell, NotebookPen } from 'lucide-react';

export const TABS = [
  { id: 'train', label: 'Train', Icon: Dumbbell },
  { id: 'lifts', label: 'My Lifts', Icon: NotebookPen },
  { id: 'photos', label: 'Photos', Icon: Camera },
  { id: 'fuel', label: 'Fuel', Icon: Apple },
] as const;
export type Tab = (typeof TABS)[number]['id'];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange(t: Tab): void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-obsidian/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => onChange(id)} aria-current={tab === id ? 'page' : undefined}
            className={`relative flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs transition active:scale-90 ${tab === id ? 'text-emerald' : 'text-zinc-500'}`}>
            {tab === id && <motion.span layoutId="tab" className="absolute top-0 h-0.5 w-10 rounded-full bg-gradient-to-r from-emerald to-cyan" />}
            <Icon size={22} />{label}
          </button>
        ))}
      </div>
    </nav>
  );
}
