import { MotionConfig, motion } from 'framer-motion';
import { useState } from 'react';
import { PERSISTENT } from '@storage';
import { BottomNav, type Tab } from './components/BottomNav';
import { Celebration } from './components/Celebration';
import { Fuel } from './components/Fuel';
import { Lifts } from './components/Lifts';
import { Hydration } from './components/Hydration';
import { Photos } from './components/Photos';
import { RestTimer } from './components/RestTimer';
import { WorkoutView } from './components/Workout';

export default function App() {
  const [tab, setTab] = useState<Tab>('train');
  const [day, setDay] = useState('Push');
  const go = (t: Tab) => { setTab(t); window.scrollTo(0, 0); };

  return (
    <MotionConfig reducedMotion="user">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_40%_at_90%_0%,rgba(139,92,246,0.14),transparent),radial-gradient(50%_35%_at_0%_20%,rgba(16,185,129,0.10),transparent)]" />
      <div className="relative mx-auto min-h-dvh max-w-lg px-3 pb-48 pt-4">
        <header className="mb-4 flex items-baseline justify-between px-1">
          <span className="bg-gradient-to-r from-emerald via-cyan to-violet bg-clip-text text-lg font-bold tracking-widest text-transparent">APEX FIT</span>
          {!PERSISTENT && <span className="text-xs text-zinc-500">Preview: resets on reload</span>}
        </header>
        {/* opacity only: a transform here would break sticky children */}
        <motion.main key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
          {tab === 'train' && <WorkoutView onStats={(d) => { setDay(d); go('lifts'); }} />}
          {tab === 'lifts' && <Lifts day={day} onDay={setDay} />}
          {tab === 'photos' && <Photos />}
          {tab === 'fuel' && <Fuel />}
        </motion.main>
      </div>
      <RestTimer />
      <Hydration />
      <Celebration />
      <BottomNav tab={tab} onChange={go} />
    </MotionConfig>
  );
}
