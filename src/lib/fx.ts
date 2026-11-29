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
