# Tasks: dark-mode-toggle

**Strict TDD enabled.** Every implementation task (G) MUST be preceded by a failing test task (R). Do not skip the RED step. Do not write implementation before the failing test exists.

Legend: **R** = RED (failing test), **G** = GREEN (make it pass), **Rf** = REFACTOR (optional cleanup while staying green).

---

## Phase 1 — Pure helpers (`src/lib/theme.ts`)

- [x] **1.1 R** — Write failing unit tests in `src/lib/__tests__/theme.test.ts` (Vitest jsdom).
  - `THEME` and `PREFERENCE` const-objects expose the expected string literals.
  - `resolveTheme('system', true) === 'dark'`
  - `resolveTheme('system', false) === 'light'`
  - `resolveTheme('light', true) === 'light'`
  - `resolveTheme('dark', false) === 'dark'`
  - `nextPreference('system') === 'light'`
  - `nextPreference('light') === 'dark'`
  - `nextPreference('dark') === 'system'`
  - `readStoredPreference()` returns `'system'` when key is missing.
  - `readStoredPreference()` returns `'system'` when key is invalid (`'purple'`).
  - `readStoredPreference()` returns `'light'` / `'dark'` / `'system'` when stored.
  - `writeStoredPreference('light')` persists to localStorage under `task-board-theme`.
  - Helper wraps localStorage access in try/catch (simulate by stubbing `localStorage.setItem` to throw — must not propagate).
  - Run `npm run test:unit` → confirm RED.
- [x] **1.2 G** — Implement `src/lib/theme.ts` so all tests pass.
  - Const-object pattern for `THEME` and `PREFERENCE`.
  - `type Theme`, `type Preference` via `(typeof X)[keyof typeof X]`.
  - Export `STORAGE_KEY = "task-board-theme"`.
  - Export `resolveTheme`, `readStoredPreference`, `writeStoredPreference`, `nextPreference`.
  - `import type` for any type-only imports.
  - Run `npm run test:unit` → confirm GREEN.

---

## Phase 2 — Theme provider (`src/components/theme-provider.tsx`)

- [x] **2.1 R** — Write failing browser tests in `src/components/__tests__/theme-provider.browser.test.tsx` (Vitest Browser Mode).
  - Renders children.
  - `useTheme()` throws when used outside the provider.
  - On mount, reads stored preference via helper and reflects it in context.
  - On mount, sets `document.documentElement.dataset.theme` to the resolved theme.
  - When preference is `system`, reacts to `matchMedia('(prefers-color-scheme: dark)').change` events (simulate by dispatching a change).
  - `setPreference('light')` writes to localStorage AND updates `dataset.theme` to `'light'`.
  - `setPreference('dark')` updates `dataset.theme` to `'dark'`.
  - Changing preference from `system → light` stops reacting to OS changes (optional — or simply verifies behavior stays correct).
  - Run `npm run test:browser` → confirm RED.
- [x] **2.2 G** — Implement `src/components/theme-provider.tsx`.
  - `"use client"` directive at top.
  - React 19: named imports from `react`; `createContext` + `use()` (not `useContext`); context as JSX provider (no `.Provider`).
  - Export `ThemeProvider` component and `useTheme` hook.
  - `useState<Preference>(PREFERENCE.SYSTEM)` initial (inline script already set dataset correctly).
  - `useEffect` to hydrate from `readStoredPreference()` + subscribe to `matchMedia`.
  - `useEffect` to sync `document.documentElement.dataset.theme` whenever resolved theme changes.
  - `setPreference` writes to storage + updates state.
  - NO `useMemo` / `useCallback`.
  - Run `npm run test:browser` → confirm GREEN.

---

## Phase 3 — Toggle UI (`src/components/theme-toggle.tsx`)

- [x] **3.1 R** — Write failing browser tests in `src/components/__tests__/theme-toggle.browser.test.tsx` (Vitest Browser Mode).
  - Renders a real `<button>` element (`getByRole('button')`).
  - `aria-label` matches the next action for each starting preference:
    - starting `system` → label "Switch to light theme"
    - starting `light` → label "Switch to dark theme"
    - starting `dark` → label "Use system theme"
  - Clicking the button advances preference by one step.
  - Three clicks return to the starting preference.
  - Keyboard activation: `Tab` focuses the button, `Enter` advances preference.
  - Focus ring is present (class contains `focus-visible:ring`).
  - Wrapped in a test harness that mounts `<ThemeProvider>` around it.
  - Run `npm run test:browser` → confirm RED.
