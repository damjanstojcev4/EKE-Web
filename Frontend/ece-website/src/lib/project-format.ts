export function formatGrantInput(value: string): string {
  const [integer, decimals] = value.replace(/\./g, "").split(",");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimals === undefined ? grouped : grouped + "," + decimals;
}
export function projectSummary(...values: (string | null)[]): string | undefined {
  for (const value of values) {
    const text = value?.trim();
    if (text && text.toLowerCase() !== "project") return text;
  }
}
export function grantForApi(value: string): string {
  return value.replace(/\./g, "").replace(",", ".");
}
export function grantFromApi(value: number | string): string {
  return formatGrantInput(String(value).replace(".", ","));
}
export function formatGrant(value: number | string, currency?: string | null): string {
  const amount = Number(value);
  const label = currency === "EUR" ? "€" : currency === "USD" ? "$" : currency || "";
  return [Number.isFinite(amount) ? new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount) : String(value), label].filter(Boolean).join(" ");
}
