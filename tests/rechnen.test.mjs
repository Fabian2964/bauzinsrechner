import test from "node:test";
import assert from "node:assert/strict";
import { laufzeit, rate, forward, monateBis, kuendbarAb, zuAlt } from "../docs/rechnen.js";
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
