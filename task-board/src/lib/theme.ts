export const THEME = {
  LIGHT: "light",
  DARK: "dark",
} as const;
export type Theme = (typeof THEME)[keyof typeof THEME];

export const PREFERENCE = {
  LIGHT: "light",
  DARK: "dark",
  SYSTEM: "system",
} as const;
export type Preference = (typeof PREFERENCE)[keyof typeof PREFERENCE];

export const STORAGE_KEY = "task-board-theme";

export function resolveTheme(pref: Preference, systemPrefersDark: boolean): Theme {
  if (pref === PREFERENCE.LIGHT) return THEME.LIGHT;
  if (pref === PREFERENCE.DARK) return THEME.DARK;
  return systemPrefersDark ? THEME.DARK : THEME.LIGHT;
}

export function nextPreference(current: Preference): Preference {
  switch (current) {
    case PREFERENCE.SYSTEM:
      return PREFERENCE.LIGHT;
    case PREFERENCE.LIGHT:
      return PREFERENCE.DARK;
    case PREFERENCE.DARK:
      return PREFERENCE.SYSTEM;
  }
}

function isPreference(value: unknown): value is Preference {
  return value === PREFERENCE.LIGHT || value === PREFERENCE.DARK || value === PREFERENCE.SYSTEM;
}

export function readStoredPreference(): Preference {
  try {
    if (typeof localStorage === "undefined") return PREFERENCE.SYSTEM;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (isPreference(raw)) return raw;
    return PREFERENCE.SYSTEM;
  } catch {
    return PREFERENCE.SYSTEM;
  }
}

export function writeStoredPreference(pref: Preference): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Swallow — private mode / quota errors must not crash the app.
  }
}
