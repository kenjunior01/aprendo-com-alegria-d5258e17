import { afterEach, describe, expect, it } from "vitest";
import { definirTaxasVivas, entradaAtual, limparTaxasVivas, taxaAtual } from "./fx";

afterEach(() => {
  limparTaxasVivas();
});

describe("taxaAtual", () => {
  it("usa as taxas de referência do fx.ts quando não há override vivo", () => {
    expect(taxaAtual("pt")).toBe(1);
    expect(taxaAtual("mz")).toBe(69);
    expect(taxaAtual("ao")).toBe(1000);
    expect(taxaAtual("cv")).toBe(110);
    expect(taxaAtual("st")).toBe(25);
    expect(taxaAtual("gw")).toBe(656);
    expect(taxaAtual("za")).toBe(18.7);
    expect(taxaAtual("br")).toBe(6);
  });

  it("devolve as taxas fora da área de cobrança (só display)", () => {
    expect(taxaAtual("us")).toBe(1.16);
    expect(taxaAtual("gb")).toBe(0.86);
  });

  it("faz fallback para 1 num país desconhecido", () => {
    expect(taxaAtual("xx")).toBe(1);
  });

  it("respeita o override vivo do Admin e volta à referência após limpar", () => {
    expect(taxaAtual("mz")).toBe(69);
    // simula o Admin atualizando o câmbio ao vivo
    definirTaxasVivas({ mz: { taxa: 70 } });
    expect(taxaAtual("mz")).toBe(70);
    limparTaxasVivas();
    expect(taxaAtual("mz")).toBe(69);
  });
});

describe("entradaAtual", () => {
  it("devolve a entrada com taxa viva sobreposta", () => {
    const base = entradaAtual("za");
    expect(base?.nome).toBe("rands");
    expect(base?.taxa).toBe(18.7);

    definirTaxasVivas({ za: { taxa: 19 } });
    const viva = entradaAtual("za");
    expect(viva?.nome).toBe("rands");
    expect(viva?.taxa).toBe(19);

    limparTaxasVivas();
    expect(entradaAtual("za")?.taxa).toBe(18.7);
  });

  it("devolve undefined para país sem entrada", () => {
    expect(entradaAtual("xx")).toBeUndefined();
  });
});
