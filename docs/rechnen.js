// Rechenkern ohne Bezug zur Oberfläche. Zinssätze in Prozent pro Jahr, Beträge in Euro.
export const monatszins = p => p / 1200;

// Monate, bis die Schuld bei gleichbleibender Rate abbezahlt ist. Infinity, wenn die Rate die Zinsen nicht deckt.
export function laufzeit(schuld, zins, rate) {
  const i = monatszins(zins);
  if (rate <= schuld * i) return Infinity;
  return i === 0 ? schuld / rate : -Math.log(1 - (schuld * i) / rate) / Math.log(1 + i);
}

// Monatsrate, mit der die Schuld in n Monaten abbezahlt ist.
export function rate(schuld, zins, n) {
  const i = monatszins(zins);
  return i === 0 ? schuld / n : (schuld * i) / (1 - Math.pow(1 + i, -n));
}

export const AUFSCHLAG = 0.02;   // Prozentpunkte je Monat Vorlauf, marktüblich 0,01 bis 0,03
export const FREI = 12;          // Monate ohne Aufschlag (je nach Anbieter)
export const MAX_VORLAUF = 66;

export function forward(zinsHeute, monate, aufschlag = AUFSCHLAG) {
  const aufpreis = aufschlag * Math.max(0, monate - FREI);
  return { moeglich: monate <= MAX_VORLAUF, aufpreis, zins: zinsHeute + aufpreis };
}

export function monateBis(ende, heute = new Date()) {
  const [j, m] = ende.split("-").map(Number);
  return (j - heute.getFullYear()) * 12 + (m - 1 - heute.getMonth());
}

// § 489 Abs. 1 Nr. 2 BGB: Kündigung zehn Jahre nach vollständigem Empfang mit sechs Monaten Frist.
export function kuendbarAb(empfang) {
  const [j, m] = empfang.split("-").map(Number);
  const d = new Date(j + 10, m - 1 + 6, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const HOECHSTALTER_MONATE = 6;
export const zuAlt = (stand, heute = new Date()) => -monateBis(stand, heute) > HOECHSTALTER_MONATE;
