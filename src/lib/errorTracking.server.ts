// Recebe erros do cliente e os regista no servidor (sem tabela nova — escreve
// no log de server functions do deploy; em dev, apenas console).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  errors: z.array(
    z.object({
      id: z.string(),
      message: z.string(),
      source: z.string(),
      url: z.string(),
      timestamp: z.string(),
      userAgent: z.string().optional(),
    }),
  ),
});

export const logClientError = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    // Em produção, enviaria para um serviço de error tracking (Sentry/GlitchTip).
    // Sem credenciais configuradas: apenas loga no servidor.

    console.error(`[errorTracking] ${data.errors.length} erro(s) do cliente:`);
    for (const e of data.errors) {
      console.error(`  [${e.source}] ${e.message} @ ${e.url} (${e.timestamp})`);
    }

    return { ok: true, received: data.errors.length };
  });
