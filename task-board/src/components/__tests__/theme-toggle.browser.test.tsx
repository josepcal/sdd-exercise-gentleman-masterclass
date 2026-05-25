import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { STORAGE_KEY } from "@/lib/theme";

function installMatchMedia(initialDark: boolean): void {
  const mm = (query: string) => ({
    matches: initialDark,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return true;
    },
  });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: mm,
  });
}

function Harness() {
  return (
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  );
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("renders a real <button> element", async () => {
    installMatchMedia(true);
    render(<Harness />);
    const btn = page.getByRole("button");
    await expect.element(btn).toBeVisible();
  });

  it("aria-label reflects next action — starting from system → 'Switch to light theme'", async () => {
    installMatchMedia(true);
    render(<Harness />);
    const btn = page.getByRole("button", { name: /switch to light theme/i });
    await expect.element(btn).toBeVisible();
  });

  it("aria-label after one click — starting system → label becomes 'Switch to dark theme'", async () => {
    installMatchMedia(true);
    render(<Harness />);
    await page.getByRole("button").click();
    const btn = page.getByRole("button", { name: /switch to dark theme/i });
    await expect.element(btn).toBeVisible();
  });

  it("aria-label after two clicks — system → light → dark, label becomes 'Use system theme'", async () => {
    installMatchMedia(true);
    render(<Harness />);
    await page.getByRole("button").click();
    await page.getByRole("button").click();
    const btn = page.getByRole("button", { name: /use system theme/i });
    await expect.element(btn).toBeVisible();
  });

  it("three clicks return to starting preference (system)", async () => {
    installMatchMedia(true);
    render(<Harness />);
    await page.getByRole("button").click();
    await page.getByRole("button").click();
    await page.getByRole("button").click();
    // Back to system → next is light again
    await expect
      .element(page.getByRole("button", { name: /switch to light theme/i }))
      .toBeVisible();
  });

  it("clicking the toggle persists the new preference to localStorage", async () => {
    installMatchMedia(true);
    render(<Harness />);
    await page.getByRole("button").click();
    expect(localStorage.getItem(STORAGE_KEY)).toBe("light");
  });

  it("keyboard activation: Tab focuses the button, Enter advances preference", async () => {
    installMatchMedia(true);
    render(<Harness />);

    // Use the user-event tab/keyboard API
    await userEvent.tab();
    const btnEl = document.activeElement;
    expect(btnEl?.tagName).toBe("BUTTON");

    await userEvent.keyboard("{Enter}");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("light");
  });

  it("button has a focus-visible ring class", async () => {
    installMatchMedia(true);
    render(<Harness />);
    const btn = page.getByRole("button");
    await expect.element(btn).toBeVisible();
    const el = btn.element() as HTMLButtonElement;
    expect(el.className).toMatch(/focus-visible:ring/);
  });
});
