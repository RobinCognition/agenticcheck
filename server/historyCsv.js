const headings = ['Domain', 'Shop-Name', 'Plattform', 'Score', 'Note', 'Top-Befund'];

function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s\p{Cf}]*[=+@-]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function historyCsv(history) {
  const rows = history.map(({ domain, shopName, platform, score, grade, nextSteps }) =>
    [domain, shopName, platform, score, grade, nextSteps?.[0]?.title]);
  return '\uFEFF' + [headings, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n') + '\r\n';
}
