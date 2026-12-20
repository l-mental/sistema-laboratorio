const KEYS = {
  formulas: 'farmalab_formulas_v1',
  ingredients: 'farmalab_ingredients_v1',
  batches: 'farmalab_batches_v1',
  trials: 'farmalab_trials_v1',
  featuredId: 'farmalab_featured_v1',
};

export function loadStored<T>(key: keyof typeof KEYS, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(KEYS[key]);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStored<T>(key: keyof typeof KEYS, value: T): void {
  try {
    window.localStorage.setItem(KEYS[key], JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
