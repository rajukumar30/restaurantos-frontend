export function quoteAuditCsvCell(value: unknown) {
  const text = String(value ?? "");
  // Spreadsheet apps can interpret a quoted CSV cell as a formula.
  const cell = /^[=+@-]/.test(text.trimStart()) || /^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + cell.replaceAll('"', '""') + '"';
}
