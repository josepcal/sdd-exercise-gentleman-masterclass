# Proposal: dark-mode-toggle

## Why

The task-board currently ships with a single dark palette (Kanagawa Blur). Users working in bright environments want a light option. We also want to respect the user's OS preference by default so first-time visitors get the theme that matches their system without any interaction.

## What changes

- Add a **light palette** (Kanagawa Lotus inspired) to `src/app/globals.css`, scoped under `[data-theme="light"]`. Keep the dark palette as `:root` default AND under `[data-theme="dark"]`.
- Update `@theme inline` to reference `var(--bg)`, `var(--fg)`, etc. so Tailwind-generated classes (`bg-bg`, `text-fg`, `bg-surface`, ...) automatically follow the active theme.
- Add `src/lib/theme.ts` — pure helpers: `THEME` const-object, `Theme` / `Preference` types, `STORAGE_KEY`, `resolveTheme`, `readStoredPreference`, `writeStoredPreference`.
- Add `src/components/theme-provider.tsx` — `"use client"` context provider. Holds `preference` state; exposes `setPreference`; syncs `document.documentElement.dataset.theme`; listens to `matchMedia` changes in `system` mode.
- Add `src/components/theme-toggle.tsx` — `"use client"` accessible button that cycles `system → light → dark → system`.
- Update `src/app/layout.tsx`:
  - Add `suppressHydrationWarning` to `<html>`.
  - Inject a tiny inline blocking script in `<head>` that sets `data-theme` BEFORE first paint.
  - Wrap `{children}` in `<ThemeProvider>`.
  - Mount `<ThemeToggle>` in the layout header area (or let `BoardShell` expose a slot — decided in design).

## Out of scope

- Per-component opt-outs (e.g., "this card stays dark").
- Fancy theme transition animations beyond a single global CSS `transition` on background/color.
- Custom palettes beyond light/dark.
- Server-side theme persistence (cookies, DB) — `localStorage` is sufficient for a single-user Kanban demo.

## Risks

1. **Hydration mismatch** — the inline script mutates `<html>` before React hydrates. Mitigation: `suppressHydrationWarning` on `<html>` ONLY (narrow scope; does not mask real issues).
2. **FOUC** — mitigated by the inline blocking script placed at the top of `<head>`.
3. **Accessibility** — the toggle must be a real `<button>`, keyboard reachable, with `aria-label` reflecting the next action and (optionally) `aria-pressed` / state announcement.
4. **Tailwind token staleness** — if `@theme inline` hard-codes hex values instead of `var(...)`, the classes won't follow `data-theme`. Design calls this out explicitly.

## Rollback

Purely additive: revert the diff. No DB changes, no API changes, no migration. The existing dark palette becomes the only palette again.
