import { describe, expect, it } from "vitest";
import { langFor, t } from "./i18n";

describe("langFor", () => {
  it("PT e PALOP devolvem 'pt'", () => {
    expect(langFor("PT")).toBe("pt");
    expect(langFor("BR")).toBe("pt");
    expect(langFor("MZ")).toBe("pt");
    expect(langFor("AO")).toBe("pt");
    expect(langFor("CV")).toBe("pt");
    expect(langFor("ST")).toBe("pt");
    expect(langFor("GW")).toBe("pt");
  });

  it("regiões EN devolvem 'en'", () => {
    expect(langFor("US")).toBe("en");
    expect(langFor("ZA")).toBe("en");
    expect(langFor("GB")).toBe("en");
  });

  it("sem região devolve 'pt' (padrão da app)", () => {
    expect(langFor(null)).toBe("pt");
    expect(langFor(undefined)).toBe("pt");
  });

  it("região desconhecida devolve 'pt'", () => {
    expect(langFor("XX")).toBe("pt");
  });
});

describe("t", () => {
  it("devolve PT para regiões pt", () => {
    expect(t("olá", "PT")).toBe("Olá");
    expect(t("olá", "MZ")).toBe("Olá");
  });

  it("devolve EN para regiões EN", () => {
    expect(t("olá", "US")).toBe("Hello");
    expect(t("olá", "ZA")).toBe("Hello");
    expect(t("olá", "GB")).toBe("Hello");
  });

  it("chave desconhecida devolve a própria chave", () => {
    expect(t("nao_existe", "PT")).toBe("nao_existe");
  });

  it("usa o idioma da região mesmo com região lowercase", () => {
    expect(t("home", "us")).toBe("Home");
    expect(t("home", "pt")).toBe("Início");
  });
});
