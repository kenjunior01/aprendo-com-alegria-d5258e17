// Server function: dados resumidos para o painel de pais
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { z } from "zod";

export interface ParentDashboardData {
  child: {
    id: string;
    name: string;
    mascot: string;
    grade: number;
    xp: number;
    coins: number;
    streak: number;
  };
  totals: { sessions: number; correct: number; total: number; minutes: number };
  bySubject: { subject_id: string; correct: number; total: number; minutes: number }[];
  byDay: { date: string; minutes: number; correct: number; total: number }[];
  byWeekday: { weekday: number; minutes: number }[];
  insights: { type: "good" | "warn" | "info"; text: string }[];
  recommendation: { title: string; message: string; focusSubject: string };
  predictions: { area: string; risk: "alto" | "medio" | "baixo"; reason: string }[];
  offPlatform: {
    type: "livro" | "brincadeira" | "atividade";
    title: string;
    description: string;
  }[];
  achievements: { code: string; unlocked_at: string }[];
}

const SUBJECT_NAMES: Record<string, string> = {
  portugues: "Português",
  matematica: "Matemática",
  "estudo-do-meio": "Estudo do Meio",
  duelo: "Duelo da Família",
};

export const getChildDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { childId: string }) => d)
  .handler(async ({ data, context }): Promise<ParentDashboardData | null> => {
    const { supabase, userId } = context;

    const { data: link } = await supabase
      .from("parent_links")
      .select("id")
      .eq("parent_id", userId)
      .eq("child_id", data.childId)
      .eq("status", "accepted")
      .maybeSingle();
    if (!link) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, name, mascot, grade, xp, coins, streak")
      .eq("id", data.childId)
      .maybeSingle();
    if (!profile) return null;

    const since = new Date();
    since.setDate(since.getDate() - 14);
    const { data: sessions } = await supabase
      .from("practice_sessions")
      .select("subject_id, correct, total, duration_seconds, created_at")
      .eq("user_id", data.childId)
      .gte("created_at", since.toISOString())
      .order("created_at", { ascending: true });

    const { data: ach } = await supabase
      .from("user_achievements")
      .select("achievement_code, unlocked_at")
      .eq("user_id", data.childId)
      .order("unlocked_at", { ascending: false })
      .limit(10);

    const list = sessions ?? [];
    const totals = list.reduce(
      (acc, s) => ({
        sessions: acc.sessions + 1,
        correct: acc.correct + (s.correct ?? 0),
        total: acc.total + (s.total ?? 0),
        minutes: acc.minutes + Math.round((s.duration_seconds ?? 0) / 60),
      }),
      { sessions: 0, correct: 0, total: 0, minutes: 0 },
    );

    const bySubjectMap: Record<string, { correct: number; total: number; minutes: number }> = {};
    for (const s of list) {
      const k = s.subject_id;
      bySubjectMap[k] = bySubjectMap[k] ?? { correct: 0, total: 0, minutes: 0 };
      bySubjectMap[k].correct += s.correct ?? 0;
      bySubjectMap[k].total += s.total ?? 0;
      bySubjectMap[k].minutes += Math.round((s.duration_seconds ?? 0) / 60);
    }
    const bySubject = Object.entries(bySubjectMap).map(([subject_id, v]) => ({ subject_id, ...v }));

    // Fill last 14 days even if zero
    const byDayMap: Record<string, { minutes: number; correct: number; total: number }> = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      byDayMap[d.toISOString().slice(0, 10)] = { minutes: 0, correct: 0, total: 0 };
    }
    for (const s of list) {
      const d = (s.created_at as string).slice(0, 10);
      if (!byDayMap[d]) byDayMap[d] = { minutes: 0, correct: 0, total: 0 };
      byDayMap[d].minutes += Math.round((s.duration_seconds ?? 0) / 60);
      byDayMap[d].correct += s.correct ?? 0;
      byDayMap[d].total += s.total ?? 0;
    }
    const byDay = Object.entries(byDayMap).map(([date, v]) => ({ date, ...v }));

    // By weekday (0=Dom..6=Sab)
    const byWeekdayMap: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const s of list) {
      const w = new Date(s.created_at as string).getDay();
      byWeekdayMap[w] += Math.round((s.duration_seconds ?? 0) / 60);
    }
    const byWeekday = Object.entries(byWeekdayMap).map(([w, m]) => ({
      weekday: Number(w),
      minutes: m,
    }));

    // Insights
    const accuracy = totals.total ? totals.correct / totals.total : 0;
    const activeDays = byDay.filter((d) => d.minutes > 0).length;
    const insights: ParentDashboardData["insights"] = [];

    if (totals.sessions === 0) {
      insights.push({
        type: "info",
        text: "Sem atividade nos últimos 14 dias. Convida o teu filho a abrir o Kidoz hoje.",
      });
    } else {
      if (accuracy >= 0.85)
        insights.push({
          type: "good",
          text: `Excelente precisão de ${Math.round(accuracy * 100)}% — pronto para o próximo nível.`,
        });
      else if (accuracy < 0.6)
        insights.push({
          type: "warn",
          text: `Precisão de ${Math.round(accuracy * 100)}%. Pode beneficiar de revisão dos básicos.`,
        });

      if (activeDays >= 10)
        insights.push({
          type: "good",
          text: `Praticou em ${activeDays} dos últimos 14 dias — ótima rotina!`,
        });
      else if (activeDays <= 3)
        insights.push({
          type: "warn",
          text: `Apenas ${activeDays} dia(s) de prática. 10 minutos diários fazem diferença.`,
        });

      if (bySubject.length >= 2) {
        const sorted = [...bySubject].sort(
          (a, b) => a.correct / Math.max(1, a.total) - b.correct / Math.max(1, b.total),
        );
        const weakest = sorted[0];
        const strongest = sorted[sorted.length - 1];
        if (weakest.total >= 3 && strongest.total >= 3) {
          insights.push({
            type: "info",
            text: `Mais forte em ${SUBJECT_NAMES[strongest.subject_id] ?? strongest.subject_id}; pode reforçar ${SUBJECT_NAMES[weakest.subject_id] ?? weakest.subject_id}.`,
          });
        }
      }
    }

    // AI recommendation (best-effort, falls back to a heuristic)
    const recommendation = await getRecommendationForChild(list, bySubject);

    // Predictive analysis
    const predictions: ParentDashboardData["predictions"] = [];
    for (const s of bySubject) {
      const acc = s.total ? s.correct / s.total : 0;
      if (s.total >= 5 && acc < 0.55) {
        predictions.push({
          area: SUBJECT_NAMES[s.subject_id] ?? s.subject_id,
          risk: "alto",
          reason: `Precisão de ${Math.round(acc * 100)}% sugere dificuldade persistente — intervir esta semana.`,
        });
      } else if (s.total >= 5 && acc < 0.7) {
        predictions.push({
          area: SUBJECT_NAMES[s.subject_id] ?? s.subject_id,
          risk: "medio",
          reason: `Tendência irregular (${Math.round(acc * 100)}%). Reforço recomendado.`,
        });
      }
    }
    if (activeDays >= 1 && activeDays <= 3) {
      predictions.push({
        area: "Engagement",
        risk: "medio",
        reason: "Atividade baixa pode levar a perda de motivação. Estabelecer rotina diária ajuda.",
      });
    }
    if (predictions.length === 0 && totals.sessions > 0) {
      predictions.push({
        area: "Geral",
        risk: "baixo",
        reason: "Nenhum risco detectado. Continuar a rotina atual.",
      });
    }

    // Off-platform recommendations
    const offPlatform = buildOffPlatform(profile.grade ?? 1, bySubject);

    return {
      child: profile as ParentDashboardData["child"],
      totals,
      bySubject,
      byDay,
      byWeekday,
      insights,
      recommendation,
      predictions,
      offPlatform,
      achievements: (ach ?? []).map((a) => ({
        code: a.achievement_code,
        unlocked_at: a.unlocked_at,
      })),
    };
  });

