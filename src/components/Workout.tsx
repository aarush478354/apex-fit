import { Pencil, Play, Plus, Timer } from 'lucide-react';
import { useState } from 'react';
import { clock, useNow } from '../hooks/useNow';
import { byId } from '../data/exercises';
import { toUnit } from '../lib/strength';
import { unlockAudio } from '../lib/audio';
import { useStore } from '../store/useStore';
import { ExerciseCard } from './ExerciseCard';
import { ExerciseList } from './ExerciseList';
import { Pills, Sheet } from './ui';

/** Sticky session summary: elapsed time, tonnage, completed sets. */
function Header() {
  const { session, unit, setUnit, finish, discard } = useStore();
  const now = useNow();
  const [confirm, setConfirm] = useState(false);
  const done = session!.exercises.flatMap((e) => e.sets.filter((s) => s.done));
  const tonnage = done.reduce((t, s) => t + s.kg! * s.repsDone!, 0);

  return (
    <>
      <div className="glass sticky top-2 z-20 !bg-[#111115]/90 p-3">
        <div className="grid grid-cols-3 text-center">
          <div><p className="text-xs text-zinc-500">Elapsed</p><p className="text-xl font-semibold tabular-nums text-cyan">{clock((now - session!.startedAt) / 1000)}</p></div>
          <div><p className="text-xs text-zinc-500">Volume ({unit})</p><p className="text-xl font-semibold tabular-nums text-emerald">{Math.round(toUnit(tonnage, unit)).toLocaleString()}</p></div>
          <div><p className="text-xs text-zinc-500">Sets done</p><p className="text-xl font-semibold tabular-nums">{done.length}</p></div>
        </div>
        <div className="mt-3 flex gap-2">
          <button className="btn-ghost w-16" onClick={() => setUnit(unit === 'kg' ? 'lbs' : 'kg')} aria-label={`Units: ${unit}. Tap to switch`}>{unit}</button>
          <button className="btn-ghost flex-1" onClick={() => setConfirm(true)}>Discard</button>
          <button className="btn-primary flex-1" onClick={finish}>Finish</button>
        </div>
      </div>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Discard this workout?">
        <p className="mb-4 text-zinc-400">Sets logged in this session will not be saved.</p>
        <button className="btn w-full bg-rose-500 text-white" onClick={discard}>Discard workout</button>
      </Sheet>
    </>
  );
}

function RestSetting() {
  const restSec = useStore((s) => s.restSec);
  return (
    <label className="flex items-center gap-2 px-1 text-sm text-zinc-400">
      <Timer size={16} className="text-cyan" />Auto rest
      <select className="field !w-auto" value={restSec} onChange={(e) => useStore.setState({ restSec: +e.target.value })}>
        {[30, 60, 90, 120, 180, 240].map((s) => <option key={s} value={s}>{s}s</option>)}
      </select>
    </label>
  );
}

export function WorkoutView({ onStats }: { onStats(day: string): void }) {
  const { session, history, unit, setUnit, start, addExercise, swapExercise, routines } = useStore();
  const [picker, setPicker] = useState<string | null>(null); // 'add' or a row id to swap

  if (!session) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Your workouts</h1>
        {routines.map((r) => (
          <section key={r.name} className="glass p-4">
            <h2 className="text-lg font-semibold">{r.name} day</h2>
            <ul className="my-2 space-y-1 text-sm">
              {r.items.map((i) => (
                <li key={i.exerciseId} className="flex justify-between gap-3">
                  <span className="text-zinc-300">{byId[i.exerciseId].name}</span>
                  <span className="shrink-0 tabular-nums text-zinc-500">{i.sets} × {i.reps || 'failure'}</span>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" aria-label={`My stats for ${r.name}`} onClick={() => onStats(r.name)}><Pencil size={16} />My stats</button>
              <button className="btn-primary" aria-label={`Start ${r.name}`} disabled={!r.items.length} onClick={() => { unlockAudio(); start(r.name); }}><Play size={16} />Start</button>
            </div>
          </section>
        ))}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent sessions</h2>
          <Pills items={['lbs', 'kg'] as const} value={unit} onChange={setUnit} />
        </div>
        {!history.length && <p className="glass p-5 text-center text-zinc-400">No workouts yet. Finish one and it shows up here.</p>}
        {history.slice(0, 8).map((w) => (
          <article key={w.id} className="glass p-4">
            <div className="flex justify-between">
              <h3 className="font-semibold">{w.name}</h3>
              <span className="text-sm text-zinc-500">{new Date(w.date).toLocaleDateString()}</span>
            </div>
            <p className="mt-1 text-sm text-zinc-400">{w.exercises.map((e) => byId[e.exerciseId].name).join(', ')}</p>
            <p className="mt-2 text-sm text-emerald">
              {Math.round(toUnit(w.exercises.reduce((t, e) => t + e.sets.reduce((a, s) => a + s.kg * s.reps, 0), 0), unit)).toLocaleString()} {unit} · {clock(w.durationSec)}
            </p>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Header />
      <RestSetting />
      {!session.exercises.length && <p className="py-6 text-center text-zinc-500">Add your first exercise to begin.</p>}
      {session.exercises.map((row) => <ExerciseCard key={row.id + row.exerciseId} row={row} onSwap={() => setPicker(row.id)} />)}
      <button className="btn w-full border border-dashed border-white/20 text-zinc-300" onClick={() => setPicker('add')}><Plus size={16} />Add exercise</button>
      <Sheet open={!!picker} onClose={() => setPicker(null)} title={picker === 'add' ? 'Add exercise' : 'Swap exercise'}>
        <ExerciseList onPick={(id) => { if (picker === 'add') addExercise(id); else swapExercise(picker!, id); setPicker(null); }} />
      </Sheet>
    </div>
  );
}
