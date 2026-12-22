// Datenzeilen der Bundesbank-CSV: "2026-10;3,99;" (lang=de) oder "2026-10,3.99," (lang=en).
export const lies = text => text.split(/\r?\n/).flatMap(zeile => {
  const t = zeile.match(/^\uFEFF?"?(\d{4}-\d{2})"?(?:;"?(\d+(?:[.,]\d+)?)|,"?(\d+(?:\.\d+)?))/);
  return t ? [[t[1], Number((t[2] ?? t[3]).replace(",", "."))]] : [];
});
