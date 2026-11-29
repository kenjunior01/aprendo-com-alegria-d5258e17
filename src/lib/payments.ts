// Central de métodos de pagamento — o único sítio onde os dados reais de
// faturação precisam de ser trocados quando a cobrança arrancar em produção.
//
// ⚠️ ANTES DE ATIVAR COBRANÇAS REAIS:
//   1. Substituir `paypalMeUser` pelo username real do paypal.me da conta
//      PayPal Business do Kidoz (paypal.me/<username>).
//   2. Substituir `emailFaturacao` se o endereço oficial for outro.
//   3. IBAN/MB WAY NÃO são mostrados no site — pedidos por email/WhatsApp,
//      o que evita dados bancários desatualizados ou falsos em público.
//
// Estratégia sem backend: o checkout Stripe (cartão) ativa a subscrição
// automaticamente; PayPal e transferência são confirmados manualmente no
// mesmo dia útil — por isso a UI diz sempre a verdade sobre os prazos.

// Estrutura de preços institucionais por volume (tiers) — fonte única.
import { totalMensalEur } from "./schoolPricing";
import { detectRegion, type RegionCode } from "./region";
import { loadProfile } from "./storage";
import { FX_PAG, entradaAtual, type PaisFxId } from "./fx";

// Câmbio de referência vive em fx.ts (fonte única, módulo puro) —
// partilhado com as server functions (PDFs/propostas) e os kits.
export { FX_PAG };

/** Países suportados na secção de pagamento (mesmo conjunto da calculadora).
 *  Inclui todos os PALOP da home + África do Sul (rand). */
export type PaisPagId = PaisFxId;

export const PAYMENTS = {
  /** Username do paypal.me da conta PayPal Business (⚠️ trocar pelo real). */
  paypalMeUser: "kidozonline",
  /** Email de faturação/apoio a instituições. */
  emailFaturacao: "escolas@kidoz.online",
  /** Beneficiário que aparece na proposta e nos comprovativos. */
  beneficiario: "Kidoz Online",
} as const;

/** Preço por aluno/mês em EUR — preço base de entrada (tier 20-49 alunos).
 *  Para descontos por volume usar sempre `precoPorAluno(alunos)` de schoolPricing. */
export const PRECO_POR_ALUNO_EUR = 2.49;

// Decisão out/2026: faturação SÓ mensal, sem fidelização — nem família nem
// instituições. O total anual é sempre mensal × meses usados.

/**
 * Link paypal.me com o valor pré-preenchido em EUR.
 * Robusto: clampa o valor a [1, 100 000]€, arredonda a 2 casas e valida o
 * username ( PayPal.me só aceita letras, números, hífen e underscore ).
 */
export function paypalMeLink(valorEur: number): string {
  const seguro = Math.min(100000, Math.max(1, Math.round(valorEur * 100) / 100));
  const user = PAYMENTS.paypalMeUser.replace(/[^A-Za-z0-9_-]/g, "") || "kidozonline";
  return `https://paypal.me/${user}/${seguro.toFixed(2)}EUR`;
}

/**
 * Referência de pagamento estável por instituição (para transferência
 * bancária): KIDZ-XXXXX. A mesma escola gera sempre a mesma referência,
 * para o comprovativo ser fácil de conciliar.
 */
export function referenciaPagamento(escola: string): string {
  const base = escola
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  // djb2 simples e estável — suficiente para uma referência legível
  let h = 5381;
  for (let i = 0; i < base.length; i++) {
    h = ((h << 5) + h + base.charCodeAt(i)) >>> 0;
  }
  const suf = h.toString(36).toUpperCase().padStart(5, "0").slice(-5);
  return `KIDZ-${suf}`;
}

/** Normaliza o país vindo do localStorage/props — nunca rebenta com lixo. */
export function paisSeguro(pais: string | undefined): PaisPagId {
  return pais && (pais === "pt" || pais in FX_PAG) ? (pais as PaisPagId) : "pt";
}

// ============ Câmbio automático por região ============
// A moeda mostrada acompanha o país da criança/família SEM toque manual:
// 1) kidoz-pais (escolha consciente, partilhada com a home) →
// 2) região do perfil (gravada no cadastro) →
// 3) deteção do browser (idioma/fuso horário) → 4) EUR (base).

const REGION_TO_PAIS: Partial<Record<RegionCode, PaisPagId>> = {
  PT: "pt",
  MZ: "mz",
  AO: "ao",
  CV: "cv",
  ST: "st",
  GW: "gw",
  ZA: "za",
  BR: "br",
};

/** País de pagamento da região (EUR para regiões sem câmbio próprio, ex: US/GB). */
export function paisDaRegiao(region?: RegionCode | null): PaisPagId {
  if (region && REGION_TO_PAIS[region]) return REGION_TO_PAIS[region];
  return "pt";
}

/** País inicial das calculadoras: escolha guardada → perfil → deteção automática. */
export function paisInicialPag(): PaisPagId {
  try {
    const saved = localStorage.getItem("kidoz-pais")?.toLowerCase();
    if (saved && (saved === "pt" || saved in FX_PAG)) return saved as PaisPagId;
  } catch {
    /* noop */
  }
  return paisDaRegiao(loadProfile()?.region ?? detectRegion().code);
}

/** Equivalência local de um valor EUR — "≈ 551 MT"; null fora da zona €/sem câmbio. */
export function fxEquiv(valorEur: number, pais?: PaisPagId): string | null {
  const p = pais ?? paisInicialPag();
  const fx = entradaAtual(p);
  if (!fx || p === "pt") return null;
  return `≈ ${fx.fmt(valorEur * fx.taxa)}`;
}

// ============ Fora da área (US/GB): equivalência só-de-display ============
// Quem não tem país de cobrança próprio (browser en-US/en-GB — diáspora)
// não devia ficar sem nota de câmbio: mostra o equivalente em USD/GBP.
// A cobrança continua sempre em EUR — nunca entra em listas de país nem
// enums de server functions (a mesma validação de sempre protege o fluxo).

/** Moeda de display fora da área ("us" | "gb") ou null (país próprio/PT). */
export function moedaForaArea(): "us" | "gb" | null {
  if (paisInicialPag() !== "pt") return null; // já abre na moeda do país
  const code = loadProfile()?.region ?? detectRegion().code;
  return code === "US" ? "us" : code === "GB" ? "gb" : null;
}

/** Equivalência local fora da área: "≈ $5,80" (null em PT/sem região EN). */
export function fxEquivFora(valorEur: number): string | null {
  const m = moedaForaArea();
  if (!m) return null;
  const fx = entradaAtual(m);
  return fx ? `≈ ${fx.fmt(valorEur * fx.taxa)}` : null;
}
