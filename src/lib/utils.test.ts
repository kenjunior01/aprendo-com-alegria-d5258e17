import { describe, expect, it } from "vitest";
import { cn, shuffled } from "./utils";

describe("cn", () => {
  it("remove valores falsy e resolve conflitos de tailwind (último vence)", () => {
    expect(cn("p-4", "p-2")).toBe("p-2");
  });

  it("deduplica classes e ignora valores falsy", () => {
    expect(cn("a b", null, false, 0, "b c")).toBe("a b b c");
  });

  it("resolve conflito de tailwind (último vence)", () => {
    expect(cn("p-4", "p-2")).toBe("p-2");
  });
});

describe("shuffled", () => {
  it("devolve uma cópia (não muta o original)", () => {
    const original = [1, 2, 3, 4, 5];
    const copy = shuffled(original);
    expect(copy).not.toBe(original);
    expect(original).toEqual([1, 2, 3, 4, 5]);
  });

  it("preserva todos os elementos (mesmo conjunto)", () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const out = shuffled(arr);
    expect(out.sort((a, b) => a - b)).toEqual(arr);
  });

  it("embaralha arrays grandes (baralhamento não-degenerado)", () => {
    const arr = Array.from({ length: 100 }, (_, i) => i);
    const out = shuffled(arr);
    // Não deve ficar exatamente na ordem original (probabilidade ~1/100!)
    expect(out).not.toEqual(arr);
    expect(new Set(out).size).toBe(100);
  });
});
