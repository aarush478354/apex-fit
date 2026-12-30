import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, TrendingUp } from 'lucide-react';
import PropTypes from 'prop-types';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_REP_RANGE, calculateEpley1RM, calculateRelativeStrength, evaluateProgressiveOverload,
  getBestHistorical1RM, isPersonalRecord, loadHistory, saveSet,
} from '../utils/fitnessCalculations';

const COLORS = ['#10B981', '#06B6D4', '#8B5CF6', '#FBBF24'];
const FIELD = 'h-11 w-full rounded-xl border border-white/15 bg-black/40 text-center text-base text-white placeholder:text-zinc-600';

function Celebration({ value, unit, onClose }) {
  return (
    <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-6"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      {Array.from({ length: 40 }, (_, i) => (
        <motion.span key={i} aria-hidden className="absolute left-1/2 top-1/2 h-2 w-2 rounded-sm" style={{ background: COLORS[i % 4] }}
          initial={{ x: 0, y: 0 }} animate={{ x: Math.cos(i) * (90 + (i % 7) * 25), y: Math.sin(i) * (90 + (i % 5) * 35) + 80, opacity: 0, rotate: 360 }}
          transition={{ duration: 1.6, ease: 'easeOut' }} />
      ))}
      <div role="dialog" aria-label="Personal record" className="w-full max-w-xs rounded-3xl border border-emerald/40 bg-zinc-950 p-6 text-center">
        <Trophy className="mx-auto text-amber-300" size={40} />
        <h3 className="mt-2 text-lg font-bold text-white">New personal record pace</h3>
        <p className="text-emerald">Estimated 1RM {value.toFixed(1)} {unit}</p>
        <button type="button" className="mt-4 h-11 w-full rounded-xl bg-emerald font-semibold text-black" onClick={onClose}>Nice</button>
      </div>
    </motion.div>
  );
}
Celebration.propTypes = { value: PropTypes.number.isRequired, unit: PropTypes.string.isRequired, onClose: PropTypes.func.isRequired };

/**
 * Live strength feedback for one exercise. Pass historyData (oldest first) to use your own store,
 * or leave it out and the widget keeps its own history in localStorage.
 */
