import { describe, expect, it } from "vitest";
import { csvCell } from "./csv";

describe("csvCell", () => {
  it("neutraliza nomes que começam por fórmula", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell("+1")).toBe(`"'+1"`);
    expect(csvCell("-1")).toBe(`"'-1"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
  });
  it("mantém nomes normais e números", () => {
    expect(csvCell("Ana Maria")).toBe(`"Ana Maria"`);
    expect(csvCell(-5)).toBe(`"-5"`);
    expect(csvCell(42)).toBe(`"42"`);
  });
});
