"use client";

import { PREFERENCE, nextPreference } from "@/lib/theme";
import type { Preference } from "@/lib/theme";
import { useTheme } from "@/components/theme-provider";

function labelFor(next: Preference): string {
  switch (next) {
    case PREFERENCE.LIGHT:
      return "Switch to light theme";
    case PREFERENCE.DARK:
      return "Switch to dark theme";
    case PREFERENCE.SYSTEM:
      return "Use system theme";
  }
}

function iconFor(current: Preference): string {
  switch (current) {
    case PREFERENCE.LIGHT:
      return "☀️";
    case PREFERENCE.DARK:
      return "🌙";
    case PREFERENCE.SYSTEM:
      return "🖥️";
  }
}

export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const next = nextPreference(preference);
  return (
    <button
      type="button"
      onClick={() => setPreference(next)}
      aria-label={labelFor(next)}
      className="inline-flex items-center justify-center rounded-md border border-line bg-surface px-3 py-2 text-fg hover:bg-gray2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span aria-hidden="true">{iconFor(preference)}</span>
    </button>
  );
}