export default function ProgressiveOverloadWidget({
  exerciseName, currentWeight = '', currentReps = '', historyData, bodyWeight,
  unit = 'kg', repRange = DEFAULT_REP_RANGE, celebrate = true, showBanner = true, onChange,
}) {
  const [weight, setWeight] = useState(currentWeight);
  const [reps, setReps] = useState(currentReps);
  const [stored, setStored] = useState(() => loadHistory(exerciseName));
  const [record, setRecord] = useState(0);
  const celebrated = useRef(0);

  useEffect(() => { setWeight(currentWeight); }, [currentWeight]);
  useEffect(() => { setReps(currentReps); }, [currentReps]);
  useEffect(() => { setStored(loadHistory(exerciseName)); celebrated.current = 0; }, [exerciseName]);

  const history = historyData ?? stored;
  const previous = history[history.length - 1];
  const oneRM = calculateEpley1RM(weight, reps);
  const ratio = calculateRelativeStrength(oneRM, bodyWeight);
  const best = getBestHistorical1RM(history);
  const isRecord = isPersonalRecord(weight, reps, history);
  const status = evaluateProgressiveOverload(history, repRange);

  // wait for typing to pause, so "1" on the way to "12" doesn't fire
  useEffect(() => {
    if (!celebrate || !isRecord || oneRM <= celebrated.current) return undefined;
    const timer = setTimeout(() => { celebrated.current = oneRM; setRecord(oneRM); }, 900);
    return () => clearTimeout(timer);
  }, [celebrate, isRecord, oneRM]);

  const edit = (nextWeight, nextReps) => {
    setWeight(nextWeight);
    setReps(nextReps);
    onChange?.({ weight: nextWeight, reps: nextReps });
  };

  return (
    <section aria-label={`Strength check for ${exerciseName}`} className="rounded-2xl border border-white/10 bg-zinc-950 p-3 text-sm text-zinc-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold text-white">{exerciseName}</h4>
        <span aria-live="polite" className="rounded-full bg-violet/20 px-3 py-1 font-semibold tabular-nums text-white">
          Est. 1RM {oneRM ? `${oneRM.toFixed(1)} ${unit}` : '—'}
        </span>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        {best ? `Best so far ${best.toFixed(1)} ${unit}` : 'No weighted history yet'}
        {ratio !== null && oneRM > 0 ? ` · ${ratio.toFixed(2)} × body weight` : ''}
        {isRecord ? <strong className="text-emerald"> · PR pace</strong> : null}
      </p>

      <table className="mt-2 w-full text-center tabular-nums">
        <caption className="text-left text-xs text-zinc-500">Last session</caption>
        <thead className="text-xs text-zinc-500"><tr><th>Set</th><th>{unit}</th><th>Reps</th></tr></thead>
        <tbody className="text-zinc-500">
          {previous
            ? previous.sets.map((s, i) => <tr key={i}><td>{i + 1}</td><td>{s.weight || 'BW'}</td><td>{s.reps}</td></tr>)
            : <tr><td colSpan={3}>Nothing logged yet</td></tr>}
        </tbody>
      </table>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className="text-xs text-zinc-400">Weight ({unit})
          <input className={FIELD} type="number" min="0" step="any" inputMode="decimal" value={weight}
            placeholder={String(previous?.sets[0]?.weight ?? 0)} onChange={(e) => edit(e.target.value, reps)} />
        </label>
        <label className="text-xs text-zinc-400">Reps
          <input className={FIELD} type="number" min="1" step="1" inputMode="numeric" value={reps}
            placeholder={String(previous?.sets[0]?.reps ?? repRange.min)} onChange={(e) => edit(weight, e.target.value)} />
        </label>
      </div>

      {historyData === undefined && (
        <button type="button" className="mt-2 h-11 w-full rounded-xl bg-emerald font-semibold text-black disabled:opacity-40"
          disabled={!(Number(reps) >= 1) || Number(weight) < 0}
          onClick={() => { setStored(saveSet(exerciseName, { weight: Number(weight) || 0, reps: Math.floor(Number(reps)) })); edit('', ''); }}>
          Log set
        </button>
      )}

      <AnimatePresence>
        {showBanner && status.shouldProgress && (
          <motion.p role="status" initial={{ opacity: 0, y: 8 }} exit={{ opacity: 0 }}
            animate={{ opacity: 1, y: 0, boxShadow: ['0 0 8px #FBBF2466', '0 0 22px #10B98199', '0 0 8px #FBBF2466'] }}
            transition={{ boxShadow: { duration: 2, repeat: Infinity } }}
            className="mt-3 flex gap-2 rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-400/15 to-emerald/15 p-3">
            <TrendingUp size={18} className="shrink-0 text-emerald" />{status.message}
          </motion.p>
        )}
      </AnimatePresence>
      {!status.shouldProgress && <p className="mt-2 text-xs text-zinc-400">{status.message}</p>}

      <AnimatePresence>
        {record > 0 && <Celebration value={record} unit={unit} onClose={() => setRecord(0)} />}
      </AnimatePresence>
    </section>
  );
}

const logShape = PropTypes.shape({
  date: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  sets: PropTypes.arrayOf(PropTypes.shape({ weight: PropTypes.number, reps: PropTypes.number })).isRequired,
});
ProgressiveOverloadWidget.propTypes = {
  exerciseName: PropTypes.string.isRequired,
  currentWeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  currentReps: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  historyData: PropTypes.arrayOf(logShape),
  bodyWeight: PropTypes.number,
  unit: PropTypes.oneOf(['kg', 'lbs']),
  repRange: PropTypes.shape({ min: PropTypes.number.isRequired, max: PropTypes.number.isRequired }),
  celebrate: PropTypes.bool,
  showBanner: PropTypes.bool,
  onChange: PropTypes.func,
};
