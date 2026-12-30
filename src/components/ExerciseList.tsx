import { Dumbbell, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { EXERCISES, GROUPS } from '../data/exercises';
import type { Difficulty, MuscleGroup } from '../types';
import { Pills } from './ui';

const BADGE: Record<Difficulty, string> = {
  Beginner: 'text-emerald bg-emerald/10', Intermediate: 'text-amber-400 bg-amber-400/10', Advanced: 'text-rose-400 bg-rose-400/10',
};

export function ExerciseList({ onPick }: { onPick(id: string): void }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'All'>('All');
  const list = EXERCISES.filter((e) =>
    (group === 'All' || e.group === group) && `${e.name} ${e.group} ${e.equipment}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="space-y-3">
      <label className="relative block">
        <Search size={18} className="absolute left-3 top-3 text-zinc-500" />
        <input className="field !pl-10" placeholder={`Search ${EXERCISES.length} exercises`} aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <Pills items={['All', ...GROUPS] as const} value={group} onChange={setGroup} />
      <p className="text-xs text-zinc-500">{list.length} results</p>
      <ul className="space-y-2">
        {list.map((e) => (
          <li key={e.id} className="[content-visibility:auto] [contain-intrinsic-size:auto_76px]">
            <button onClick={() => onPick(e.id)} className="glass flex w-full items-center gap-3 !rounded-2xl p-3 text-left transition active:scale-[0.98]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet/30 to-cyan/20"><Dumbbell size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{e.name}</span>
                <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-zinc-300">{e.group}</span>
                  <span className={`rounded-full px-2 py-0.5 ${BADGE[e.difficulty]}`}>{e.difficulty}</span>
                </span>
              </span>
              <Plus size={18} className="text-zinc-500" />
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="py-8 text-center text-zinc-500">No exercises match. Try another word or muscle group.</p>}
    </div>
  );
}
