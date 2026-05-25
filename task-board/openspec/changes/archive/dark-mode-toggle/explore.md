# Explore: dark-mode-toggle

## Context — Current theme system (verified)

- `src/app/globals.css` defines a SINGLE dark palette twice:
  - Inside `@theme inline { ... }` (Tailwind 4 design tokens → generates `bg-bg`, `text-fg`, etc.)
  - Inside `:root { ... }` (raw CSS variables consumed directly via `var(--bg)`)
- No light palette exists. No `data-theme` attribute. No provider. No persistence.
- `src/app/layout.tsx` is a Server Component. `<html lang="es" className="h-full antialiased">`. `<body>` inherits `background-color: var(--bg)` and `color: var(--fg)` from `globals.css`.
- `src/components/board-shell.tsx` and siblings reference tokens through `var(--blue)`, `var(--yellow)`, `var(--green)` inline styles AND Tailwind utility classes. Any theme solution must keep both channels working.

## Problem

- Users want light mode for daytime use; dark is currently the only option.
- The switch MUST be free of Flash Of Unstyled Content (FOUC) — the wrong palette cannot appear on first paint, even for a single frame.
- The solution MUST work with App Router (Server Component layout) and React 19 (no `useMemo`/`useCallback`, ref as prop, etc.).

## Approaches considered

### A — `class="dark"` on `<html>` (Tailwind native `dark:` variant)
- **Pros**: idiomatic Tailwind, zero custom CSS selectors.
- **Cons**: would require rewriting every component that currently uses `var(--xxx)` or `bg-bg` / `text-fg` to add `dark:` variants; double the class surface; conflicts with `@theme inline` variable-based approach already in place.
- **Verdict**: REJECTED — too invasive for existing code.

### B — `data-theme="dark|light"` attribute on `<html>` + CSS variable swap ✅
- **Pros**: existing CSS variables keep working unchanged in components; swap happens at the `:root` level; Tailwind `@theme inline` tokens automatically track because they resolve `var(--bg)` at runtime; zero component rewrites.
- **Cons**: requires a tiny bit of custom CSS (`[data-theme="light"] { ... }`); slightly less "standard" than Tailwind `dark:`.
- **Verdict**: RECOMMENDED.

### C — CSS-only via `@media (prefers-color-scheme: light)`
- **Pros**: zero JS, zero FOUC by construction.
- **Cons**: no user override; the task says "users can switch" — this alone does not satisfy the requirement.
- **Verdict**: REJECTED as sole solution, but the `system` preference branch WILL reuse this media query.

## FOUC prevention

The only reliable way in App Router without `next-themes` is a **tiny inline blocking `<script>` in `<head>`** that:
1. Reads `localStorage.getItem('task-board-theme')`.
2. If missing or `'system'`, falls back to `matchMedia('(prefers-color-scheme: dark)')`.
3. Sets `document.documentElement.dataset.theme = 'dark' | 'light'` BEFORE paint.

Because it runs synchronously before body paint, no wrong-theme frame is ever rendered. React then hydrates with `suppressHydrationWarning` on `<html>` (the attribute is set by the script, not by SSR, so React's mismatch check must be silenced on that element only).

## Persistence

- `localStorage` key: `task-board-theme`
- Stored values: `"light" | "dark" | "system"` (three-state preference)
- `"system"` is the DEFAULT when nothing is stored — respects the OS until the user explicitly overrides.

## Runtime synchronization

- A `<ThemeProvider>` client component holds `preference` in React state and mirrors it to `document.documentElement.dataset.theme` via effect.
- When `preference === 'system'`, the provider subscribes to `matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ...)` and updates the resolved theme live.
- The toggle button cycles: `system → light → dark → system`.

## Recommendation

**Approach B + three-state preference + inline FOUC script + React provider.**

This gives us:
- Zero component rewrites (existing `var(--xxx)` keeps working).
- No FOUC (inline script runs before paint).
- OS awareness (system mode follows `prefers-color-scheme` and reacts live).
- Real React 19 teaching value (no dependency on `next-themes`).
- Testable pure helpers (`resolveTheme`, `readStoredPreference`, `writeStoredPreference`) kept separate from the provider.
