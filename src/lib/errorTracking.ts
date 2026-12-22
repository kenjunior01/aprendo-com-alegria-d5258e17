// Error tracking leve, privacy-friendly e sem dependências externas.
// Captura erros JS não tratados e promessas rejeitadas, armazena os últimos N
// no dispositivo e tenta enviá-los ao servidor quando há conexão.
// Zero cookies, zero dados pessoais (sanitiza URLs e mensagens).
export type ClientError = {
  id: string;
  message: string;
  source: "js" | "unhandledrejection" | "route";
  url: string;
  timestamp: string;
  userAgent?: string;
};

const KEY = "kidoz-errors-v1";
const MAX_ERRORS = 25;

const sanitize = (s: string): string =>
  s
    .replace(/https?:\/\/[^\s]+/g, "[URL]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]")
    .slice(0, 300);

const uid = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function loadErrors(): ClientError[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as ClientError[];
  } catch {
    return [];
  }
}

export function saveError(err: Omit<ClientError, "id" | "timestamp">): void {
  const errors = loadErrors();
  const entry: ClientError = {
    ...err,
    id: uid(),
    timestamp: new Date().toISOString(),
  };
  errors.unshift(entry);
  if (errors.length > MAX_ERRORS) errors.length = MAX_ERRORS;
  try {
    localStorage.setItem(KEY, JSON.stringify(errors));
  } catch {
    /* storage cheio — ignora */
  }
}

/** Regista um erro (chamado pelo GlobalErrorBoundary e handlers globais). */
export function trackError(message: string, source: ClientError["source"] = "js"): void {
  saveError({
    message: sanitize(message),
    source,
    url: typeof location !== "undefined" ? location.href : "",
  });
}

/** Tenta enviar os erros armazenados para o servidor (fire and forget). */
export async function flushErrors(): Promise<void> {
  if (typeof window === "undefined") return;
  const errors = loadErrors();
  if (!errors.length) return;
  try {
    const res = await fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ errors }),
    });
    if (res.ok) {
      localStorage.removeItem(KEY);
    }
  } catch {
    /* servidor indisponível — mantém no dispositivo para tentar depois */
  }
}
