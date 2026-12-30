import { motion } from 'framer-motion';
import { ArrowLeftRight, Check, Plus, Trash2, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { byId } from '../data/exercises';
import { checkSound } from '../lib/audio';
import { logsFor, previousSets, repRange, shouldOverload, toUnit } from '../lib/strength';
import ProgressiveOverloadWidget from './ProgressiveOverloadWidget';
import { OVERLOAD_MESSAGE } from '../utils/fitnessCalculations';
import { Suggestion } from './Lifts';
import { useStore } from '../store/useStore';
import type { SessionExercise } from '../types';

const GRID = 'grid grid-cols-[2rem_minmax(0,1fr)_4.25rem_3.25rem_2.75rem] items-center gap-1.5';

export function ExerciseCard({ row, onSwap }: { row: SessionExercise; onSwap(): void }) {
  const { unit, history, baselines, addSet, removeSet, editSet, toggleSet, removeExercise, setTarget, profile } = useStore();
  const [check, setCheck] = useState(false);
  const [error, setError] = useState('');
  const ex = byId[row.exerciseId];
  const prev = previousSets(history, baselines, row.exerciseId);

  const next = row.sets.find((s) => !s.done);
  const logs = logsFor(history, row.exerciseId, unit);
  // before the first logged session, compare against the stats you entered
  const shown = logs.length || !prev.length ? logs : [{ date: 0, sets: prev.map((s) => ({ weight: toUnit(s.kg, unit), reps: s.reps })) }];

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass p-3">
      <div className="mb-2 flex items-start justify-between gap-2 px-1">
        <div>
          <h3 className="text-base font-semibold">{ex.name}</h3>
          <p className="text-xs text-zinc-500">{ex.group} · {ex.equipment}</p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs text-zinc-400">
          Target reps
          <input type="number" min={1} inputMode="numeric" className="field !w-14 text-center" value={row.targetReps || ''} placeholder="fail"
            onChange={(e) => setTarget(row.id, Math.max(0, Math.floor(+e.target.value)))} />
        </label>
      </div>

      {shouldOverload(history, row.exerciseId) && (
        <div className="mb-3 flex gap-2 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-400/15 to-emerald/15 p-3 text-sm">
          <TrendingUp size={18} className="mt-0.5 shrink-0 text-emerald" />
          <p><strong>{OVERLOAD_MESSAGE}</strong></p>
        </div>
      )}
      <div className="mb-3"><Suggestion id={row.exerciseId} reps={row.targetReps} /></div>

      <div className={`${GRID} px-1 pb-1 text-center text-xs text-zinc-500`}>
        <span>Set</span><span>Previous</span><span>{unit}</span><span>Reps</span><span>Done</span>
      </div>

      {row.sets.map((s, i) => {
        const ghost = prev[Math.min(i, prev.length - 1)];
        const gw = ghost ? String(toUnit(ghost.kg, unit)) : '';
        return (
          <motion.div key={s.id} initial={false}
            animate={{ boxShadow: s.done ? '0 0 22px rgba(16,185,129,0.28)' : '0 0 0px rgba(16,185,129,0)' }}
            className={`${GRID} mb-1 rounded-2xl p-1 ${s.done ? 'bg-emerald/10' : ''}`}>
            <button className="h-11 rounded-lg bg-white/5 text-sm text-zinc-400" aria-label={`Set ${i + 1}: tap to remove`} title="Tap to remove set"
              disabled={row.sets.length === 1 || s.done} onClick={() => removeSet(row.id, s.id)}>{i + 1}</button>
            <span className="truncate text-center text-xs tabular-nums text-zinc-500">{ghost ? `${gw} × ${ghost.reps}` : '—'}</span>
            <input type="number" min={0} inputMode="decimal" className="field !px-1 text-center" aria-label={`Set ${i + 1} weight`}
              placeholder={gw || '0'} value={s.weight} disabled={s.done} onChange={(e) => editSet(row.id, s.id, { weight: e.target.value })} />
            <input type="number" min={1} inputMode="numeric" className="field !px-1 text-center" aria-label={`Set ${i + 1} reps`}
              placeholder={String(ghost?.reps ?? (row.targetReps || '–'))} value={s.reps} disabled={s.done} onChange={(e) => editSet(row.id, s.id, { reps: e.target.value })} />
            <motion.button whileTap={{ scale: 0.8 }} aria-label={`Complete set ${i + 1}`} aria-pressed={s.done}
              className={`grid h-11 w-11 place-items-center rounded-xl border ${s.done ? 'border-emerald bg-emerald text-obsidian' : 'border-white/15 bg-white/5 text-zinc-500'}`}
              onClick={() => {
                const wasDone = s.done;
                const ok = toggleSet(row.id, s.id, { kg: ghost?.kg, reps: ghost?.reps });
                setError(ok ? '' : `Set ${i + 1}: enter a weight (0 for bodyweight) and whole-number reps.`);
                if (ok && !wasDone) { checkSound(); navigator.vibrate?.(15); }
              }}>
              <motion.span key={String(s.done)} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
                <Check size={20} strokeWidth={3} />
              </motion.span>
            </motion.button>
          </motion.div>
        );
      })}
      {error && <p role="alert" className="px-1 py-1 text-sm text-rose-400">{error}</p>}
      <p className="px-1 text-xs text-zinc-600">Tap a set number to remove it.</p>

      <button className="btn-ghost mt-2 w-full" aria-expanded={check} onClick={() => setCheck(!check)}>
        <TrendingUp size={16} />{check ? 'Hide strength check' : 'Strength check'}
      </button>
      {check && (
        <div className="mt-2">
          <ProgressiveOverloadWidget exerciseName={ex.name} historyData={shown} unit={unit} bodyWeight={toUnit(profile.weightKg, unit)}
            repRange={repRange(row.targetReps || 8)} currentWeight={next?.weight ?? ''} currentReps={next?.reps ?? ''}
            celebrate={false} showBanner={false}
            onChange={({ weight, reps }) => next && editSet(row.id, next.id, { weight: String(weight), reps: String(reps) })} />
        </div>
      )}

      <div className="mt-2 grid grid-cols-3 gap-2">
        <button className="btn-ghost !gap-1 !px-1" onClick={() => addSet(row.id)}><Plus size={16} />Add Set</button>
        <button className="btn-ghost !gap-1 !px-1" onClick={onSwap} aria-label="Swap Exercise"><ArrowLeftRight size={16} />Swap</button>
        <button className="btn-ghost !gap-1 !px-1 !text-rose-400" onClick={() => removeExercise(row.id)} aria-label="Remove Exercise"><Trash2 size={16} />Remove</button>
      </div>
    </motion.section>
  );
}
