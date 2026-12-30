import type { Profile } from '../types';

/**
 * Mifflin-St Jeor BMR x activity factor. The equation was derived in adults,
 * so under 18 we never prescribe a calorie deficit.
 */
export function targets(p: Profile) {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const tdee = bmr * p.activity;
  const minor = p.age < 18;
  let delta = p.goal === 'Bulking' ? 300 : p.goal === 'Cutting' ? -400 : 0;
  if (minor && delta < 0) delta = 0;
  const kcal = Math.round(Math.max(tdee + delta, bmr));
  const protein = Math.round(p.weightKg * (p.goal === 'Cutting' && !minor ? 2 : 1.6));
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const water = Math.round((p.weightKg * 35) / 250) * 250;
  return { kcal, protein, carbs, fat, water, minor };
}