function buildOffPlatform(
  grade: number,
  bySubject: Array<{ subject_id: string; correct: number; total: number }>,
): ParentDashboardData["offPlatform"] {
  const sorted = [...bySubject].sort(
    (a, b) => a.correct / Math.max(1, a.total) - b.correct / Math.max(1, b.total),
  );
  const weakest = sorted[0]?.subject_id ?? "geral";

  const POOL: Record<string, ParentDashboardData["offPlatform"]> = {
    portugues: [
      {
        type: "livro",
        title:
          grade <= 2
            ? "«A que sabe a Lua?» — Michael Grejniec"
            : "«O Beijo da Palavrinha» — Mia Couto",
        description: "Leitura conjunta antes de dormir, pelo menos 10 minutos.",
      },
      {
        type: "brincadeira",
        title: "Caça às palavras em casa",
        description: "Procurem juntos objetos que comecem por uma letra escolhida.",
      },
      {
        type: "atividade",
        title: "Diário ilustrado",
        description: "Pedir à criança que desenhe e escreva uma frase sobre o dia.",
      },
    ],
    matematica: [
      {
        type: "brincadeira",
        title: "Matemática na cozinha",
        description: "Pesar ingredientes, contar copos, dividir bolachas — frações na prática.",
      },
      {
        type: "atividade",
        title: "Jogos de tabuleiro com dados",
        description: "Monopólio Júnior, Uno, jogo da glória reforçam contagem e estratégia.",
      },
      {
        type: "livro",
        title: "«Histórias de Matemágica»",
        description: "Coleção infantil com problemas como aventuras.",
      },
    ],
    "estudo-do-meio": [
      {
        type: "atividade",
        title: "Caminhada na natureza",
        description: "Identificar 5 plantas/animais e fotografá-los para depois pesquisar.",
      },
      {
        type: "brincadeira",
        title: "Mapa do bairro",
        description: "Desenhar juntos um mapa da rua, com pontos de referência.",
      },
      {
        type: "livro",
        title: "«O Meu Primeiro Atlas» — Porto Editora",
        description: "Explorar continentes, países, animais juntos.",
      },
    ],
    geral: [
      {
        type: "atividade",
        title: "20 minutos sem ecrãs",
        description: "Conversar à mesa sobre o que aprenderam hoje.",
      },
      {
        type: "brincadeira",
        title: "Adivinhas em família",
        description: "Ótimo para vocabulário e raciocínio.",
      },
    ],
  };

  return POOL[weakest] ?? POOL.geral;
}

