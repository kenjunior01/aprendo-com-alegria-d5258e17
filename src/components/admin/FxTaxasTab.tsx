// Aba do Admin: taxas de câmbio vivas — atualização SEM redeploy.
// Guarda overrides em public.content_settings (key 'fxTaxas'); o fxVivas.ts
// entrega-os ao fx.ts em cada visita e calculadoras/kits/FxNote/home passam
// a mostrar o equivalente local com a taxa atualizada. Os PDFs de proposta
// recebem a taxa do navegador no momento da geração; os restantes documentos
// server-side continuam com a taxa de referência do fx.ts (marcados como tal).
// Requer RLS: SELECT público (como hoje para subjects/games) e escrita só
// para admin — o mesmo padrão já usado por esta tabela no ContentSettingsTab.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FX_PAG, PAIS_NOME, type PaisFxId } from "@/lib/fx";
import { toast } from "sonner";
import { Save, Loader2, RotateCcw } from "lucide-react";

const PAISES = Object.keys(FX_PAG) as PaisFxId[];

const FLAGS: Record<PaisFxId, string> = {
  pt: "🇵🇹",
  mz: "🇲🇿",
  ao: "🇦🇴",
  cv: "🇨🇻",
  st: "🇸🇹",
  gw: "🇬🇼",
  za: "🇿🇦",
  br: "🇧🇷",
};

const MOEDA_LABEL: Record<PaisFxId, string> = {
  pt: "EUR",
  mz: "MT",
  ao: "Kz",
  cv: "Esc",
  st: "Db",
  gw: "CFA",
  za: "R",
  br: "R$",
};

// Alias (não interface) p/ permitir atribuição implícita a índices Json do Supabase.
type FxVivasPayload = {
  taxas?: Partial<Record<string, number>>;
  fonte?: string;
  em?: string;
};

export function FxTaxasTab() {
  const [draft, setDraft] = useState<Partial<Record<PaisFxId, string>>>({});
  const [fonte, setFonte] = useState("");
  const [em, setEm] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      const { data, error } = await supabase
        .from("content_settings")
        .select("value")
        .eq("key", "fxTaxas")
        .maybeSingle();
      if (!ativo) return;
      if (!error && data?.value && typeof data.value === "object") {
        const v = data.value as FxVivasPayload;
        const d: Partial<Record<PaisFxId, string>> = {};
        for (const [k, t] of Object.entries(v.taxas ?? {})) {
          if (typeof t === "number" && Number.isFinite(t))
            d[k.toLowerCase() as PaisFxId] = String(t);
        }
        setDraft(d);
        setFonte(v.fonte ?? "");
        setEm(v.em ?? "");
      }
      setLoading(false);
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const setTaxa = (id: PaisFxId, valor: string) => setDraft({ ...draft, [id]: valor });

  const handleSave = async () => {
    const taxas: Partial<Record<PaisFxId, number>> = {};
    for (const id of PAISES) {
      const raw = draft[id]?.trim().replace(",", ".");
      if (!raw) continue; // vazio = usar taxa de referência do fx.ts
      const n = Number(raw);
      if (!Number.isFinite(n) || n <= 0) {
        toast.error(`Taxa inválida para ${PAIS_NOME[id]}: "${raw}"`);
        return;
      }
      taxas[id] = n;
    }
    setSaving(true);
    const hoje = new Date().toISOString().slice(0, 10);
    const payload: FxVivasPayload = { taxas, fonte: fonte.trim(), em: em.trim() || hoje };
    const { error } = await supabase
      .from("content_settings")
      .upsert({ key: "fxTaxas", value: payload });
    setSaving(false);
    if (error) toast.error("Erro a guardar: " + error.message);
    else toast.success("Taxas guardadas ✅ — ativas na próxima visita (sem redeploy)");
  };

  const handleRestaurar = () => {
    setDraft({});
    setFonte("");
    setEm("");
    toast.info(
      "Rascunho limpo — ao guardar, todas as moedas voltam à taxa de referência do fx.ts.",
    );
  };

  const overrides = PAISES.filter((id) => draft[id]?.trim()).length;

  if (loading)
    return (
      <div className="p-6 text-center">
        <Loader2 className="mx-auto animate-spin" />
      </div>
    );

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold">Taxas de câmbio vivas</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Atualiza o câmbio de referência (MZN, AOA, CVE, STN, XOF, ZAR, BRL) sem preciso de
              novo deploy — calculadoras, kits, nota Fx e home usam a taxa guardada na próxima
              visita. A cobrança continua sempre em euros (€).
            </p>
          </div>
          {overrides > 0 ? (
            <Badge className="bg-primary/15 text-primary">{overrides} taxa(s) viva(s)</Badge>
          ) : (
            <Badge variant="outline">a usar referência do fx.ts</Badge>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PAISES.map((id) => (
            <div key={id} className="rounded-2xl border border-border bg-muted/30 p-3">
              <Label htmlFor={`fx-${id}`} className="text-xs font-bold">
                <span aria-hidden="true" className="mr-1">
                  {FLAGS[id]}
                </span>
                {PAIS_NOME[id]}{" "}
                <span className="font-normal text-muted-foreground">({MOEDA_LABEL[id]})</span>
              </Label>
              <Input
                id={`fx-${id}`}
                inputMode="decimal"
                placeholder={`referência: ${FX_PAG[id].taxa}`}
                value={draft[id] ?? ""}
                onChange={(e) => setTaxa(id, e.target.value)}
                className="mt-1.5"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Quanto {MOEDA_LABEL[id]} por 1 € · vazio = referência ({FX_PAG[id].taxa})
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="fx-fonte" className="text-xs font-bold">
              Fonte da taxa (opcional)
            </Label>
            <Input
              id="fx-fonte"
              placeholder="ex.: Banco de Moçambique, nov/2026"
              value={fonte}
              onChange={(e) => setFonte(e.target.value)}
              maxLength={80}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="fx-em" className="text-xs font-bold">
              Data da taxa (opcional — YYYY-MM-DD)
            </Label>
            <Input
              id="fx-em"
              placeholder={new Date().toISOString().slice(0, 10)}
              value={em}
              onChange={(e) => setEm(e.target.value)}
              maxLength={10}
              className="mt-1.5"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Guardar taxas
          </Button>
          <Button variant="outline" onClick={handleRestaurar} disabled={saving}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Voltar à referência
          </Button>
        </div>
      </Card>

      <Card className="p-4 text-sm text-muted-foreground">
        <p>
          <strong className="text-foreground">Como funciona:</strong> os valores guardados ficam na
          tabela <code>content_settings</code> (key <code>fxTaxas</code>). Os visitantes leem-nos em
          cada visita — não é preciso publicar nova versão. Deixar um campo vazio mantém a taxa de
          referência do <code>fx.ts</code> para esse país. Para rever trimestralmente, compara com
          Wise/XE/BCE e atualiza aqui.
        </p>
      </Card>
    </div>
  );
}
