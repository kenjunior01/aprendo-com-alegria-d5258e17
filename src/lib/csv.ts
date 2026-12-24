// Célula CSV segura: escapa aspas e neutraliza fórmulas (=, +, -, @, tab, CR)
// para que um nome de aluno nunca seja executado pela folha de cálculo.
export function csvCell(value: unknown): string {
  let text = String(value ?? "");
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