async function getRecommendationForChild(
  sessions: Array<{ subject_id: string; correct: number; total: number }>,
  bySubject: Array<{ subject_id: string; correct: number; total: number }>,
) {
  const apiKey = process.env.LOVABLE_API_KEY;
  const fallback = () => {
    const sorted = [...bySubject].sort(
      (a, b) => a.correct / Math.max(1, a.total) - b.correct / Math.max(1, b.total),
    );
    const weak = sorted[0];
    return {
      title: weak
        ? `Reforçar ${SUBJECT_NAMES[weak.subject_id] ?? weak.subject_id}`
        : "Continuar a prática",
      message: weak
        ? "Sugerimos 2-3 missões nesta área esta semana."
        : "Continuem com a rotina diária — está a correr bem!",
      focusSubject: weak?.subject_id ?? "geral",
    };
  };
  if (!apiKey || sessions.length === 0) return fallback();
  try {
    const summary = bySubject
      .map(
        (s) =>
          `${s.subject_id}: ${Math.round((s.correct / Math.max(1, s.total)) * 100)}% (${s.total} respostas)`,
      )
      .join(", ");
    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "És um conselheiro educacional para pais portugueses. Sê breve, prático e em pt-PT.",
          },
          {
            role: "user",
            content: `Performance recente do filho: ${summary}. Recomenda foco para esta semana.`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "advise",
              parameters: {
                type: "object",
                properties: {
                  title: { type: "string", description: "Título curto, máx 6 palavras, pt-PT" },
                  message: {
                    type: "string",
                    description: "Conselho prático 1-2 frases para o pai/mãe, pt-PT",
                  },
                  focusSubject: {
                    type: "string",
                    enum: ["portugues", "matematica", "estudo-do-meio", "geral"],
                  },
                },
                required: ["title", "message", "focusSubject"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "advise" } },
      }),
    });
    if (!resp.ok) return fallback();
    const data = await resp.json();
    const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (args) return JSON.parse(args);
  } catch {
    /* noop */
  }
  return fallback();
}

// Códigos de convite imprevisíveis (CSPRNG), sem caracteres ambíguos.
function secureCode(len: number): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const MAX_MANAGED_CHILDREN = 6;

