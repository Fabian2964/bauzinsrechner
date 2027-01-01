import test from "node:test";
import assert from "node:assert/strict";
import { laufzeit, rate, forward, monateBis, kuendbarAb, monateBisAusstieg, schuldVorher, schuldNachher, betrag, prozentwert, monatAus, zuAlt } from "../docs/rechnen.js";
import { lies } from "../werkzeug/csv.mjs";

test("Rate und Laufzeit passen zueinander", () => {
  assert.ok(Math.abs(rate(200000, 3.9, laufzeit(200000, 3.9, 1100)) - 1100) < 1e-6);
  assert.equal(laufzeit(200000, 6, 900), Infinity);
  assert.equal(rate(1200, 0, 12), 100);
});
// Veröffentlichtes Beispiel, https://www.schwaebisch-hall.de/umschulden/anschlussfinanzierung/rechner.html
// 170.000 € Restschuld, 3,69 % effektiv, 1.700 € Rate, 10 Jahre: 32.590 € Kosten. Abweichung durch Effektivzins: unter 3 %.
test("liegt nahe am veröffentlichten Beispiel", () => {
  const zinsen = laufzeit(170000, 3.69, 1700) * 1700 - 170000;
  assert.ok(Math.abs(zinsen / 32590 - 1) < 0.03, String(zinsen));
});
test("Forward-Aufschlag erst nach zwölf Monaten", () => {
  assert.equal(forward(4, 12).aufpreis, 0);
  assert.ok(Math.abs(forward(4, 36).zins - 4.48) < 1e-9);
  assert.equal(forward(4, 80).moeglich, false);
});
test("Fristen und Alter", () => {
  const heute = new Date(2026, 11, 22);
  assert.equal(monateBis("2028-12", heute), 24);
  assert.equal(kuendbarAb("2018-09"), "2029-03");
  assert.equal(zuAlt("2026-10", heute), false);
  assert.equal(zuAlt("2026-01", heute), true);
});
test("liest deutsche und englische CSV", () => {
  assert.deepEqual(lies('"";BBIM1;FLAGS\n2026-09;3,95;\n2026-10;4,01;'), [["2026-09", 3.95], ["2026-10", 4.01]]);
  assert.deepEqual(lies("2026-10,4.01,"), [["2026-10", 4.01]]);
});
test("liest Beträge und Prozentwerte in beiden Schreibweisen", () => {
  for (const [t, w] of [["200.000", 200000], ["1.250,50", 1250.5], ["1.250.000", 1250000], ["900", 900], ["1200.50", 1200.5]]) assert.equal(betrag(t), w, t);
  for (const [t, w] of [["0.025", 0.025], ["3.875", 3.875], ["3,875", 3.875], ["1.5", 1.5], ["4", 4]]) assert.equal(prozentwert(t), w, t);
  for (const [t, w] of [["200000 €", 200000], ["1.250,50 EUR", 1250.5], ["900 Euro", 900]]) assert.equal(betrag(t), w, t);
  for (const [t, w] of [["3,9 %", 3.9], ["4%", 4], ["1,5 Prozent", 1.5]]) assert.equal(prozentwert(t), w, t);
  assert.ok(Number.isNaN(betrag("€")) && Number.isNaN(betrag("abc")));
  assert.ok(Number.isNaN(prozentwert(" ")) && Number.isNaN(betrag("")));
});
test("liest Monate aus Auswahl und Textfeld", () => {
  for (const t of ["2028-12", "12.2028", "12/2028", " 12 . 2028 ", "31.12.2028"]) assert.equal(monatAus(t), "2028-12", t);
  assert.equal(monatAus("3.2017"), "2017-03");
  for (const t of ["", "13.2028", "0.2028", "12.28", "2028", "Dezember"]) assert.equal(monatAus(t), "", t);
});
test("Ausstieg nach § 489 BGB frühestens nach der Kündigungsfrist", () => {
  const heute = new Date(2026, 11, 22);
  assert.equal(monateBisAusstieg("2010-01", heute), 6);
  assert.equal(monateBisAusstieg("2016-12", heute), 6);
  assert.equal(monateBisAusstieg("2017-08", heute), 14);
});
test("frühere Schuld führt mit gleicher Rate zur späteren", () => {
  let s = schuldVorher(200000, 4.5, 1300, 54);
  for (let k = 0; k < 54; k++) s = s * (1 + 4.5 / 1200) - 1300;
  assert.ok(Math.abs(s - 200000) < 1e-6);
  assert.equal(schuldVorher(1000, 0, 100, 3), 1300);
});
test("Restschuld von heute auf das Ende der Zinsbindung hochgerechnet", () => {
  let s = 200000;
  for (let k = 0; k < 24; k++) s = s * (1 + 1.5 / 1200) - 900;
  assert.ok(Math.abs(schuldNachher(200000, 1.5, 900, 24) - s) < 1e-6);
  assert.equal(schuldNachher(200000, 1.5, 900, 0), 200000);
  assert.equal(schuldNachher(1000, 0, 100, 12), -200);
});
