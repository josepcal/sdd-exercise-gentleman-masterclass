# Design: dark-mode-toggle

## Architecture overview

```
┌─────────────────────────── <html data-theme=...> ─────────────────────────┐
│                                                                            │
│  <head>                                                                    │
│    <script>/* inline IIFE — sets data-theme BEFORE paint */</script>      │
│  </head>                                                                   │
│                                                                            │
│  <body>                                                                    │
│    <ThemeProvider>                ← React Context, client component       │
│      <Header>                                                              │
│        <ThemeToggle/>             ← button, cycles preference             │
│      </Header>                                                             │
│      <BoardShell ... />           ← existing, unchanged                   │
│    </ThemeProvider>                                                        │
│  </body>                                                                   │
└────────────────────────────────────────────────────────────────────────────┘

Palette swap: CSS only, driven by [data-theme="dark"] / [data-theme="light"]
Tailwind classes (bg-bg, text-fg, ...) auto-follow because @theme inline
references var(--bg), var(--fg), ...
```

## File layout

| File | Kind | Purpose |
|------|------|---------|
| `src/lib/theme.ts` | pure module | Const-object `THEME`, types, `STORAGE_KEY`, `resolveTheme`, `readStoredPreference`, `writeStoredPreference` |
| `src/lib/__tests__/theme.test.ts` | Vitest jsdom | Unit tests for pure helpers |
| `src/components/theme-provider.tsx` | `"use client"` | Context provider, matchMedia subscription, dataset sync |
| `src/components/__tests__/theme-provider.browser.test.tsx` | Vitest Browser | Real DOM / matchMedia / localStorage tests |
| `src/components/theme-toggle.tsx` | `"use client"` | Accessible toggle button |
| `src/components/__tests__/theme-toggle.browser.test.tsx` | Vitest Browser | Click cycles, aria-label, keyboard |
| `src/app/globals.css` | CSS | Split palette: `:root` default dark, `[data-theme="dark"]`, `[data-theme="light"]`, `@theme inline` referencing vars |
| `src/app/layout.tsx` | Server Component | `suppressHydrationWarning`, inline script, mount provider + toggle |
| `e2e/theme-toggle.spec.ts` | Playwright | End-to-end persistence + visual change |
| `e2e/pages/theme-toggle-page.ts` | Page Object | Selectors + actions |

## `src/lib/theme.ts` — pure helpers

```ts
// Const-object pattern (required by typescript standard)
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

export function resolveTheme(pref: Preference, systemPrefersDark: boolean): Theme;
export function readStoredPreference(): Preference; // returns "system" on missing/invalid
export function writeStoredPreference(pref: Preference): void;
export function nextPreference(current: Preference): Preference; // cycle system → light → dark → system
```

Rationale: pure module ⇒ trivial to unit-test in jsdom ⇒ feeds Strict TDD.

## `ThemeProvider`

```tsx
"use client";
import { createContext, use, useEffect, useState } from "react";
import {
  PREFERENCE, type Preference, type Theme,
  resolveTheme, readStoredPreference, writeStoredPreference,
} from "@/lib/theme";

interface ThemeContextValue {
  preference: Preference;
  theme: Theme;
  setPreference: (p: Preference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<Preference>(PREFERENCE.SYSTEM);
  const [systemDark, setSystemDark] = useState(false);

  // Hydrate from storage + subscribe to OS
  useEffect(() => {
    setPreferenceState(readStoredPreference());
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const theme = resolveTheme(preference, systemDark);

  // Sync <html data-theme>
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function setPreference(p: Preference) {
    writeStoredPreference(p);
    setPreferenceState(p);
  }

  return (
    <ThemeContext value={{ preference, theme, setPreference }}>
      {children}
    </ThemeContext>
  );
}
```

Notes:
- React 19: `use(ThemeContext)` (not `useContext`); context itself is a valid JSX provider (no `.Provider`).
- No `useMemo` / `useCallback` — React Compiler handles memoization.
- Initial state is `SYSTEM`; the inline script has already set the correct `data-theme` before hydration, so the first render's sync effect is a no-op for matching values.

## `ThemeToggle`

```tsx
"use client";
import { PREFERENCE, nextPreference, type Preference } from "@/lib/theme";
import { useTheme } from "./theme-provider";

function labelFor(next: Preference): string {
  switch (next) {
    case PREFERENCE.LIGHT: return "Switch to light theme";
    case PREFERENCE.DARK:  return "Switch to dark theme";
    case PREFERENCE.SYSTEM: return "Use system theme";
  }
}

function iconFor(current: Preference): string {
  switch (current) {
    case PREFERENCE.LIGHT:  return "☀️";
    case PREFERENCE.DARK:   return "🌙";
    case PREFERENCE.SYSTEM: return "🖥️";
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
```

Notes:
- Real `<button type="button">` (keyboard reachable, focus ring via Tailwind).
- `aria-label` describes the NEXT action per spec R6.
- Icon is `aria-hidden` so screen readers only announce the label.

## `globals.css` — split palette

