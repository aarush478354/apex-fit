import { ArrowLeftRight, Calculator, Plus, Trash2, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { byId, GROUPS } from '../data/exercises';
import { e1rm, loadable, suggest, toKg, toUnit } from '../lib/strength';
import { useStore } from '../store/useStore';
import type { BaselineSet, MuscleGroup, RoutineItem } from '../types';
import { Backup } from './Backup';
import { ExerciseList } from './ExerciseList';
import { Pills, Sheet } from './ui';

/** Keeps the typed text while editing so decimals and unit conversion don't fight the cursor. */
function Cell({ label, value, onSave }: { label: string; value: number | null; onSave(n: number | null): void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input type="number" min={0} inputMode="decimal" className="field text-center" aria-label={label} placeholder="–"
      value={draft ?? (value === null ? '' : String(value))} onBlur={() => setDraft(null)}
      onChange={(e) => { setDraft(e.target.value); const n = Number(e.target.value); onSave(e.target.value === '' || !(n >= 0) ? null : n); }} />
  );
}

export function Suggestion({ id, reps }: { id: string; reps: number }) {
  const { history, baselines, unit } = useStore();
  const s = suggest(history, baselines, id, reps, unit);
  return (
    <div className="mt-2 flex gap-2 rounded-2xl bg-emerald/10 p-3 text-sm">
      <TrendingUp size={18} className="mt-0.5 shrink-0 text-emerald" />
      {s ? (
        <p><strong>Suggested for growth: {s.weight} {unit} × {s.reps}</strong><span className="block text-xs text-zinc-400">{s.note}</span></p>
      ) : (
        <p className="text-zinc-400">Enter a weight and reps to get a suggested weight.</p>
      )}
    </div>
  );
}

/** Type any set to see an estimated max and growth weights. */
function LiftCalculator() {
  const unit = useStore((s) => s.unit);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const w = +weight, r = +reps;
  const valid = w > 0 && Number.isInteger(r) && r >= 1 && r <= 20;
  const max = valid ? e1rm(w, r) : 0;
  return (
    <section className="glass p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Calculator size={18} className="text-cyan" />Weight calculator</h2>
      <p className="mt-1 text-sm text-zinc-400">Enter a set you did with good form.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-xs text-zinc-400">Weight ({unit})
          <input type="number" min={0} inputMode="decimal" className="field mt-1" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label className="text-xs text-zinc-400">Reps (1-20)
          <input type="number" min={1} max={20} inputMode="numeric" className="field mt-1" value={reps} onChange={(e) => setReps(e.target.value)} />
        </label>
      </div>
      {valid && (
        <div className="mt-3" aria-live="polite">
          <p className="text-sm">Estimated one-rep max: <strong className="text-emerald">{Math.round(max)} {unit}</strong></p>
          <p className="mt-2 text-xs text-zinc-500">Growth weights, with about 2 reps left in the tank:</p>
          <div className="mt-1 grid grid-cols-4 gap-2 text-center">
            {[6, 8, 10, 12].map((n) => (
              <div key={n} className="rounded-2xl bg-white/5 p-2">
                <p className="font-semibold tabular-nums">{loadable(max / (1 + (n + 2) / 30), unit)}</p>
                <p className="text-xs text-zinc-500">{n} reps</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-zinc-500">An estimate only. No need to test a true max.</p>
        </div>
      )}
    </section>
  );
}

/** Your exercises and stats. The library only appears to add or swap. */
export function Lifts({ day, onDay }: { day: string; onDay(d: string): void }) {
  const { routines, baselines, unit, setUnit, setRoutine, setBaseline, createExercise } = useStore();
  const [picker, setPicker] = useState<number | null>(null); // index to swap, -1 to add
  const [custom, setCustom] = useState('');
  const [group, setGroup] = useState<MuscleGroup>('Chest');
  const items = routines.find((r) => r.name === day)?.items ?? [];
  const save = (next: RoutineItem[]) => setRoutine(day, next);

  const pick = (exerciseId: string) => {
    if (!items.some((i) => i.exerciseId === exerciseId)) {
      save(picker === -1 || picker === null
        ? [...items, { exerciseId, sets: 3, reps: 8 }]
        : items.map((i, n) => (n === picker ? { ...i, exerciseId } : i)));
    }
    setPicker(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">My Lifts</h1>
        <p className="mt-1 text-sm text-zinc-400">Add exercises and enter your stats. Changes save as you type.</p>
      </div>
      <div className="flex justify-between gap-2">
        <Pills items={routines.map((r) => r.name)} value={day} onChange={onDay} />
        <button className="btn-ghost" onClick={() => setUnit(unit === 'kg' ? 'lbs' : 'kg')} aria-label={`Units: ${unit}. Tap to switch`}>{unit}</button>
      </div>
      <LiftCalculator />
        <div className="space-y-3">
          {items.map((item, n) => {
            const ex = byId[item.exerciseId];
            const rows: BaselineSet[] = Array.from({ length: item.sets }, (_, i) => baselines[item.exerciseId]?.[i] ?? { kg: null, reps: null });
            const put = (i: number, patch: Partial<BaselineSet>) => {
              // read fresh state so quick edits to two boxes don't overwrite each other
              const cur = useStore.getState().baselines[item.exerciseId] ?? [];
              setBaseline(item.exerciseId, rows.map((r, j) => (j === i ? { ...(cur[j] ?? r), ...patch } : cur[j] ?? r)));
            };
            return (
              <section key={item.exerciseId} className="glass p-3">
                <h3 className="font-semibold">{ex.name}</h3>
                <Suggestion id={item.exerciseId} reps={item.reps} />
                <label className="mt-2 flex items-center justify-between text-xs text-zinc-400">Rep goal (blank = to failure)
                  <input type="number" min={0} inputMode="numeric" className="field !w-20 text-center" aria-label={`${ex.name} rep goal`} value={item.reps || ''}
                    onChange={(e) => save(items.map((x, j) => (j === n ? { ...x, reps: Math.max(0, Math.floor(+e.target.value)) } : x)))} />
                </label>
                <div className="mt-2 grid grid-cols-[2.5rem_1fr_1fr] items-center gap-2 text-center text-xs text-zinc-500">
                  <span>Set</span><span>{unit}</span><span>Reps</span>
                  {rows.map((r, i) => (
                    <div key={i} className="contents">
                      <span>{i + 1}</span>
                      <Cell key={unit} label={`${ex.name} set ${i + 1} weight`} value={r.kg === null ? null : toUnit(r.kg, unit)} onSave={(v) => put(i, { kg: v === null ? null : toKg(v, unit) })} />
                      <Cell label={`${ex.name} set ${i + 1} reps`} value={r.reps} onSave={(v) => put(i, { reps: v === null ? null : Math.floor(v) })} />
                    </div>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  <button className="btn-ghost !px-1" aria-label={`Fewer sets of ${ex.name}`} disabled={item.sets <= 1} onClick={() => save(items.map((x, j) => (j === n ? { ...x, sets: x.sets - 1 } : x)))}>- Set</button>
                  <button className="btn-ghost !px-1" aria-label={`More sets of ${ex.name}`} onClick={() => save(items.map((x, j) => (j === n ? { ...x, sets: x.sets + 1 } : x)))}>+ Set</button>
                  <button className="btn-ghost !gap-1 !px-1" aria-label={`Swap ${ex.name}`} onClick={() => setPicker(n)}><ArrowLeftRight size={16} />Swap</button>
                  <button className="btn-ghost !px-1 !text-rose-400" aria-label={`Remove ${ex.name}`} onClick={() => save(items.filter((_, j) => j !== n))}><Trash2 size={16} /></button>
                </div>
              </section>
            );
          })}
        </div>
        <button className="btn mt-3 w-full border border-dashed border-white/20 text-zinc-300" onClick={() => setPicker(-1)}><Plus size={16} />Add exercise</button>

      <form className="glass space-y-2 p-4" onSubmit={(e) => {
        e.preventDefault();
        const name = custom.trim();
        if (!name) return;
        pick(createExercise(name, group));
        setCustom('');
      }}>
        <h2 className="font-semibold">Not in the list?</h2>
        <input className="field" placeholder="Exercise name" aria-label="New exercise name" maxLength={60} value={custom} onChange={(e) => setCustom(e.target.value)} />
        <select className="field" aria-label="Muscle group" value={group} onChange={(e) => setGroup(e.target.value as MuscleGroup)}>
          {GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <button className="btn-ghost w-full" disabled={!custom.trim()}>Create and add to {day}</button>
      </form>
      <Backup />
      <Sheet open={picker !== null} onClose={() => setPicker(null)} title={picker === -1 ? 'Add exercise' : 'Swap exercise'}>
        <ExerciseList onPick={pick} />
      </Sheet>
    </div>
  );
}