- [x] **3.2 G** — Implement `src/components/theme-toggle.tsx`.
  - `"use client"` directive.
  - Real `<button type="button">`.
  - `aria-label` derived from `nextPreference(current)`.
  - `onClick={() => setPreference(nextPreference(preference))}`.
  - Tailwind classes only (no `var()` in `className`, no hex literals).
  - Semantic utilities from `@theme inline` (`bg-surface`, `text-fg`, `border-line`, etc.).
  - `focus-visible:ring-2 focus-visible:ring-accent` for focus ring.
  - Icon span with `aria-hidden="true"`.
  - Run `npm run test:browser` → confirm GREEN.

---

## Phase 4 — CSS palette + layout integration

- [x] **4.1 G** — Update `src/app/globals.css`.
  - Keep `:root` with dark tokens as the default fallback.
  - Add `[data-theme="dark"] { ... }` block mirroring `:root`.
  - Add `[data-theme="light"] { ... }` block with the Kanagawa Lotus palette (values in `design.md`).
  - Update `@theme inline` so every `--color-*` token references `var(--*)` instead of a hex literal.
  - Add `transition: background-color 150ms ease, color 150ms ease` to `body`.
  - (Style-level change — validated by Phase 5 E2E + manual visual check; no direct unit test.)
- [x] **4.2 G** — Update `src/app/layout.tsx`.
  - Add `suppressHydrationWarning` to `<html>`.
  - Inject inline FOUC-prevention script as the first child of `<head>` via `<script dangerouslySetInnerHTML>`.
  - Import `ThemeProvider` and `ThemeToggle`.
  - Wrap `{children}` in `<ThemeProvider>`.
  - Add a `<header className="flex justify-end p-4">` containing `<ThemeToggle />` inside the provider, above `{children}`.
  - Keep `layout.tsx` as a Server Component (do NOT add `"use client"`).
  - Ensure `await params` rules are not violated (layout has no params here).

---

## Phase 5 — E2E (Playwright)

- [x] **5.1 R** — Write failing E2E spec in `e2e/theme-toggle.spec.ts` with a Page Object in `e2e/pages/theme-toggle-page.ts`.
  - Page Object exposes: `goto()`, `toggle()`, `getDataTheme()`, `getStoredPreference()`, `getToggleLabel()`.
  - Selectors use `getByRole('button', { name: /theme/i })`.
  - Test tags: `@theme`.
  - Scenarios:
    1. Visit `/` → `<html>` has a `data-theme` attribute (`dark` or `light`).
    2. Click toggle → preference advances; `data-theme` updates; `localStorage['task-board-theme']` reflects new preference.
    3. Click toggle until `light` → reload page → `data-theme === 'light'` (no dark flash — use a screenshot assertion or an immediate attribute check post-navigation).
    4. Click through the full cycle (`system → light → dark → system`) and assert `data-theme` after each click.
    5. Keyboard: `Tab` focuses the toggle; `Enter` advances.
  - Use `page.emulateMedia({ colorScheme: 'dark' })` / `'light'` in setup for deterministic system-mode tests.
  - Run `npm run test:e2e` → confirm RED.
- [x] **5.2 G** — Make the E2E pass. Likely already green if Phase 4 is correct; iterate on selectors / timing if not.

---

## Phase 6 — Quality gates

- [x] **6.1** — `npm run lint` clean. (All change-owned files lint clean. Pre-existing `any` errors in untracked `src/app/api/tasks/__tests__/routes.test.ts` are NOT part of this change.)
- [x] **6.2** — `npx tsc --noEmit` clean.
- [x] **6.3** — `npm run test:unit` clean (68 passed).
- [x] **6.4** — `npm run test:browser` clean (25 passed).
- [x] **6.5** — `npm run test:e2e` clean (17 passed).
- [ ] **6.6** — Manual smoke check (left for verifier / human pass).

---

## Out of scope for this change

- Per-component dark/light opt-outs.
- Animated theme transitions beyond the 150ms body fade.
- Server-side persistence (cookies / DB).
- Custom user palettes.
- Swapping the emoji icons for an SVG icon set (trivial follow-up).
