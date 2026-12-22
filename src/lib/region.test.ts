import { describe, expect, it } from "vitest";
import { gradeLabel, gradeNoun, gradeQuestion } from "./region";

describe("gradeNoun", () => {
  it("PT e BR usam 'ano'", () => {
    expect(gradeNoun("PT")).toBe("ano");
    expect(gradeNoun("BR")).toBe("ano");
  });

  it("PALOP usam 'classe'", () => {
    expect(gradeNoun("MZ")).toBe("classe");
    expect(gradeNoun("AO")).toBe("classe");
    expect(gradeNoun("CV")).toBe("classe");
    expect(gradeNoun("ST")).toBe("classe");
    expect(gradeNoun("GW")).toBe("classe");
  });

  it("EN usam 'grade'/'year'", () => {
    expect(gradeNoun("US")).toBe("grade");
    expect(gradeNoun("ZA")).toBe("grade");
    expect(gradeNoun("GB")).toBe("year");
  });

  it("sem região retorna 'ano'", () => {
    expect(gradeNoun(undefined)).toBe("ano");
    expect(gradeNoun(null)).toBe("ano");
  });
});

describe("gradeLabel", () => {
  it("formato por região", () => {
    expect(gradeLabel(3, "PT")).toBe("3.º ano");
    expect(gradeLabel(3, "BR")).toBe("3.º ano");
    expect(gradeLabel(3, "MZ")).toBe("3.ª classe");
    expect(gradeLabel(3, "AO")).toBe("3.ª classe");
    expect(gradeLabel(3, "US")).toBe("Grade 3");
    expect(gradeLabel(3, "ZA")).toBe("Grade 3");
    expect(gradeLabel(3, "GB")).toBe("Year 3");
  });
});

describe("gradeQuestion", () => {
  it("pergunta de cadastro por região", () => {
    expect(gradeQuestion("MZ")).toBe("Em que classe andas?");
    expect(gradeQuestion("PT")).toBe("Em que ano andas?");
    expect(gradeQuestion("US")).toBe("Em que ano andas?");
  });
});
