import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  THEME,
  PREFERENCE,
  STORAGE_KEY,
  resolveTheme,
  nextPreference,
  readStoredPreference,
  writeStoredPreference,
} from "@/lib/theme";

// The unit project runs in `node` env, so there is no `window` / `localStorage`.
// We stub a minimal localStorage on globalThis for the duration of the tests.
interface FakeStorage {
  store: Record<string, string>;
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
  clear: () => void;
}

function installFakeLocalStorage(): FakeStorage {
  const fake: FakeStorage = {
    store: {},
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(this.store, k)
        ? this.store[k]
        : null;
    },
    setItem(k, v) {
      this.store[k] = String(v);
    },
    removeItem(k) {
      delete this.store[k];
    },
    clear() {
      this.store = {};
    },
  };
  // Attach to globalThis so `typeof localStorage !== "undefined"` checks pass.
  (globalThis as unknown as { localStorage: FakeStorage }).localStorage = fake;
  return fake;
}

function uninstallFakeLocalStorage(): void {
  delete (globalThis as unknown as { localStorage?: FakeStorage }).localStorage;
}

describe("theme — const objects", () => {
  it("THEME exposes light and dark", () => {
    expect(THEME.LIGHT).toBe("light");
    expect(THEME.DARK).toBe("dark");
  });

  it("PREFERENCE exposes light, dark, system", () => {
    expect(PREFERENCE.LIGHT).toBe("light");
    expect(PREFERENCE.DARK).toBe("dark");
    expect(PREFERENCE.SYSTEM).toBe("system");
  });

  it("STORAGE_KEY is 'task-board-theme'", () => {
    expect(STORAGE_KEY).toBe("task-board-theme");
  });
});

describe("resolveTheme", () => {
  it("system + systemDark=true -> dark", () => {
    expect(resolveTheme(PREFERENCE.SYSTEM, true)).toBe(THEME.DARK);
  });
  it("system + systemDark=false -> light", () => {
    expect(resolveTheme(PREFERENCE.SYSTEM, false)).toBe(THEME.LIGHT);
  });
  it("light ignores systemDark", () => {
    expect(resolveTheme(PREFERENCE.LIGHT, true)).toBe(THEME.LIGHT);
    expect(resolveTheme(PREFERENCE.LIGHT, false)).toBe(THEME.LIGHT);
  });
  it("dark ignores systemDark", () => {
    expect(resolveTheme(PREFERENCE.DARK, true)).toBe(THEME.DARK);
    expect(resolveTheme(PREFERENCE.DARK, false)).toBe(THEME.DARK);
  });
});

describe("nextPreference — cycle system -> light -> dark -> system", () => {
  it("system -> light", () => {
    expect(nextPreference(PREFERENCE.SYSTEM)).toBe(PREFERENCE.LIGHT);
  });
  it("light -> dark", () => {
    expect(nextPreference(PREFERENCE.LIGHT)).toBe(PREFERENCE.DARK);
  });
  it("dark -> system", () => {
    expect(nextPreference(PREFERENCE.DARK)).toBe(PREFERENCE.SYSTEM);
  });
});

describe("readStoredPreference", () => {
  let storage: FakeStorage;

  beforeEach(() => {
    storage = installFakeLocalStorage();
  });
  afterEach(() => {
    uninstallFakeLocalStorage();
  });

  it("returns 'system' when key is missing", () => {
    expect(readStoredPreference()).toBe(PREFERENCE.SYSTEM);
  });

  it("returns 'system' when stored value is invalid", () => {
    storage.setItem(STORAGE_KEY, "purple");
    expect(readStoredPreference()).toBe(PREFERENCE.SYSTEM);
  });

  it("returns 'light' when stored", () => {
    storage.setItem(STORAGE_KEY, "light");
    expect(readStoredPreference()).toBe(PREFERENCE.LIGHT);
  });

  it("returns 'dark' when stored", () => {
    storage.setItem(STORAGE_KEY, "dark");
    expect(readStoredPreference()).toBe(PREFERENCE.DARK);
  });

  it("returns 'system' when stored", () => {
    storage.setItem(STORAGE_KEY, "system");
    expect(readStoredPreference()).toBe(PREFERENCE.SYSTEM);
  });

  it("returns 'system' and does not throw when localStorage is unavailable", () => {
    uninstallFakeLocalStorage();
    expect(() => readStoredPreference()).not.toThrow();
    expect(readStoredPreference()).toBe(PREFERENCE.SYSTEM);
  });
});

describe("writeStoredPreference", () => {
  let storage: FakeStorage;

  beforeEach(() => {
    storage = installFakeLocalStorage();
  });
  afterEach(() => {
    uninstallFakeLocalStorage();
  });

  it("persists the preference under STORAGE_KEY", () => {
    writeStoredPreference(PREFERENCE.LIGHT);
    expect(storage.getItem(STORAGE_KEY)).toBe("light");
    writeStoredPreference(PREFERENCE.DARK);
    expect(storage.getItem(STORAGE_KEY)).toBe("dark");
    writeStoredPreference(PREFERENCE.SYSTEM);
    expect(storage.getItem(STORAGE_KEY)).toBe("system");
  });

  it("swallows errors thrown by localStorage.setItem", () => {
    const spy = vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(() => writeStoredPreference(PREFERENCE.LIGHT)).not.toThrow();
    spy.mockRestore();
  });

  it("does not throw when localStorage is unavailable", () => {
    uninstallFakeLocalStorage();
    expect(() => writeStoredPreference(PREFERENCE.DARK)).not.toThrow();
  });
});
