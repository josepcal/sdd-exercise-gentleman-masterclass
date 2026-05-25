---
name: task-board-theme
description: >
  Gentleman Kanagawa Blur theme for Task Board — Tailwind 4 @theme inline, CSS custom properties, color conventions.
  Trigger: When editing globals.css, styling components, or working with colors and design tokens.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## When to Use

- Styling new components or modifying existing styles
- Adding colors, backgrounds, or borders
- Working with `globals.css` or Tailwind configuration

## Critical Patterns

### Dual color system in globals.css

Two parallel systems exist — use the right one for the context:

| System | Where defined | Usage | Example |
|--------|--------------|-------|---------|
| `@theme inline` | Tailwind 4 tokens | `className` props | `className="bg-gray1 text-fg"` |
| `:root` CSS vars | Raw variables | `style` props | `style={{ color: "var(--accent)" }}` |

Use `className` for static styles, `style` for dynamic/conditional styles.

NEVER use raw hex values — always reference palette variables.

### Color palette

| Token | Hex | Role |
|-------|-----|------|
| `--bg` | `#06080f` | Page background |
| `--fg` | `#f3f6f9` | Primary text |
| `--subtext` | `#A1AABB` | Secondary text |
| `--muted` | `#8394A3` | Tertiary/hint text |
| `--gray0` | `#191e28` | Darkest surface |
| `--gray1` | `#1c212c` | Card background |
| `--gray2` | `#232a36` | Input background |
| `--line` | `#313342` | Borders |
| `--accent` | `#e0c15a` | Gold accent (buttons, highlights) |
| `--blue` | `#7fb4ca` | Todo column accent |
| `--yellow` | `#dfbd76` | In Progress column accent |
| `--green` | `#b7cc85` | Done column accent |
| `--red` | `#cb7c94` | Errors, delete actions |
| `--magenta` | `#ff8dd7` | Engram, highlights |
| `--cyan` | `#7aa89f` | SDD, terminal |
| `--orange` | `#deba87` | Warnings |
| `--purple` | `#a3b5d6` | Secondary accent |

### Card styling convention

```tsx
<div
  className="rounded-xl p-4"
  style={{
    background: "var(--gray1)",
    border: "1px solid var(--line)",
  }}
>
```

### Column accent mapping

```tsx
const COLUMN_ACCENTS = {
  todo: "var(--blue)",
  in_progress: "var(--yellow)",
  done: "var(--green)",
};
```

### Interactive states

| State | Style |
|-------|-------|
| Hover | Border color changes to column accent |
| Focus | Border accent `var(--accent)` (gold) |
| Drag over | Dashed border with column accent |
| Disabled | `opacity: 0.6`, `cursor: not-allowed` |
| Error | Border `var(--red)` |

### Font

Space Grotesk via Google Fonts CDN — set as `--font-sans` in `@theme inline`.

## Commands

```bash
# No build step for CSS — Tailwind 4 processes @theme inline at dev time
npm run dev
```