```css
@import "tailwindcss";

/* Default (pre-hydration fallback) = DARK. The inline script sets data-theme
   before paint, so this :root only matters if JS is disabled. */
:root {
  --bg: #06080f;
  --fg: #f3f6f9;
  --subtext: #A1AABB;
  --muted: #8394A3;
  --gray0: #191e28;
  --gray1: #1c212c;
  --gray2: #232a36;
  --line: #313342;
  --surface: #1c212c;
  --red: #cb7c94;
  --green: #b7cc85;
  --yellow: #dfbd76;
  --blue: #7fb4ca;
  --cyan: #7aa89f;
  --magenta: #ff8dd7;
  --orange: #deba87;
  --accent: #e0c15a;
  --purple: #a3b5d6;
}

[data-theme="dark"] {
  /* same as :root — explicit so the selector wins over light */
  --bg: #06080f;
  --fg: #f3f6f9;
  /* ... (all tokens duplicated) */
}

[data-theme="light"] {
  /* Kanagawa Lotus inspired */
  --bg: #f2ecbc;
  --fg: #1f1f28;
  --subtext: #4d4c5c;
  --muted: #6a6a7a;
  --gray0: #e9e1a6;
  --gray1: #e4d8a2;
  --gray2: #dccf92;
  --line: #cebd7c;
  --surface: #e4d8a2;
  --red: #c84053;
  --green: #6f894e;
  --yellow: #77713f;
  --blue: #4d699b;
  --cyan: #597b75;
  --magenta: #b35c8b;
  --orange: #cc6d00;
  --accent: #cc6d00;
  --purple: #624c83;
}

/* @theme inline references vars so Tailwind utilities (bg-bg, text-fg, ...)
   automatically follow data-theme. */
@theme inline {
  --color-bg: var(--bg);
  --color-fg: var(--fg);
  --color-subtext: var(--subtext);
  --color-muted: var(--muted);
  --color-gray0: var(--gray0);
  --color-gray1: var(--gray1);
  --color-gray2: var(--gray2);
  --color-line: var(--line);
  --color-surface: var(--surface);
  --color-red: var(--red);
  --color-green: var(--green);
  --color-yellow: var(--yellow);
  --color-blue: var(--blue);
  --color-cyan: var(--cyan);
  --color-magenta: var(--magenta);
  --color-orange: var(--orange);
  --color-accent: var(--accent);
  --color-purple: var(--purple);
  --font-sans: "Space Grotesk", sans-serif;
}

body {
  background-color: var(--bg);
  color: var(--fg);
  font-family: "Space Grotesk", sans-serif;
  transition: background-color 150ms ease, color 150ms ease;
}
```

## Inline FOUC-prevention script

Placed as the FIRST child of `<head>` in `layout.tsx`. Kept tiny and dependency-free.

```tsx
const themeScript = `(function(){try{
  var k='task-board-theme';
  var p=localStorage.getItem(k);
  if(p!=='light'&&p!=='dark'&&p!=='system')p='system';
  var t=p;
  if(p==='system'){
    t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  }
  document.documentElement.dataset.theme=t;
}catch(e){document.documentElement.dataset.theme='dark';}})();`;
```

Injected as:

```tsx
<script dangerouslySetInnerHTML={{ __html: themeScript }} />
```

## `layout.tsx` updates

```tsx
<html lang="es" className="h-full antialiased" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: themeScript }} />
    {/* existing font preconnect + stylesheet */}
  </head>
  <body className="min-h-full flex flex-col">
    <ThemeProvider>
      <header className="flex justify-end p-4">
        <ThemeToggle />
      </header>
      {children}
    </ThemeProvider>
  </body>
</html>
```

Note: `suppressHydrationWarning` is scoped to `<html>` only — it does not propagate to descendants.

## Sequence

```
1. HTML parse begins
2. <head> inline script runs synchronously
   → reads localStorage + matchMedia
   → sets <html data-theme="dark|light">
3. Body paints with the correct palette (no FOUC)
4. React bundle loads, hydration begins
5. ThemeProvider mounts
   → useState initial: "system"
   → useEffect: readStoredPreference() + matchMedia subscribe
   → resolveTheme(pref, systemDark)
   → if computed theme differs from current dataset.theme, updates it
   → (in the normal path they match — no flicker)
6. User clicks ThemeToggle
   → setPreference(next)
   → writeStoredPreference (localStorage)
   → state updates → resolveTheme → effect syncs dataset.theme
7. OS changes color scheme while pref === "system"
   → matchMedia 'change' event → setSystemDark → resolveTheme → dataset updated
```

## Decisions & rationale

| Decision | Rationale |
|----------|-----------|
| `data-theme` attribute, not `class="dark"` | Works cleanly with existing `var(--xxx)` usage across components; zero class surgery. |
| Three-state preference (light/dark/system) with `system` default | Respects OS until user overrides; matches modern UX (VS Code, GitHub, etc.). |
| Inline blocking script in `<head>` | Only reliable way to avoid FOUC in App Router without `next-themes`. Teaches real React 19 / Next 16 patterns. |
| `suppressHydrationWarning` on `<html>` only | Necessary because the inline script mutates `<html>` before hydration; scope is narrow so real mismatches elsewhere still warn. |
| Pure helpers in `src/lib/theme.ts` | Enables unit testing without DOM; Strict TDD RED phase can cover logic completely before any component exists. |
| `@theme inline` uses `var(...)` | Makes Tailwind-generated utilities (`bg-bg`, `text-fg`, ...) track `data-theme` automatically. Without this, the classes would freeze on dark. |
| No `next-themes` dependency | This is a teaching project — we want to show the real mechanism, not hide it. |
| Emoji icons | Minimal scope; swappable later for an SVG icon set without touching logic. |

## Open questions resolved

- **Where does the toggle live?** → New `<header>` inside `layout.tsx`, top-right. `BoardShell` stays untouched.
- **Does the inline script need a nonce for CSP?** → Project has no CSP configured; skip. If CSP is added later, switch to a nonce-based `<Script strategy="beforeInteractive">`.
- **What if `localStorage` is blocked (private mode, embedded)?** → The script's `try/catch` falls back to `dark`. The provider's write attempts similarly fail silently via try/catch in `writeStoredPreference`.
