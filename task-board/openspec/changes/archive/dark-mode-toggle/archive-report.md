# Archive Report — dark-mode-toggle

**Archived**: 2026-04-07
**Status**: COMPLETED — verify PASS

## Summary

Shipped a three-state dark/light/system theme toggle for the task board, persisting the user's preference under `task-board-theme` in localStorage and preventing FOUC via a blocking inline `<head>` script that sets `data-theme` before first paint. The feature follows React 19 conventions (named imports, `createContext` + `use()`, JSX context provider, no `useMemo`/`useCallback`), the TypeScript const-object pattern for `THEME` / `PREFERENCE`, and bridges Tailwind 4 utilities to CSS variables via `@theme inline` so palette tokens flip atomically when `data-theme` changes.

Verification passed with 10/10 requirements and 8/8 scenarios covered, all quality gates green, and zero critical or warning findings. Five non-blocking suggestions (mostly pre-existing repo lint debt outside this change's scope) are carried forward.

## Files Touched

Created:
- `src/lib/theme.ts` — pure helpers (`resolveTheme`, `readStoredPreference`, `writeStoredPreference`, `nextPreference`, `STORAGE_KEY`, `THEME`, `PREFERENCE`)
- `src/lib/__tests__/theme.test.ts` — unit tests (Vitest jsdom)
- `src/components/theme-provider.tsx` — client provider with `use()` hook, matchMedia subscription, dataset sync
- `src/components/__tests__/theme-provider.browser.test.tsx` — browser tests
- `src/components/theme-toggle.tsx` — accessible `<button>` cycling `system → light → dark → system`
- `src/components/__tests__/theme-toggle.browser.test.tsx` — browser tests
- `e2e/theme-toggle.spec.ts` — Playwright E2E (`@theme` tag)
- `e2e/pages/theme-toggle-page.ts` — Page Object

Modified:
- `src/app/layout.tsx` — `suppressHydrationWarning`, inline FOUC script as first `<head>` child, `ThemeProvider` wrap, `<header>` with `<ThemeToggle />`
- `src/app/globals.css` — `[data-theme="dark"]` and `[data-theme="light"]` blocks (Kanagawa Lotus palette for light), `@theme inline` rewired to `var(--*)`, 150ms body color transition

## Test Results
- Unit: 68/68
- Browser: 25/25
- E2E: 17/17
- Lint: pass (change-owned files)
- Typecheck: pass

## Spec Synced
- openspec/specs/dark-mode-toggle.md ← from openspec/changes/dark-mode-toggle/specs/dark-mode-toggle.md (new canonical spec — no prior capability existed)

## Artifacts (now archived)
- openspec/changes/archive/dark-mode-toggle/explore.md
- openspec/changes/archive/dark-mode-toggle/proposal.md
- openspec/changes/archive/dark-mode-toggle/design.md
- openspec/changes/archive/dark-mode-toggle/tasks.md
- openspec/changes/archive/dark-mode-toggle/specs/dark-mode-toggle.md
- openspec/changes/archive/dark-mode-toggle/verify-report.md

## Engram Topics
- sdd/dark-mode-toggle/explore
- sdd/dark-mode-toggle/proposal
- sdd/dark-mode-toggle/spec
- sdd/dark-mode-toggle/design
- sdd/dark-mode-toggle/tasks
- sdd/dark-mode-toggle/apply-progress
- sdd/dark-mode-toggle/verify-report
- sdd/dark-mode-toggle/archive-report (this report)

## Open Items / Suggestions Carried Forward

1. **Repo lint debt (pre-existing, NOT owned by this change)**: `src/app/api/tasks/__tests__/routes.test.ts` has 26 `@typescript-eslint/no-explicit-any` errors and `e2e/base-page.ts` has 1 unused import warning. Track in a separate cleanup change.
2. **Layout.tsx `@next/next/no-page-custom-font` warning (pre-existing)** on the Google Fonts `<link>`. Not introduced here — script insertion only rearranged pre-existing head content.
3. **Stale brief reference to `board-shell.tsx`**: the verify brief mentioned it as the toggle host, but the toggle is mounted in `src/app/layout.tsx` per `tasks.md` 4.2. The implementation is correct; the brief reference is stale.
4. **Coverage directory lint noise**: `coverage/block-navigation.js` triggers lint warnings. Add `coverage/` to the ESLint ignore list in a follow-up.
5. **Scenario 2 direct E2E coverage**: no dedicated browser/E2E test asserts "first visit, OS prefers light → `data-theme=light` pre-paint". Currently covered indirectly via `installMatchMedia(false)` provider tests and `CP-T01`'s `expect(["dark","light"]).toContain(theme)`. Consider a dedicated `colorScheme: 'light'` + empty-storage E2E assertion for full symmetry.

## Next Steps
- Optional follow-ups from verify suggestions above (lint cleanup change, symmetric E2E for light-default).
- Possible commit message: `feat: add dark mode toggle with system preference support`
