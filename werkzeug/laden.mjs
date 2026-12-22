// Holt die Zinsreihen der Deutschen Bundesbank und schreibt docs/daten/zinsen.json.
// Bricht ab, wenn die Daten unplausibel, älter als erlaubt oder älter als die vorhandene Fassung sind.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { zuAlt, HOECHSTALTER_MONATE } from "../docs/rechnen.js";
import { lies } from "./csv.mjs";

const REIHEN = {
  bis10: { id: "M.DE.B.A2C.O.R.A.2250.EUR.N", titel: "Zinsbindung über 5 bis 10 Jahre" },
  ueber10: { id: "M.DE.B.A2C.P.R.A.2250.EUR.N", titel: "Zinsbindung über 10 Jahre" },
};
const ziel = new URL("../docs/daten/zinsen.json", import.meta.url);
const alt = JSON.parse(await readFile(ziel, "utf8").catch(() => "null"));
const reihen = {};
for (const [name, r] of Object.entries(REIHEN)) {
  const url = `https://api.statistiken.bundesbank.de/rest/data/BBIM1/${r.id}?format=csv&lang=de`;
  const antwort = await fetch(url, { headers: { Accept: "text/csv" } });
  if (!antwort.ok) throw new Error(`${url}: HTTP ${antwort.status}`);
  const text = await antwort.text();
  const werte = lies(text).slice(-24);
  if (!werte.length) throw new Error(`Keine Werte in ${r.id}:\n${text.slice(0, 600)}`);
  const [stand, zins] = werte.at(-1);
  if (!(zins > 0.3 && zins < 15)) throw new Error(`Unplausibler Zins ${zins} (${r.id})`);
  if (zuAlt(stand)) throw new Error(`${r.id}: Stand ${stand} ist älter als ${HOECHSTALTER_MONATE} Monate`);
  if (alt && stand < alt.reihen[name].stand) throw new Error(`${r.id}: Stand ging zurück`);
  reihen[name] = { titel: r.titel, reihe: `BBIM1.${r.id}`, stand, zins, verlauf: werte };
}
const gleich = alt && JSON.stringify(alt.reihen) === JSON.stringify(reihen);
await mkdir(new URL(".", ziel), { recursive: true });
if (!gleich) await writeFile(ziel, JSON.stringify({
  quelle: "Deutsche Bundesbank, MFI-Zinsstatistik, Effektivzinssätze Neugeschäft Wohnungsbaukredite",
  url: "https://www.bundesbank.de/de/statistiken/geld-und-kapitalmaerkte/zinssaetze-und-renditen/wohnungsbaukredite-an-private-haushalte-hypothekarkredite-auf-wohngrundstuecke-615036",
  rolle: "Hauptdaten", rhythmus: "monatlich", abgerufen: new Date().toISOString().slice(0, 10), reihen,
}, null, 1) + "\n");
console.log(Object.values(reihen).map(r => `${r.titel}: ${r.zins} % (${r.stand})`).join("\n"), gleich ? "\nunverändert" : "");
