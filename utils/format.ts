export function today() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function parseDate(value: string): string | null {
  if (!value.trim()) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!m) throw new Error("Use uma data válida no formato DD/MM/AAAA.");
  const [, day, month, year] = m;
  const d = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    Number(year) < 1900 ||
    d.getFullYear() !== Number(year) ||
    d.getMonth() !== Number(month) - 1 ||
    d.getDate() !== Number(day)
  )
    throw new Error("Esta data não existe.");
  return year + "-" + month + "-" + day;
}
export function dateLabel(value?: string | null) {
  return value ? value.slice(0, 10).split("-").reverse().join("/") : "Sem data";
}
export function dateMask(value: string) {
  const n = value.replace(/\D/g, "").slice(0, 8);
  return n.length > 4
    ? n.slice(0, 2) + "/" + n.slice(2, 4) + "/" + n.slice(4)
    : n.length > 2
      ? n.slice(0, 2) + "/" + n.slice(2)
      : n;
}
export function parseMoney(value: string): number {
  const v = value.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(v))
    throw new Error("Informe um valor válido, como 50,00.");
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 99999999)
    throw new Error("Valor fora do limite permitido.");
  return Math.round(n * 100) / 100;
}
export const money = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n,
  );
export const moneyInput = (n: number) => n.toFixed(2).replace(".", ",");
export const pending = (status: string) =>
  status !== "Entregue" && status !== "Cancelado";
export function errorMessage(e: unknown) {
  return e instanceof Error
    ? e.message
    : "Não foi possível concluir. Verifique a conexão e tente novamente.";
}
