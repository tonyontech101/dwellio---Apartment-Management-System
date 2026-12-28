export function downloadCsv(fileName: string, rows: ReadonlyArray<ReadonlyArray<string | number>>) {
  function escape(value: string | number) {
    const text = typeof value === 'string' && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(value) ? "'" + value : String(value);
    return '"' + text.replaceAll('"', '""') + '"';
  }

  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printStatement(report: HTMLElement) {
  const preview = window.open('', '_blank');
  if (!preview) return false;
  preview.opener = null;
  preview.document.title = 'Dwellio Monthly Statement';
  const style = preview.document.createElement('style');
  style.textContent = '@page{margin:15mm}body{font:11pt/1.45 system-ui,sans-serif;color:#17241e}h1{font-size:21pt}h2{font-size:13pt;margin:18px 0 6px}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:right}th:first-child,td:first-child{text-align:left}tr{break-inside:avoid}dl{display:grid;grid-template-columns:repeat(3,1fr)}dd{margin:0 0 10px;font-weight:bold}';
  preview.document.head.append(style);
  preview.document.body.append(preview.document.importNode(report, true));
  preview.focus();
  preview.print();
  return true;
}
