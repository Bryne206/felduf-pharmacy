// Builds CSV text that opens cleanly in Excel and Google Sheets.
type Cell = string | number | boolean | Date | null | undefined;

function cell(v: Cell) {
  if (v == null) return "";
  let s = v instanceof Date ? v.toISOString().replace("T", " ").slice(0, 19) : String(v);
  // Stop spreadsheet programs from treating customer text as a formula.
  if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: Cell[][]) {
  // The leading BOM makes Excel read the file as UTF-8 (so ₵ and accents show correctly).
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
