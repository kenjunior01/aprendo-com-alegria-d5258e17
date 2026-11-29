// fx.ts — FONTE ÚNICA do câmbio de referência e dos nomes de país.
// Módulo PURO (zero imports) — seguro para usar em server functions
// (PDFs, propostas, planificadores) e em componentes UI sem carregar
// o cliente Supabase. O payments.ts re-exporta FX_PAG para compatibilidade.
//
// Taxas de referência (nov/2026): MZN 69,3 · AOA 1000 · CVE 110,26 (fixo) ·
// STN 24,8 · XOF 655,96 (fixo) · ZAR 18,7 · BRL 6,02.
// Revisão trimestral — a cobrança é sempre feita em EUR (base).

export type PaisFxId = "pt" | "mz" | "ao" | "cv" | "st" | "gw" | "za" | "br";

export interface FxEntry {
  nome: string;
  taxa: number;
  fmt: (v: number) => string;
}

export const FX_PAG: Record<string, FxEntry> = {
  pt: { nome: "euros", taxa: 1, fmt: (v) => `${v.toFixed(2).replace(".", ",")} €` },
  mz: { nome: "meticais", taxa: 69, fmt: (v) => `${Math.round(v).toLocaleString("pt-PT")} MT` },
  ao: { nome: "kwanzas", taxa: 1000, fmt: (v) => `${Math.round(v).toLocaleString("pt-PT")} Kz` },
  cv: { nome: "escudos", taxa: 110, fmt: (v) => `${Math.round(v).toLocaleString("pt-PT")} Esc` },
  st: { nome: "dobras", taxa: 25, fmt: (v) => `${Math.round(v).toLocaleString("pt-PT")} Db` },
  gw: {
    nome: "francos CFA",
    taxa: 656,
    fmt: (v) => `${Math.round(v).toLocaleString("pt-PT")} CFA`,
  },
  za: { nome: "rands", taxa: 18.7, fmt: (v) => `R ${Math.round(v).toLocaleString("pt-PT")}` },
  br: { nome: "reais", taxa: 6, fmt: (v) => `R$ ${v.toFixed(2).replace(".", ",")}` },
};

export const PAIS_NOME: Record<string, string> = {
  pt: "Portugal",
  mz: "Moçambique",
  ao: "Angola",
  cv: "Cabo Verde",
  st: "São Tomé e Príncipe",
  gw: "Guiné-Bissau",
  za: "África do Sul",
  br: "Brasil",
};

// ===== Fora da área de cobrança (só display: US/GB — diáspora) =====
// Visitantes sem país de cobrança próprio (browser en-US/en-GB) viam só o
// preço em €, sem equivalente local. A cobrança continua SEMPRE em EUR —
// estas entradas NUNCA entram em listas de país, enums de server functions
// nem métodos de pagamento (FX_PAG/PAIS_NOME continuam com os 8 países).
// Taxas de referência (nov/2026): USD 1,16 · GBP 0,86 — revisão trimestral;
// o Admin pode sobrepor via fxTaxas (keys us/gb), como nas 8 moedas.
export const FX_FORA: Record<string, FxEntry> = {
  us: { nome: "dólares", taxa: 1.16, fmt: (v) => `$${v.toFixed(2).replace(".", ",")}` },
  gb: { nome: "libras", taxa: 0.86, fmt: (v) => `£${v.toFixed(2).replace(".", ",")}` },
};

// ===== Taxas vivas (atualização sem redeploy) =====
// O Admin pode sobrepor taxas atualizadas (guardadas em content_settings,
// key 'fxTaxas', pelo fxVivas.ts no cliente). Enquanto não houver override,
// tudo continua a usar as taxas de referência da tabela FX_PAG acima.
// Módulo continua PURO (zero imports) — seguro em server functions.

export interface TaxaViva {
  taxa: number;
}

const VIVAS: Record<string, TaxaViva> = {};

/** Carrega overrides vindos do Admin (ignora países/taxas inválidas). */
export function definirTaxasVivas(t: Partial<Record<string, TaxaViva>> | null | undefined): void {
  for (const [k, v] of Object.entries(t ?? {})) {
    const id = k.toLowerCase();
    if ((id in FX_PAG || id in FX_FORA) && v && Number.isFinite(v.taxa) && v.taxa > 0)
      VIVAS[id] = { taxa: v.taxa };
  }
}

/** Limpa overrides — volta a usar as taxas de referência do fx.ts. */
export function limparTaxasVivas(): void {
  for (const k of Object.keys(VIVAS)) delete VIVAS[k as PaisFxId];
}

/** Taxa efetiva de um país: override vivo, senão a de referência. */
export function taxaAtual(id: string): number {
  const k = id.toLowerCase();
  const viva = VIVAS[k];
  return viva ? viva.taxa : (FX_PAG[k]?.taxa ?? FX_FORA[k]?.taxa ?? 1);
}

/** Entrada efetiva de um país (fmt do fx.ts + taxa viva, se houver). */
export function entradaAtual(id: string): FxEntry | undefined {
  const p = id.toLowerCase();
  const base = FX_PAG[p] ?? FX_FORA[p];
  if (!base) return undefined;
  const viva = VIVAS[p];
  return viva ? { ...base, taxa: viva.taxa } : base;
}
