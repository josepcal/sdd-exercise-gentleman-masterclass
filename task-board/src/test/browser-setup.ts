import { vi } from "vitest";

const refresh = vi.fn();
const push = vi.fn();
const replace = vi.fn();
const back = vi.fn();
const forward = vi.fn();
const prefetch = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh,
    push,
    replace,
    back,
    forward,
    prefetch,
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
