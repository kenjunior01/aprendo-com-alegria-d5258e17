import { afterEach, describe, expect, it, vi } from "vitest";

// Mock do supabase client (evita carregar o real, que precisa de env)
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
  },
}));

import type { Profile } from "./storage";
import { isPremiumActive, premiumDaysLeft } from "./premium";

const future = new Date(Date.now() + 10 * 86_400_000).toISOString();
const past = new Date(Date.now() - 10 * 86_400_000).toISOString();

describe("isPremiumActive", () => {
  it("sem perfil ou perfil vazio → false", () => {
    expect(isPremiumActive(undefined)).toBe(false);
    expect(isPremiumActive(null)).toBe(false);
    expect(isPremiumActive({} as unknown as Profile)).toBe(false);
  });

  it("isPremium permanente → true", () => {
    expect(isPremiumActive({ isPremium: true } as unknown as Profile)).toBe(true);
  });

  it("premiumUntil no futuro → true", () => {
    expect(isPremiumActive({ premiumUntil: future } as unknown as Profile)).toBe(true);
  });

  it("premiumUntil expirado → false", () => {
    expect(isPremiumActive({ premiumUntil: past } as unknown as Profile)).toBe(false);
  });
});

describe("premiumDaysLeft", () => {
  it("sem perfil → 0", () => {
    expect(premiumDaysLeft(undefined)).toBe(0);
    expect(premiumDaysLeft(null)).toBe(0);
  });

  it("sem premiumUntil → 0", () => {
    expect(premiumDaysLeft({} as unknown as Profile)).toBe(0);
  });

  it("prazo futuro → dias restantes (arredonda para cima)", () => {
    expect(premiumDaysLeft({ premiumUntil: future } as unknown as Profile)).toBeGreaterThan(0);
    expect(premiumDaysLeft({ premiumUntil: future } as unknown as Profile)).toBeLessThanOrEqual(10);
  });

  it("prazo expirado → 0", () => {
    expect(premiumDaysLeft({ premiumUntil: past } as unknown as Profile)).toBe(0);
  });
});
