// fxVivas — carrega as taxas de câmbio vivas definidas no Admin
// (content_settings, key 'fxTaxas') e aplica-as ao fx.ts em memória.
// Atualização SEM redeploy: o Admin guarda novas taxas e todas as
// superfícies de cliente (calculadora /escolas, kits, FxNote, home)
// passam a mostrá-las na visita seguinte. Se a leitura falhar (offline,
// tabela ausente), fica o câmbio de referência do fx.ts — sem crashes.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { definirTaxasVivas, limparTaxasVivas, type TaxaViva } from "./fx";

export interface FxVivasMeta {
  fonte?: string;
  em?: string;
}

interface FxVivasPayload {
  taxas?: Partial<Record<string, TaxaViva>>;
  fonte?: string;
  em?: string;
}

let carregado = false;
let promessa: Promise<FxVivasMeta> | null = null;
let metaAtual: FxVivasMeta = {};

function metaCopia(): FxVivasMeta {
  return { ...metaAtual };
}

/**
 * Lê as taxas vivas uma única vez por visita (singleton) e aplica-as.
 * Erros são silenciosos — o câmbio de referência do fx.ts continua a valer.
 */
export function carregarFxVivas(): Promise<FxVivasMeta> {
  if (carregado) return Promise.resolve(metaCopia());
  if (promessa) return promessa;
  promessa = (async () => {
    try {
      const { data, error } = await supabase
        .from("content_settings")
        .select("value")
        .eq("key", "fxTaxas")
        .maybeSingle();
      if (!error && data?.value && typeof data.value === "object") {
        const v = data.value as FxVivasPayload;
        limparTaxasVivas();
        definirTaxasVivas(v.taxas);
        metaAtual = { fonte: v.fonte, em: v.em };
      }
      // sem override (ou erro de rede/RLS): mantém a referência estática
    } catch {
      /* offline → câmbio de referência */
    }
    carregado = true;
    return metaCopia();
  })();
  return promessa;
}

/**
 * Hook de conveniência: chama carregarFxVivas() no mount e provoca um
 * re-render quando as taxas vivas chegam (os cálculos que usam
 * taxaAtual()/entradaAtual() reavaliam automaticamente).
 * SSR-safe: no servidor devolve {} sem efeitos.
 */
export function useFxVivas(): FxVivasMeta {
  const [meta, setMeta] = useState<FxVivasMeta>(() => metaCopia());
  useEffect(() => {
    let ativo = true;
    void carregarFxVivas().then((m) => {
      if (ativo) setMeta(m);
    });
    return () => {
      ativo = false;
    };
  }, []);
  return meta;
}
