export type CalorieStatus = 'on_target' | 'over' | 'in_progress' | 'not_logged' | 'no_goal';
export type ProteinStatus = 'target_hit' | 'short' | 'in_progress' | 'not_logged' | 'no_goal';

export type Tone = 'success' | 'warn' | 'info' | 'muted' | 'danger';

export const MEAL_ORDER = ['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const;

export function canonicalMeal(label: string): string | null {
  const norm = label.trim().toLowerCase();
  for (const meal of MEAL_ORDER) {
    if (meal.toLowerCase() === norm) return meal;
  }
  return null;
}

/** Canonical meals first (Breakfast, Lunch, Snack, Dinner), then unknown labels alphabetically. */
export function compareMeals(a: string, b: string): number {
  const ia = MEAL_ORDER.indexOf(a as (typeof MEAL_ORDER)[number]);
  const ib = MEAL_ORDER.indexOf(b as (typeof MEAL_ORDER)[number]);
  const ra = ia === -1 ? 100 : ia;
  const rb = ib === -1 ? 100 : ib;
  if (ra !== rb) return ra - rb;
  return a.localeCompare(b);
}

export const CALORIE_STATUS_LABEL: Record<CalorieStatus, string> = {
  on_target: 'On target',
  over: 'Over',
  in_progress: 'In progress',
  not_logged: 'Not logged',
  no_goal: 'No goal',
};

export const PROTEIN_STATUS_LABEL: Record<ProteinStatus, string> = {
  target_hit: 'Target hit',
  short: 'Short',
  in_progress: 'In progress',
  not_logged: 'Not logged',
  no_goal: 'No goal',
};

export function calorieStatusTone(s: CalorieStatus): Tone {
  switch (s) {
    case 'on_target':
      return 'success';
    case 'over':
      return 'warn';
    case 'in_progress':
      return 'info';
    default:
      return 'muted';
  }
}

export function proteinStatusTone(s: ProteinStatus): Tone {
  switch (s) {
    case 'target_hit':
      return 'success';
    case 'short':
      return 'warn';
    case 'in_progress':
      return 'info';
    default:
      return 'muted';
  }
}
