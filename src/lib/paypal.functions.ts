import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Planos pagos via PayPal (pagamento único; o PayPal aceita conta PayPal e cartão/banco como convidado).
const PLANS: Record<string, { amount: string; days: number | null; name: string }> = {
  familia_mensal: { amount: "7.99", days: 31, name: "Kidoz Família Mensal" },
  // Anual regressou por decisão do fundador (out/2026) — one-time de 366 dias,
  // plug-and-play: não precisa de plano de subscrição no dashboard PayPal.
  familia_anual: { amount: "59.99", days: 366, name: "Kidoz Família Anual" },
  // LEGACY: vitalício descontinuado — já não é oferecido na UI. Mantido para
  // capturar ordens em curso; quem comprou antes mantém o acesso pela BD.
  vitalicio_lifetime: { amount: "99.99", days: null, name: "Kidoz Vitalício (legacy)" },
};

type PaypalEnv = "sandbox" | "live";

async function getToken(): Promise<{ token: string; base: string; env: PaypalEnv }> {
  const id = process.env["PAYPAL_CLIENT_ID"];
  const secret = process.env["PAYPAL_CLIENT_SECRET"];
  if (!id || !secret) throw new Error("PayPal não configurado");
  const auth = Buffer.from(`${id}:${secret}`).toString("base64");
  for (const base of ["https://api-m.paypal.com", "https://api-m.sandbox.paypal.com"]) {
    const r = await fetch(`${base}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (r.ok) {
      return {
        token: (await r.json()).access_token,
        base,
        env: base.includes("sandbox") ? "sandbox" : "live",
      };
    }
  }
  throw new Error("Credenciais PayPal inválidas");
}

/**
 * O PayPal redireciona o cliente para return_url/cancel_url — têm de ser SEMPRE
 * a nossa própria página de confirmação, nunca um URL externo (evita abuse de
 * open-redirect e phishing com o brand Kidoz). Aceita https em produção e
 * http://localhost em desenvolvimento.
 */
function validarUrlRetorno(raw: string, label: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error(`${label} inválido`);
  }
  const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
  if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) {
    throw new Error(`${label} tem de ser https`);
  }
  if (u.pathname !== "/checkout/return") {
    throw new Error(`${label} aponta para página não autorizada`);
  }
  return u;
}

export const createPaypalOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { planId: string; returnUrl: string; cancelUrl: string }) => {
    if (!PLANS[d.planId]) throw new Error("Plano inválido");
    const ret = validarUrlRetorno(d.returnUrl, "returnUrl");
    const cancel = validarUrlRetorno(d.cancelUrl, "cancelUrl");
    if (ret.origin !== cancel.origin) throw new Error("Origens de retorno diferentes");
    return d;
  })
  .handler(async ({ data, context }) => {
    const plan = PLANS[data.planId];
    const { token, base } = await getToken();
    const r = await fetch(`${base}/v2/checkout/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: data.planId,
            custom_id: `${context.userId}|${data.planId}`,
            description: plan.name,
            amount: { currency_code: "EUR", value: plan.amount },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: "Kidoz",
              locale: "pt-PT",
              shipping_preference: "NO_SHIPPING",
              user_action: "PAY_NOW",
              return_url: data.returnUrl,
              cancel_url: data.cancelUrl,
            },
          },
        },
      }),
    });
    const j = await r.json();
    if (!r.ok) {
      console.error("PayPal create", j);
      throw new Error("Não foi possível iniciar o PayPal");
    }
    const link = (j.links ?? []).find(
      (l: { rel: string; href: string }) => l.rel === "payer-action" || l.rel === "approve",
    );
    return { url: link?.href as string };
  });

const MENSAGENS_ERRO_PAYPAL: Record<string, string> = {
  INSTRUMENT_DECLINED:
    "O PayPal recusou este método de pagamento — podes tentar outra vez ou escolher outro cartão.",
  PAYER_ACTION_REQUIRED: "O PayPal precisa de mais um passo da tua parte — tenta novamente.",
  CARD_DECLINED: "O cartão foi recusado pelo PayPal — tenta outro cartão.",
};

export const capturePaypalOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string }) => {
    if (!/^[A-Z0-9]+$/.test(d.orderId)) throw new Error("Pedido inválido");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { token, base, env } = await getToken();
    // Antes de capturar, confirma que a encomenda foi criada por ESTA conta —
    // ninguém consegue capturar o pagamento de outra pessoa.
    const pre = await fetch(`${base}/v2/checkout/orders/${data.orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const preJson = await pre.json().catch(() => null);
    const preOwner = String(preJson?.purchase_units?.[0]?.custom_id ?? "").split("|")[0];
    if (!pre.ok || preOwner !== context.userId) {
      throw new Error("Pagamento não corresponde a esta conta");
    }
    const r = await fetch(`${base}/v2/checkout/orders/${data.orderId}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    let j = await r.json();
    if (!r.ok) {
      const issue = j?.details?.[0]?.issue as string | undefined;
      if (issue === "ORDER_ALREADY_CAPTURED") {
        const g = await fetch(`${base}/v2/checkout/orders/${data.orderId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        j = await g.json();
      } else if (issue === "INSTRUMENT_DECLINED") {
        throw new Error(MENSAGENS_ERRO_PAYPAL.INSTRUMENT_DECLINED);
      } else {
        console.error("PayPal capture", j);
        throw new Error(MENSAGENS_ERRO_PAYPAL[issue ?? ""] ?? "Pagamento PayPal não concluído");
      }
    }
    if (j.status !== "COMPLETED") throw new Error("Pagamento ainda não concluído");
    const unit = j.purchase_units?.[0];
    const [uid, planId] = String(
      unit?.custom_id ?? unit?.payments?.captures?.[0]?.custom_id ?? "",
    ).split("|");
    const plan = PLANS[planId];
    const captured = unit?.payments?.captures?.[0]?.amount;
    if (
      uid !== context.userId ||
      !plan ||
      captured?.value !== plan.amount ||
      captured?.currency_code !== "EUR"
    ) {
      throw new Error("Pagamento não corresponde ao plano");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date();
    const periodEnd = plan.days
      ? new Date(now.getTime() + plan.days * 86400000).toISOString()
      : null;
    await supabaseAdmin.from("subscriptions").upsert(
      {
        user_id: uid,
        stripe_subscription_id: `paypal_${data.orderId}`,
        stripe_customer_id: `paypal_${j.payer?.payer_id ?? "guest"}`,
        product_id: planId,
        price_id: planId,
        status: "active",
        current_period_start: now.toISOString(),
        current_period_end: periodEnd,
        environment: env,
        updated_at: now.toISOString(),
      },
      { onConflict: "stripe_subscription_id" },
    );
    await supabaseAdmin.from("profiles").update({ is_premium: true }).eq("id", uid);
    return {
      ok: true,
      planId,
      planName: plan.name,
      amount: captured?.value as string,
      periodEnd,
    };
  });
