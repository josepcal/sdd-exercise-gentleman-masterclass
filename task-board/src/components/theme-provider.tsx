"use client";

import { createContext, use, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  resolveTheme,
  readStoredPreference,
  writeStoredPreference,
} from "@/lib/theme";
import type { Preference, Theme } from "@/lib/theme";

interface ThemeContextValue {
  preference: Preference;
  theme: Theme;
  setPreference: (p: Preference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside <ThemeProvider>");
  }
  return ctx;
}

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  // Lazy initialisers run once on first render. They are SSR-safe because
  // both helpers guard against missing browser globals.
  const [preference, setPreferenceState] = useState<Preference>(() =>
    readStoredPreference()
  );
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Subscribe to OS color-scheme changes.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const theme = resolveTheme(preference, systemDark);

  // Mirror resolved theme to <html data-theme>.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function setPreference(p: Preference) {
    writeStoredPreference(p);
    setPreferenceState(p);
  }

  const value: ThemeContextValue = { preference, theme, setPreference };

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
