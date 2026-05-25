import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { ThemeProvider, useTheme } from "@/components/theme-provider";
import { PREFERENCE, STORAGE_KEY, type Preference } from "@/lib/theme";

function Consumer() {
  const { preference, theme, setPreference } = useTheme();
  return (
    <div>
      <span data-testid="pref">{preference}</span>
      <span data-testid="theme">{theme}</span>
      <button type="button" onClick={() => setPreference("light" as Preference)}>
        set-light
      </button>
      <button type="button" onClick={() => setPreference("dark" as Preference)}>
        set-dark
      </button>
      <button type="button" onClick={() => setPreference("system" as Preference)}>
        set-system
      </button>
    </div>
  );
}

// Controllable matchMedia stub so tests can drive OS-level color-scheme changes.
interface MqlListener {
  (e: { matches: boolean; media: string }): void;
}
interface MqlHandle {
  matches: boolean;
  listeners: Set<MqlListener>;
  change(next: boolean): void;
}

function installMatchMedia(initialDark: boolean): MqlHandle {
  const handle: MqlHandle = {
    matches: initialDark,
    listeners: new Set(),
    change(next: boolean) {
      this.matches = next;
      for (const listener of this.listeners) {
        listener({ matches: next, media: "(prefers-color-scheme: dark)" });
      }
    },
  };
  const mm = (query: string) => {
    return {
      get matches() {
        return handle.matches;
      },
      media: query,
      onchange: null,
      addEventListener(_type: string, cb: MqlListener) {
        handle.listeners.add(cb);
      },
      removeEventListener(_type: string, cb: MqlListener) {
        handle.listeners.delete(cb);
      },
      addListener(cb: MqlListener) {
        handle.listeners.add(cb);
      },
      removeListener(cb: MqlListener) {
        handle.listeners.delete(cb);
      },
      dispatchEvent() {
        return true;
      },
    };
  };
  vi.stubGlobal("matchMedia", mm);
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: mm,
  });
  return handle;
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("renders children", async () => {
    installMatchMedia(true);
    render(
      <ThemeProvider>
        <p>hello</p>
      </ThemeProvider>
    );
    await expect.element(page.getByText("hello")).toBeVisible();
  });

  it("useTheme throws when used outside provider", async () => {
    // React swallows render errors and surfaces them via an error boundary.
    // Catch them with a boundary and assert the captured message.
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    let captured: Error | null = null;
    class Boundary extends (await import("react")).Component<
      { children: React.ReactNode },
      { error: Error | null }
    > {
      state = { error: null as Error | null };
      static getDerivedStateFromError(error: Error) {
        return { error };
      }
      componentDidCatch(error: Error) {
        captured = error;
      }
      render() {
        if (this.state.error) return <span data-testid="boundary">caught</span>;
        return this.props.children;
      }
    }

    render(
      <Boundary>
        <Consumer />
      </Boundary>
    );

    await expect.element(page.getByTestId("boundary")).toBeVisible();
    expect(captured).not.toBeNull();
    expect((captured as unknown as Error).message).toMatch(/ThemeProvider/i);
    errorSpy.mockRestore();
  });

  it("hydrates from stored preference and reflects it in context + dataset", async () => {
    installMatchMedia(true);
    localStorage.setItem(STORAGE_KEY, "light");

    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>
    );

    await expect.element(page.getByTestId("pref")).toHaveTextContent("light");
    await expect.element(page.getByTestId("theme")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("in system mode resolves via matchMedia", async () => {
    installMatchMedia(true);
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>
    );
    await expect.element(page.getByTestId("pref")).toHaveTextContent("system");
    await expect.element(page.getByTestId("theme")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("reacts to matchMedia change events while in system mode", async () => {
    const mql = installMatchMedia(true);
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>
    );

    await expect.element(page.getByTestId("theme")).toHaveTextContent("dark");

    mql.change(false);

    await expect.element(page.getByTestId("theme")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("setPreference('light') writes to localStorage and updates dataset", async () => {
    installMatchMedia(true);
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>
    );

    await page.getByText("set-light").click();

    await expect.element(page.getByTestId("pref")).toHaveTextContent("light");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("setPreference('dark') updates dataset.theme to 'dark'", async () => {
    installMatchMedia(false);
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>
    );

    await page.getByText("set-dark").click();

    await expect.element(page.getByTestId("pref")).toHaveTextContent("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("after switching out of system, OS changes do not override explicit choice", async () => {
    const mql = installMatchMedia(true);
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>
    );

    await page.getByText("set-light").click();
    await expect.element(page.getByTestId("theme")).toHaveTextContent("light");

    // OS flips to dark — but user explicitly chose light, so theme must stay light.
    mql.change(true);
    await expect.element(page.getByTestId("theme")).toHaveTextContent("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

// Silence unused type import in emitted JS while keeping the import as a
// declaration-only reference for the Preference helper shape.
export type { Preference as _P } from "@/lib/theme";
// Reference PREFERENCE so linters treat it as used even though we use string literals above for clarity.
void PREFERENCE;
