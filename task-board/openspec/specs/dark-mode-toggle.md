# Spec: dark-mode-toggle

## Requirements (RFC 2119)

### R1 — Three-state preference
The system MUST support exactly three theme preferences: `light`, `dark`, `system`.

### R2 — Persistence
The system MUST persist the user preference in `localStorage` under the key `task-board-theme`. On load, the system MUST read this key and, if present and valid, use it as the initial preference.

### R3 — Default
When no value is stored (first visit, cleared storage, invalid value), the system MUST default the preference to `system`.

### R4 — System mode tracks OS
When the preference is `system`, the resolved theme MUST follow `window.matchMedia('(prefers-color-scheme: dark)')`. The system MUST react to runtime OS preference changes while in `system` mode (via `matchMedia.addEventListener('change', ...)`).

### R5 — FOUC prevention
The system MUST apply the resolved theme to the `<html>` element via the `data-theme` attribute BEFORE first paint. This MUST be done with a blocking inline script placed in `<head>` so that no frame renders with the wrong palette.

### R6 — Toggle control
The system MUST expose a visible UI control (a real `<button>`) that allows the user to change the preference. The control MUST:
- Be keyboard reachable (native `<button>` is sufficient).
- Have a visible focus ring.
- Expose an accessible name via `aria-label` that reflects the NEXT action (e.g. "Switch to light theme").

### R7 — Cycle order
The toggle SHOULD cycle preferences in the order `system → light → dark → system`.

### R8 — No hydration warnings
The system MUST NOT produce React hydration warnings. The `<html>` element MUST use `suppressHydrationWarning` because the inline script mutates it before hydration.

### R9 — CSS variables drive both channels
Components that use `var(--bg)` / `var(--fg)` / ... directly AND components that use Tailwind classes (`bg-bg`, `text-fg`) MUST both update when the theme changes. The `@theme inline` block MUST reference `var(...)` values so Tailwind-generated utilities follow `data-theme`.

### R10 — No server-side theme
The system MAY render the initial HTML without knowing the user's preference. Theme resolution is a client concern.

## Scenarios

### Scenario 1 — First visit, OS prefers dark
- **Given** the user has never visited the site
- **And** `window.matchMedia('(prefers-color-scheme: dark)').matches === true`
- **When** the page loads
- **Then** `document.documentElement.dataset.theme === 'dark'` before first paint
- **And** the stored preference is `system` (no write yet)
- **And** `localStorage.getItem('task-board-theme')` is `null`

### Scenario 2 — First visit, OS prefers light
- **Given** the user has never visited the site
- **And** `window.matchMedia('(prefers-color-scheme: dark)').matches === false`
- **When** the page loads
- **Then** `document.documentElement.dataset.theme === 'light'` before first paint

### Scenario 3 — Toggle from system to light
- **Given** the user is on first visit with preference `system` and resolved theme `dark`
- **When** the user clicks the theme toggle once
- **Then** the preference becomes `light`
- **And** `document.documentElement.dataset.theme === 'light'`
- **And** `localStorage.getItem('task-board-theme') === 'light'`
- **And** the toggle's `aria-label` reflects the next action (e.g. "Switch to dark theme")

### Scenario 4 — Persistence across reload
- **Given** the user set the preference to `light` in a previous session
- **When** the user reloads the page
- **Then** `document.documentElement.dataset.theme === 'light'` before first paint
- **And** no `dark` frame is ever rendered

### Scenario 5 — OS preference changes while in system mode
- **Given** the user's preference is `system` and the OS is currently dark
- **And** `document.documentElement.dataset.theme === 'dark'`
- **When** the OS switches to light mode
- **Then** `document.documentElement.dataset.theme === 'light'` without a page reload
- **And** the stored preference remains `system`

### Scenario 6 — Accessibility
- **Given** the theme toggle is rendered
- **When** the user focuses it via `Tab`
- **Then** a visible focus ring appears
- **And** the element has `role="button"` (implicit via `<button>`)
- **And** `aria-label` is non-empty and describes the next action
- **When** the user presses `Enter` or `Space`
- **Then** the preference advances by one step in the cycle

### Scenario 7 — Cycle order
- **Given** any starting preference
- **When** the user clicks the toggle three times
- **Then** the preference returns to its starting value
- **And** the order followed is `system → light → dark → system`

### Scenario 8 — Invalid stored value
- **Given** `localStorage.getItem('task-board-theme') === 'purple'` (corrupted)
- **When** the page loads
- **Then** the system treats the preference as `system`
- **And** does not throw
