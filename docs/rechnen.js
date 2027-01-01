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
export const HOECHSTAUFSCHLAG = 0.1; // darüber liegt sicher ein Tippfehler vor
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

// Monate bis zum frühesten Ausstieg nach § 489 BGB, von heute an mindestens die Kündigungsfrist.
export const KUENDIGUNGSFRIST = 6;
export const monateBisAusstieg = (empfang, heute = new Date()) => Math.max(KUENDIGUNGSFRIST, monateBis(kuendbarAb(empfang), heute));

// Schuld einige Monate früher, wenn sie bei gleicher Rate am Ende "schuld" beträgt.
export function schuldVorher(schuld, zins, rate, monate) {
  const i = monatszins(zins), q = Math.pow(1 + i, -monate);
  return i === 0 ? schuld + rate * monate : schuld * q + (rate * (1 - q)) / i;
}

// Schuld nach einigen Monaten mit gleicher Rate. Null oder weniger heißt abbezahlt.
export const schuldNachher = (schuld, zins, rate, monate) => schuldVorher(schuld, zins, rate, -monate);

// Deutsche und englische Schreibweise. Beträge: "200.000" sind zweihunderttausend. Prozentwerte: "3.875" ist 3,875.
// Mitgetippte Einheiten wie "200000 €" oder "3,9 %" stören nicht.
const ohneLeer = text => text.replace(/\s/g, "");
export const ohneEinheit = text => ohneLeer(text).replace(/(€|euro?|%|prozent)$/i, "");
const deutsch = t => Number(t.replace(/\./g, "").replace(",", "."));
export function betrag(text) {
  const t = ohneEinheit(text);
  return t === "" ? NaN : /,|\.\d{3}(\D|$)/.test(t) ? deutsch(t) : Number(t);
}
export function prozentwert(text) {
  const t = ohneEinheit(text);
  return t === "" ? NaN : t.includes(",") ? deutsch(t) : Number(t);
}

// Monat als "JJJJ-MM". Firefox und Safari am Computer zeigen statt der Monatsauswahl ein Textfeld,
// daher auch "12.2028", "12/2028" und "31.12.2028". Leer, wenn nicht lesbar.
export function monatAus(text) {
  const t = ohneLeer(text), iso = t.match(/^(\d{4})-(\d{1,2})$/), de = t.match(/^(?:\d{1,2}[./-])?(\d{1,2})[./-](\d{4})$/);
  const [j, m] = iso ? [iso[1], iso[2]] : de ? [de[2], de[1]] : ["", ""];
  return +j >= 1900 && +m >= 1 && +m <= 12 ? `${j}-${m.padStart(2, "0")}` : "";
}

export const HOECHSTALTER_MONATE = 6;
export const zuAlt = (stand, heute = new Date()) => -monateBis(stand, heute) > HOECHSTALTER_MONATE;