export const createParentInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    // As ligações só são criadas pelo servidor (sem escrita direta do cliente):
    // nasce sempre pendente e sem criança associada.
    const { data, error } = await supabaseAdmin
      .from("parent_links")
      .insert({ parent_id: userId, invite_code: secureCode(8), status: "pending" })
      .select("invite_code")
      .single();
    if (error) throw new Error("Não foi possível criar o convite.");
    return { invite_code: data.invite_code };
  });

export const acceptParentInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().trim().min(4).max(16) }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const code = data.code.trim().toUpperCase();
    // Só quem tem o código de convite se liga — e apenas como a criança da
    // própria sessão. A ligação é aceite pelo servidor, nunca pelo cliente.
    const { data: link } = await supabaseAdmin
      .from("parent_links")
      .select("id, parent_id, status, child_id")
      .eq("invite_code", code)
      .maybeSingle();
    if (!link) return { ok: false, reason: "not_found" as const };
    if (link.status !== "pending" || link.child_id)
      return { ok: false, reason: "already_used" as const };
    if (link.parent_id === userId) return { ok: false, reason: "error" as const };
    const { data: updated, error } = await supabaseAdmin
      .from("parent_links")
      .update({ child_id: userId, status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", link.id)
      .eq("status", "pending")
      .is("child_id", null)
      .select("id");
    if (error) return { ok: false, reason: "error" as const };
    if (!updated || updated.length === 0) return { ok: false, reason: "already_used" as const };
    return { ok: true as const };
  });

export const getMyChildren = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: links } = await supabase
      .from("parent_links")
      .select("id, child_id, status, invite_code, created_at")
      .eq("parent_id", userId)
      .order("created_at", { ascending: false });
    if (!links || links.length === 0) return { children: [], pending: [] };

    const childIds = links.filter((l) => l.child_id).map((l) => l.child_id) as string[];
    const { data: profiles } = childIds.length
      ? await supabase
          .from("profiles")
          .select("id, name, mascot, grade, xp, streak")
          .in("id", childIds)
      : {
          data: [] as Array<{
            id: string;
            name: string;
            mascot: string;
            grade: number;
            xp: number;
            streak: number;
          }>,
        };

    return {
      children: profiles ?? [],
      pending: links.filter((l) => l.status === "pending"),
    };
  });

// ===================== Light child signup (parent-managed) =====================
// Cria um perfil de criança gerido pelo encarregado, sem email/password reais.
// O perfil fica imediatamente ligado via parent_links (status=accepted).

const NewChildSchema = z.object({
  name: z.string().trim().min(1).max(40),
  age: z.number().int().min(3).max(16),
  mascot: z.enum(["fox", "owl", "bunny", "turtle"]),
  grade: z.number().int().min(1).max(7),
});

function ageToGrade(age: number): number {
  // PT/MZ aprox: 6→1.º ... 12→7.º
  return Math.max(1, Math.min(7, age - 5));
}

export const createChildProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => NewChildSchema.parse(d))
  .handler(async ({ data, context }) => {
    const parentId = context.userId;

    // Perfis geridos não podem criar outros perfis, e cada conta gere no
    // máximo MAX_MANAGED_CHILDREN crianças (evita criação de contas em massa).
    const callerEmail = String((context.claims as { email?: string } | null)?.email ?? "");
    if (callerEmail.endsWith("@alegria.local")) {
      throw new Error("Esta conta não pode criar perfis de criança.");
    }
    const { count: managedCount } = await supabaseAdmin
      .from("parent_links")
      .select("id", { count: "exact", head: true })
      .eq("parent_id", parentId)
      .eq("status", "accepted");
    if ((managedCount ?? 0) >= MAX_MANAGED_CHILDREN) {
      throw new Error(`Já tem o máximo de ${MAX_MANAGED_CHILDREN} perfis de criança.`);
    }

    // Email sintético único — não é usado para login
    const synthEmail = `child+${parentId.slice(0, 8)}-${Date.now().toString(36)}@alegria.local`;
    const synthPassword = crypto.randomUUID() + crypto.randomUUID();

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: synthEmail,
      password: synthPassword,
      email_confirm: true,
      user_metadata: { name: data.name, role: "child", managed_by: parentId },
    });
    if (createErr || !created.user) throw new Error(createErr?.message ?? "Falha a criar perfil");

    const childId = created.user.id;

    // O trigger handle_new_user já cria o profile com defaults; atualizamos com os dados escolhidos
    await supabaseAdmin
      .from("profiles")
      .update({
        name: data.name,
        age: data.age,
        mascot: data.mascot,
        grade: data.grade,
        role: "child",
      })
      .eq("id", childId);

    // Liga ao pai imediatamente
    const code = secureCode(8);
    await supabaseAdmin.from("parent_links").insert({
      parent_id: parentId,
      child_id: childId,
      invite_code: code,
      status: "accepted",
      accepted_at: new Date().toISOString(),
    });

    return { ok: true as const, childId, name: data.name, mascot: data.mascot, grade: data.grade };
  });

