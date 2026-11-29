// FxNote — nota de câmbio local para famílias fora da zona Euro.
// Mostra "≈ 346 MT/mês na sua moeda local (câmbio de referência · cobrança em €)"
// automaticamente conforme o país (kidoz-pais → perfil → deteção do browser).
// Fora da área de cobrança (US/GB — diáspora) mostra o equivalente em $/£.
// Em Portugal (zona €) não renderiza nada — a interface continua limpa.
// O valor resolve APÓS a hidratação (useEffect) para não divergir do SSR,
// e recalcula quando as taxas vivas do Admin chegam (fxVivas).
import { useEffect, useState } from "react";
import { fxEquiv, fxEquivFora } from "@/lib/payments";
import { useFxVivas } from "@/lib/fxVivas";
import { ANUAL_EQUIV_MENSAL } from "@/lib/familyPricing";

export function FxNote({ className = "" }: { className?: string }) {
  const vivas = useFxVivas();
  const [equiv, setEquiv] = useState<string | null>(null);
  useEffect(() => {
    setEquiv(fxEquiv(ANUAL_EQUIV_MENSAL) ?? fxEquivFora(ANUAL_EQUIV_MENSAL));
  }, [vivas]);
  if (!equiv) return null;
  return (
    <p className={className || "text-xs text-muted-foreground"}>
      {equiv}/mês na sua moeda local (câmbio de referência · cobrança em €).
    </p>
  );
}
