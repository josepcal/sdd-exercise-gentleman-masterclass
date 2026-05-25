import { test, expect } from "@playwright/test";
import { ThemeTogglePage } from "./theme-toggle-page";

test.describe("Theme Toggle", () => {
  let themePage: ThemeTogglePage;

  test.beforeEach(async ({ page, context }) => {
    // Start each test from a clean storage state.
    await context.clearCookies();
    themePage = new ThemeTogglePage(page);
  });

  test("CP-T01: applies a data-theme attribute on first paint",
    { tag: ["@critical", "@e2e", "@theme", "@THEME-E2E-001"] },
    async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await themePage.goto();
      await themePage.clearStoredPreference();
      await themePage.reload();

      const theme = await themePage.getDataTheme();
      expect(["dark", "light"]).toContain(theme);
    }
  );

  test("CP-T02: clicking toggle advances preference, updates data-theme and localStorage",
    { tag: ["@critical", "@e2e", "@theme", "@THEME-E2E-002"] },
    async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await themePage.goto();
      await themePage.clearStoredPreference();
      await themePage.reload();

      // First click: system → light
      await themePage.clickToggle();
      expect(await themePage.getDataTheme()).toBe("light");
      expect(await themePage.getStoredPreference()).toBe("light");
    }
  );

  test("CP-T03: light preference persists across reload (no dark flash)",
    { tag: ["@critical", "@e2e", "@theme", "@THEME-E2E-003"] },
    async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await themePage.goto();
      await themePage.clearStoredPreference();
      await themePage.reload();

      await themePage.clickToggle();
      expect(await themePage.getDataTheme()).toBe("light");

      await themePage.reload();

      // Immediately after navigation the inline script must already have set data-theme=light.
      expect(await themePage.getDataTheme()).toBe("light");
      expect(await themePage.getStoredPreference()).toBe("light");
    }
  );

  test("CP-T04: full cycle system → light → dark → system",
    { tag: ["@critical", "@e2e", "@theme", "@THEME-E2E-004"] },
    async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await themePage.goto();
      await themePage.clearStoredPreference();
      await themePage.reload();

      // Start: system, OS=dark → resolved dark
      expect(await themePage.getDataTheme()).toBe("dark");

      // system → light
      await themePage.clickToggle();
      expect(await themePage.getDataTheme()).toBe("light");
      expect(await themePage.getStoredPreference()).toBe("light");

      // light → dark
      await themePage.clickToggle();
      expect(await themePage.getDataTheme()).toBe("dark");
      expect(await themePage.getStoredPreference()).toBe("dark");

      // dark → system (OS still dark → resolved dark)
      await themePage.clickToggle();
      expect(await themePage.getDataTheme()).toBe("dark");
      expect(await themePage.getStoredPreference()).toBe("system");
    }
  );

  test("CP-T05: keyboard — Tab focuses the toggle, Enter advances",
    { tag: ["@high", "@e2e", "@theme", "@THEME-E2E-005"] },
    async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await themePage.goto();
      await themePage.clearStoredPreference();
      await themePage.reload();

      // Tab through the page until the toggle is focused. The header is the
      // first interactive region in the layout, so a single Tab should land here.
      await page.keyboard.press("Tab");
      const focusedAria = await page.evaluate(
        () => document.activeElement?.getAttribute("aria-label") ?? null
      );
      expect(focusedAria).toMatch(/theme/i);

      await page.keyboard.press("Enter");
      expect(await themePage.getStoredPreference()).toBe("light");
    }
  );
});
