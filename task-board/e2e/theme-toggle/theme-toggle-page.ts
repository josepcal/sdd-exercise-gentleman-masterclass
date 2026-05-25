import { Locator, Page } from "@playwright/test";
import { BasePage } from "../base-page";

export class ThemeTogglePage extends BasePage {
  readonly toggle: Locator;

  constructor(page: Page) {
    super(page);
    this.toggle = page.getByRole("button", { name: /theme/i });
  }

  async goto(): Promise<void> {
    await super.goto("/");
  }

  async clickToggle(): Promise<void> {
    await this.toggle.click();
  }

  async getDataTheme(): Promise<string | null> {
    return this.page.evaluate(() => document.documentElement.dataset.theme ?? null);
  }

  async getStoredPreference(): Promise<string | null> {
    return this.page.evaluate(() => localStorage.getItem("task-board-theme"));
  }

  async getToggleLabel(): Promise<string | null> {
    return this.toggle.getAttribute("aria-label");
  }

  async clearStoredPreference(): Promise<void> {
    await this.page.evaluate(() => localStorage.removeItem("task-board-theme"));
  }
}
