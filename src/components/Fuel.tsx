import { Bell, Droplets, Plus, Search, X, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { FOODS } from '../data/foods';
import { targets } from '../lib/nutrition';
import { toKg, toUnit } from '../lib/strength';
import { EMPTY_DAY, today, useStore } from '../store/useStore';
import type { Meal, Profile, Food } from '../types';
import { Pills, Sheet } from './ui';

const MEALS: Meal[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

function Ring({ label, value, goal, color, unit }: { label: string; value: number; goal: number; color: string; unit: string }) {
  const C = 2 * Math.PI * 34;
  return (
    <div className="text-center">
      <svg viewBox="0 0 80 80" className="mx-auto w-full max-w-[88px]" role="img" aria-label={`${label}: ${Math.round(value)} of ${goal} ${unit}`}>
        <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" className="stroke-white/10" />
        <motion.circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" strokeLinecap="round" stroke={color} strokeDasharray={C} strokeOpacity={value ? 1 : 0}
          transform="rotate(-90 40 40)" initial={false} animate={{ strokeDashoffset: C * (1 - Math.min(1, value / (goal || 1))) }} />
        <text x="40" y="45" textAnchor="middle" className="fill-zinc-100 text-[15px] font-semibold">{Math.round(value)}</text>
      </svg>
      <p className="mt-1 text-xs text-zinc-300">{label}</p>
      <p className="text-xs text-zinc-500">/ {goal} {unit}</p>
    </div>
  );
}

/** Numeric input with a local draft, so clearing the box never stores 0 or NaN. */
function Num({ label, value, min, max, onSave }: { label: string; value: number; min: number; max: number; onSave(n: number): void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="text-xs text-zinc-400">{label}
      <input type="number" inputMode="decimal" className="field mt-1" value={draft ?? String(value)} min={min} max={max}
        onChange={(e) => { setDraft(e.target.value); const n = +e.target.value; if (n >= min && n <= max) onSave(n); }}
        onBlur={() => setDraft(null)} />
    </label>
  );
}

const NUTRIENTS = [['kcal', 'Calories'], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fats (g)']] as const;
const BLANK = { name: '', serving: '', kcal: '', p: '', c: '', f: '' };

/** Type in any food yourself, using the numbers from its label (per serving). */
function ManualFood({ name, onAdd }: { name: string; onAdd(f: Food): void }) {
  const [v, setV] = useState({ ...BLANK, name });
  const ok = v.name.trim() !== '' && v.kcal !== '' && NUTRIENTS.every(([k]) => Number(v[k]) >= 0);
  return (
    <form className="mt-2 space-y-2" onSubmit={(e) => {
      e.preventDefault();
      if (ok) onAdd({ name: v.name.trim(), serving: v.serving.trim() || '1 serving', kcal: +v.kcal, p: +v.p, c: +v.c, f: +v.f });
    }}>
      <label className="block text-xs text-zinc-400">Food name
        <input className="field mt-1" maxLength={80} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <label className="block text-xs text-zinc-400">Serving size (optional)
        <input className="field mt-1" maxLength={40} placeholder="1 bowl, 100 g" value={v.serving} onChange={(e) => setV({ ...v, serving: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-2">
        {NUTRIENTS.map(([k, label]) => (
          <label key={k} className="block text-xs text-zinc-400">{label}
            <input type="number" min={0} step="any" inputMode="decimal" className="field mt-1" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
        ))}
      </div>
      <p className="text-xs text-zinc-500">Enter the numbers for one serving. Blank protein, carbs or fats count as 0. This food is saved for next time.</p>
      <button className="btn-primary w-full" disabled={!ok}>Add food</button>
    </form>
  );
}

export function Fuel() {
  const { customFoods, saveFood, deleteFood, profile, setProfile, days, addFood, removeFood, addWater, unit } = useStore();
  const day = days[today()] ?? EMPTY_DAY;
  const t = targets(profile);
  const sum = (k: 'kcal' | 'p' | 'c' | 'f') => day.foods.reduce((a, f) => a + f[k] * f.qty, 0);
  const [meal, setMeal] = useState<Meal | null>(null);
  const [q, setQ] = useState('');
  const [qty, setQty] = useState(1);
  const [manual, setManual] = useState(false);
  const match = (f: Food) => f.name.toLowerCase().includes(q.trim().toLowerCase());
  const log = (f: Food) => { addFood({ ...f, meal: meal!, qty }); setMeal(null); };
  const [perm, setPerm] = useState<string>(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Fuel</h1>
      <section className="glass space-y-3 p-4">
        <h2 className="text-lg font-semibold">Calorie &amp; macro calculator</h2>
        <div className="grid grid-cols-3 gap-2">
          <Num key={unit} label={`Weight (${unit})`} value={toUnit(profile.weightKg, unit)} min={toUnit(30, unit)} max={toUnit(300, unit)} onSave={(n) => setProfile({ weightKg: toKg(n, unit) })} />
          <Num label="Height (cm)" value={profile.heightCm} min={120} max={230} onSave={(heightCm) => setProfile({ heightCm })} />
          <Num label="Age" value={profile.age} min={13} max={90} onSave={(age) => setProfile({ age })} />
        </div>
        <Pills<Profile['sex']> items={['male', 'female']} value={profile.sex} onChange={(sex) => setProfile({ sex })} label={(s) => (s === 'male' ? 'Male' : 'Female')} />
        <label className="block text-xs text-zinc-400">Activity level
          <select className="field mt-1" value={profile.activity} onChange={(e) => setProfile({ activity: +e.target.value })}>
            <option value={1.2}>Sedentary</option><option value={1.375}>Light (1–3 days)</option><option value={1.55}>Moderate (3–5 days)</option>
            <option value={1.725}>Very active (6–7 days)</option><option value={1.9}>Athlete</option>
          </select>
        </label>
        <Pills<Profile['goal']> items={['Bulking', 'Maintenance', 'Cutting']} value={profile.goal} onChange={(goal) => setProfile({ goal })} />
        {t.minor && <p className="rounded-2xl bg-amber-400/10 p-3 text-sm text-amber-200">Under 18: this adult equation is only a rough estimate, and no calorie cut is applied. Check with a doctor or dietitian before changing your diet.</p>}
      </section>

      <section className="glass grid grid-cols-4 gap-2 p-3">
        <Ring label="Calories" value={sum('kcal')} goal={t.kcal} color="#10B981" unit="kcal" />
        <Ring label="Protein" value={sum('p')} goal={t.protein} color="#34D399" unit="g" />
        <Ring label="Carbs" value={sum('c')} goal={t.carbs} color="#06B6D4" unit="g" />
        <Ring label="Fats" value={sum('f')} goal={t.fat} color="#FBBF24" unit="g" />
      </section>

      <section className="glass p-4">
        <div className="flex justify-between"><h2 className="flex gap-2 font-semibold"><Droplets size={18} className="text-cyan" />Water</h2>
          <span className="tabular-nums text-zinc-400">{day.water} / {t.water} ml</span></div>
        <div className="my-3 h-3 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full bg-gradient-to-r from-cyan to-emerald" initial={false} animate={{ width: `${Math.min(100, (day.water / t.water) * 100)}%` }} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button className="btn-ghost" onClick={() => addWater(-250)}>-250ml</button>
          <button className="btn-ghost" onClick={() => addWater(250)}>+250ml</button>
          <button className="btn-ghost" onClick={() => addWater(500)}>+500ml</button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={() => useStore.setState({ nextNudge: 0 })}>Test reminder</button>
          <button className="btn-ghost" disabled={perm !== 'default'} onClick={() => void Notification.requestPermission().then(setPerm)}>
            <Bell size={16} />{perm === 'granted' ? 'Alerts on' : perm === 'default' ? 'Enable alerts' : 'Alerts blocked'}</button>
        </div>
        <p className="mt-2 text-xs text-zinc-500">Reminds you every 90 minutes while the app is open.</p>
      </section>

      {MEALS.map((m) => {
        const items = day.foods.filter((f) => f.meal === m);
        return (
          <section key={m} className="glass p-4">
            <div className="flex items-center justify-between">
              <div><h2 className="font-semibold">{m}</h2><p className="text-xs text-zinc-500">{Math.round(items.reduce((a, f) => a + f.kcal * f.qty, 0))} kcal</p></div>
              <button className="btn-ghost" aria-label={`Add to ${m}`} onClick={() => { setMeal(m); setQ(''); setQty(1); setManual(false); }}><Plus size={16} />Add</button>
            </div>
            {items.map((f) => (
              <div key={f.id} className="mt-2 flex items-center justify-between gap-2 border-t border-white/5 pt-2 text-sm">
                <span>{f.name} <span className="text-zinc-500">× {f.qty} ({f.serving})</span></span>
                <button className="grid h-11 w-11 shrink-0 place-items-center text-zinc-500" aria-label={`Remove ${f.name}`} onClick={() => removeFood(f.id)}><X size={16} /></button>
              </div>
            ))}
          </section>
        );
      })}

      <Sheet open={!!meal} onClose={() => setMeal(null)} title={`Add to ${meal}`}>
        <button className="btn mb-2 w-full border border-dashed border-white/20 text-zinc-300" onClick={() => setManual(!manual)}>
          {manual ? <><Search size={16} />Back to food search</> : <><Plus size={16} />Enter a food manually</>}
        </button>
        {!manual && (
          <label className="relative mb-2 block"><Search size={18} className="absolute left-3 top-3 text-zinc-500" />
            <input className="field !pl-10" placeholder="Search foods" aria-label="Search foods" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        )}
        <p className="mb-1 text-xs text-zinc-400">Servings eaten</p>
        <Pills<number> items={[0.5, 1, 1.5, 2, 3]} value={qty} onChange={setQty} label={(n) => `${n}×`} />
        {manual ? <ManualFood name={q.trim()} onAdd={(f) => { saveFood(f); log(f); }} /> : [...customFoods.filter(match), ...FOODS.filter(match)].map((f, i) => (
          <div key={`${f.name}-${i}`} className="flex border-b border-white/5">
            <button className="flex min-h-[52px] flex-1 items-center justify-between gap-2 text-left active:bg-white/5" onClick={() => log(f)}>
              <span>{f.name}<span className="block text-xs text-zinc-500">{f.serving} · P {f.p} C {f.c} F {f.f}</span></span>
              <span className="shrink-0 text-sm text-emerald">{Math.round(f.kcal * qty)} kcal</span>
            </button>
            {customFoods.includes(f) && <button className="grid w-11 shrink-0 place-items-center text-zinc-500" aria-label={`Delete saved food ${f.name}`} onClick={() => deleteFood(f.name)}><Trash2 size={16} /></button>}
          </div>
        ))}
      </Sheet>
    </div>
  );
}