export { ageToGrade };

// ===================== Parental controls (cloud-synced) =====================

const ControlsSchema = z.object({
  childId: z.string().uuid(),
  parentPin: z
    .string()
    .regex(/^[0-9]{4}$/)
    .nullable()
    .optional(),
  dailyLimitMin: z.number().int().min(0).max(480).nullable().optional(),
  bedtimeHour: z.number().int().min(0).max(23).nullable().optional(),
});

async function assertLinked(parentId: string, childId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("parent_links")
    .select("id")
    .eq("parent_id", parentId)
    .eq("child_id", childId)
    .eq("status", "accepted")
    .maybeSingle();
  return !!data;
}

// O PIN nunca sai do servidor: fica guardado como hash numa tabela sem acesso
// do cliente e é sempre verificado aqui.
async function hashPin(userId: string, pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${userId}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function userHasPin(userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("parental_pins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return !!data;
}

export const getChildControls = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { childId: string }) => z.object({ childId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!(await assertLinked(userId, data.childId))) {
      return { hasPin: false, dailyLimitMin: null, bedtimeHour: null } as const;
    }
    const { data: row } = await supabaseAdmin
      .from("profiles")
      .select("daily_limit_min, bedtime_hour")
      .eq("id", data.childId)
      .maybeSingle();
    return {
      hasPin: await userHasPin(data.childId),
      dailyLimitMin: (row?.daily_limit_min as number | null) ?? null,
      bedtimeHour: (row?.bedtime_hour as number | null) ?? null,
    };
  });

export const setChildControls = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ControlsSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!(await assertLinked(userId, data.childId))) {
      return { ok: false as const, reason: "not_linked" as const };
    }
    const patch: { daily_limit_min?: number | null; bedtime_hour?: number | null } = {};
    if (data.dailyLimitMin !== undefined) patch.daily_limit_min = data.dailyLimitMin;
    if (data.bedtimeHour !== undefined) patch.bedtime_hour = data.bedtimeHour;
    if (Object.keys(patch).length > 0) {
      const { error } = await supabaseAdmin.from("profiles").update(patch).eq("id", data.childId);
      if (error) return { ok: false as const, reason: "error" as const };
    }
    // parentPin: undefined = manter, null = remover, "1234" = definir.
    if (data.parentPin === null) {
      const { error } = await supabaseAdmin
        .from("parental_pins")
        .delete()
        .eq("user_id", data.childId);
      if (error) return { ok: false as const, reason: "error" as const };
    } else if (typeof data.parentPin === "string") {
      const { error } = await supabaseAdmin.from("parental_pins").upsert({
        user_id: data.childId,
        pin_hash: await hashPin(data.childId, data.parentPin),
        updated_at: new Date().toISOString(),
      });
      if (error) return { ok: false as const, reason: "error" as const };
    }
    return { ok: true as const };
  });

// Diz apenas SE a conta em sessão tem PIN — nunca devolve o PIN.
export const getParentPinStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ hasPin: await userHasPin(context.userId) }));

// Verifica no servidor o PIN da conta em sessão.
export const verifyParentPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ pin: z.string().regex(/^[0-9]{4}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row } = await supabaseAdmin
      .from("parental_pins")
      .select("pin_hash")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!row) return { ok: false as const };
    return { ok: row.pin_hash === (await hashPin(context.userId, data.pin)) };
  });
