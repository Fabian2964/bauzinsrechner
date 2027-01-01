import { laufzeit, rate, forward, monateBis, monateBisAusstieg, kuendbarAb, schuldVorher, schuldNachher, ohneEinheit, betrag, prozentwert, monatAus, zuAlt, AUFSCHLAG, HOECHSTAUFSCHLAG, KUENDIGUNGSFRIST } from "./rechnen.js";

const $ = id => document.getElementById(id);
const euro = n => Math.round(n).toLocaleString("de-DE") + " €";
const prozent = n => n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const monat = s => new Date(s + "-01T12:00:00").toLocaleDateString("de-DE", { month: "long", year: "numeric" });
const dauer = n => { const g = Math.round(n), j = Math.floor(g / 12), m = g % 12; return [j && `${j} ${j === 1 ? "Jahr" : "Jahre"}`, m && `${m} ${m === 1 ? "Monat" : "Monate"}`].filter(Boolean).join(" und ") || "0 Monate"; };
const dativ = n => dauer(n).replace(/Jahre\b/, "Jahren").replace(/Monate\b/, "Monaten");
const zeile = (a, b) => `<div class="zeile"><span>${a}</span><strong>${b}</strong></div>`;
let daten = null, selbstGesetzt = false;

const nurText = $("ende").type !== "month"; // Firefox und Safari am Computer
if (nurText) for (const id of ["ende", "empfang"]) $(id).placeholder = "MM.JJJJ";

function setzeZins() {
  const r = daten?.reihen[new FormData($("form")).get("bindung")];
  if (!r) { $("stand").textContent = "Aktueller Durchschnittszins nicht verfügbar. Bitte geben Sie Ihr Angebot ein."; return; }
  if (!selbstGesetzt) $("neuzins").value = prozent(r.zins);
  $("stand").textContent = `${selbstGesetzt ? "Durchschnitt" : "Voreingestellt: Durchschnitt"} ${prozent(r.zins)} %, Stand ${monat(r.stand)}, Deutsche Bundesbank.` + (zuAlt(r.stand) ? " Achtung: Dieser Wert ist veraltet." : "");
}

// Die vier Pflichtangaben: wann sie gültig sind und was sonst zu tun ist.
const ANGABEN = {
  schuld: { name: "Restschuld", ok: t => betrag(t) > 0, fehler: "Bitte geben Sie die Restschuld als Betrag ein, zum Beispiel 200.000." },
  altrate: { name: "heutige Monatsrate", ok: t => betrag(t) > 0, fehler: "Bitte geben Sie die Monatsrate als Betrag ein, zum Beispiel 900." },
  altzins: { name: "heutiger Sollzins", ok: t => prozentwert(t) >= 0 && prozentwert(t) < 20, fehler: "Bitte geben Sie den Sollzins in Prozent ein, zum Beispiel 1,5." },
  ende: { name: "Ende der Zinsbindung", ok: t => monatAus(t) !== "", fehler: "Bitte geben Sie das Ende der Zinsbindung als Monat und Jahr ein, zum Beispiel 12.2028." },
};
const gueltig = id => ANGABEN[id].ok($(id).value);
function zeigeFehler(id, an) {
  $("fehler-" + id).hidden = !an;
  $("fehler-" + id).textContent = an ? ANGABEN[id].fehler : "";
  if (an) $(id).setAttribute("aria-invalid", "true"); else $(id).removeAttribute("aria-invalid");
}

function rechne() {
  $("leiste").hidden = true;
  const altrate = betrag($("altrate").value), altzins = prozentwert($("altzins").value), neuzins = prozentwert($("neuzins").value);
  const ziel = $("ergebnis"), ende = monatAus($("ende").value);
  const hinweis = t => { ziel.innerHTML = `<div class="karte"><p>${t}</p></div>`; };
  const offen = Object.keys(ANGABEN).filter(id => !gueltig(id));
  if (offen.length) {
    const falsch = offen.find(id => $(id).value.trim());
    return hinweis(falsch ? ANGABEN[falsch].fehler : `Hier erscheint Ihre neue Monatsrate. Es fehlt noch: ${offen.map(id => ANGABEN[id].name).join(", ")}.`);
  }
  if (!(neuzins >= 0 && neuzins < 20)) return hinweis("Bitte geben Sie den neuen Zins ein.");
  const eingabe = betrag($("schuld").value), vonHeute = new FormData($("form")).get("schuldstand") === "heute", m = monateBis(ende);
  const schuld = vonHeute ? schuldNachher(eingabe, altzins, altrate, Math.max(0, m)) : eingabe;
  if (schuld <= 0) return hinweis("Mit dieser Rate ist Ihr Kredit am Ende der Zinsbindung schon abbezahlt. Sie brauchen dann keine Anschlussfinanzierung.");
  const n = laufzeit(schuld, altzins, altrate);
  if (!Number.isFinite(n) || n > 600) return hinweis("Mit dieser Rate wäre der Kredit auch heute nicht in 50 Jahren abbezahlt. Bitte prüfen Sie Restschuld, Rate und Zins.");
  const neu = rate(schuld, neuzins, n), diff = neu - altrate, gleich = laufzeit(schuld, neuzins, altrate);
  const aufschlagText = $("aufschlag").value.trim(), aufschlag = aufschlagText ? prozentwert(aufschlagText) : AUFSCHLAG;
  const empfang = monatAus($("empfang").value), ausstieg = empfang ? monateBisAusstieg(empfang) : Infinity;
  // Früher wechseln hilft nur, wenn der neue Zins samt Aufschlag unter dem heutigen liegt. Sonst zählt das Ende der Zinsbindung.
  const frueher = ausstieg < m && forward(neuzins, ausstieg, aufschlag).zins < altzins;
  const vorlauf = frueher ? ausstieg : m, f = forward(neuzins, vorlauf, aufschlag);
  const forwardRate = () => rate(schuldVorher(schuld, altzins, altrate, m - vorlauf), f.zins, n + m - vorlauf);
  const unterschied = Math.abs(diff) < 0.5 ? "so viel wie heute" : `${euro(Math.abs(diff))} ${diff > 0 ? "mehr" : "weniger"} als heute, ${euro(Math.abs(diff) * 12)} im Jahr`;
  const reihe = selbstGesetzt ? null : daten?.reihen[new FormData($("form")).get("bindung")];
  let html = `<div class="karte haupt"><p>Ihre neue Monatsrate</p><p class="gross">${euro(neu)}</p>
    <p class="${diff > 0.5 ? "mehr" : "weniger"}">${unterschied}</p>
    <p class="hinweis">Schuldenfrei nach weiteren ${dativ(n)}, wie bisher geplant.</p>
    <p class="hinweis">Gerechnet mit ${prozent(neuzins)} % neuem Zins${reihe ? `, dem Durchschnitt vom ${monat(reihe.stand)}` : ""}${vonHeute && m > 0 ? `, und etwa ${euro(schuld)} Restschuld am Ende der Zinsbindung` : ""}.</p></div>`;
  html += `<h2>Wenn der Zins anders kommt</h2><div class="gruppe">` + [-1, 0, 1].map(d => {
    const z = Math.max(0, neuzins + d);
    return zeile(`${prozent(z)} %`, euro(rate(schuld, z, n)) + " im Monat");
  }).join("") + `</div>`;
  html += `<h2>Oder Rate behalten</h2><div class="gruppe">${zeile(`Weiter ${euro(altrate)} im Monat`, Number.isFinite(gleich) && gleich <= 600 ? `${dauer(gleich)} bis schuldenfrei` : "reicht nicht zum Abbezahlen")}</div>`;
  html += `<h2>Jetzt sichern oder warten?</h2><div class="karte">`;
  if (m <= 0) html += `<p>Ihre Zinsbindung läuft jetzt aus. Holen Sie sofort mehrere Angebote ein.</p>`;
  else if (!(aufschlag >= 0 && aufschlag <= HOECHSTAUFSCHLAG)) html += `<p>Bitte prüfen Sie den Forward-Aufschlag. Üblich sind 0,01 bis 0,03 Punkte je Monat.</p>`;
  else if (!f.moeglich) html += `<p>Noch ${dauer(vorlauf)} bis zum ${frueher ? "frühesten Wechsel" : "Ende"}. Ein Forward-Darlehen gibt es meist höchstens fünfeinhalb Jahre im Voraus.</p>`;
  else if (f.aufpreis === 0) html += `<p>Noch ${dauer(vorlauf)}${frueher ? " bis zum frühesten Wechsel" : ""}. In diesem Zeitraum verlangen manche Banken keinen Forward-Aufschlag. Vergleichen Sie jetzt.</p>`;
  else html += `<p>Sichern lohnt sich, wenn die Zinsen in ${dativ(vorlauf)} um <strong>mehr als ${prozent(f.aufpreis)} Punkte</strong> gestiegen sind.</p>
    <p class="hinweis">Forward-Zins geschätzt ${prozent(f.zins)} %, das wären ${euro(forwardRate())} im Monat. Wie sich die Zinsen entwickeln, weiß niemand.</p>`;
  if (m > 0 && frueher) html += `<p class="hinweis">Gerechnet bis zu Ihrem frühesten Kündigungstermin, nicht bis zum Ende der Zinsbindung.</p>`;
  html += `</div>`;
  if ($("empfang").value.trim() && !empfang) html += `<h2>Früher raus</h2><div class="karte"><p>Bitte geben Sie die Auszahlung als Monat und Jahr ein, zum Beispiel 03.2017.</p></div>`;
  if (empfang) {
    if (ausstieg < m) html += `<h2>Früher raus</h2><div class="karte"><p>${ausstieg <= KUENDIGUNGSFRIST ? "Sie können mit sechs Monaten Frist kündigen" : `Sie können frühestens zum ${monat(kuendbarAb(empfang))} kündigen`}, ohne Vorfälligkeitsentschädigung (§ 489 BGB).${frueher ? "" : " Das lohnt sich meist erst, wenn der neue Zins unter Ihrem heutigen liegt."}</p><p class="hinweis">Eine neue Zinsvereinbarung nach der Auszahlung setzt die Frist neu in Gang.</p></div>`;
  }
  ziel.innerHTML = html;
  $("leiste").innerHTML = `<span>Neue Monatsrate</span><strong>${euro(neu)}</strong>`;
  $("leiste").hidden = false;
}

// Geführter Einstieg in drei Schritten. Schritt 0 zeigt alle Angaben und das Ergebnis.
const SCHRITTE = [["schuld"], ["altrate", "altzins"], ["ende"]];
let schritt = 1;
function zeigeSchritt(nr, fokus = true) {
  schritt = nr;
  $("form").dataset.schritt = nr;
  document.body.classList.toggle("gefuehrt", nr > 0);
  document.querySelectorAll(".schritt").forEach((e, i) => { e.hidden = nr > 0 && i !== nr - 1; });
  $("fortschritt").textContent = `Schritt ${nr} von ${SCHRITTE.length}`;
  $("zurueck").hidden = nr === 1;
  $("weiter").textContent = nr === SCHRITTE.length ? "Ergebnis zeigen" : "Weiter";
  if (!fokus) return;
  if (nr) return $(SCHRITTE[nr - 1][0]).focus();
  const fehlt = Object.keys(ANGABEN).find(id => !gueltig(id));
  if (fehlt) return $(fehlt).focus();
  $("ergebnis").focus({ preventScroll: true });
  $("ergebnis").scrollIntoView();
}
// Jeder Schritt ist ein Eintrag im Verlauf, damit die Zurück-Taste des Geräts zum vorigen Schritt führt.
const geheZu = nr => { history.pushState({ schritt: nr }, ""); zeigeSchritt(nr); };

$("form").addEventListener("input", e => {
  // Ein geleertes Zinsfeld bleibt beim Tippen leer, der Durchschnitt kommt erst beim Verlassen zurück.
  if (e.target.id === "neuzins") selbstGesetzt = true;
  if (ANGABEN[e.target.id] && gueltig(e.target.id)) zeigeFehler(e.target.id, false);
  setzeZins(); rechne();
});
// Die Einheit steht schon neben dem Feld, eine mitgetippte fällt beim Verlassen weg.
$("form").addEventListener("focusout", e => {
  if (e.target.inputMode === "decimal") e.target.value = ohneEinheit(e.target.value);
});
$("neuzins").addEventListener("blur", () => {
  if ($("neuzins").value.trim()) return;
  selbstGesetzt = false;
  setzeZins(); rechne();
});
$("form").addEventListener("submit", e => {
  e.preventDefault();
  if (!schritt) return;
  const felder = SCHRITTE[schritt - 1];
  for (const id of felder) zeigeFehler(id, !gueltig(id));
  const falsch = felder.find(id => !gueltig(id));
  if (falsch) $(falsch).focus();
  else geheZu(schritt === SCHRITTE.length ? 0 : schritt + 1);
});
$("zurueck").addEventListener("click", () => history.back());
$("alles").addEventListener("click", () => geheZu(0));
addEventListener("popstate", e => zeigeSchritt(e.state?.schritt ?? 1));
$("leiste").addEventListener("click", e => { e.preventDefault(); $("ergebnis").focus({ preventScroll: true }); $("ergebnis").scrollIntoView(); });
history.replaceState({ schritt: 1 }, "");
zeigeSchritt(1, false);
// Die Leiste am Handy verschwindet, solange das Ergebnis selbst zu sehen ist.
new IntersectionObserver(([e]) => $("leiste").classList.toggle("verdeckt", e.isIntersecting), { root: document, rootMargin: "0px 0px -120px 0px" }).observe($("ergebnis"));

try {
  const antwort = await fetch("daten/zinsen.json");
  if (antwort.ok) daten = await antwort.json();
} catch {}
if (daten) $("quelle").textContent = `Datenquelle: ${daten.quelle}. Abgerufen am ${new Date(daten.abgerufen).toLocaleDateString("de-DE")}.`;
setzeZins(); rechne();

if (parent !== window) new ResizeObserver(() => parent.postMessage({ typ: "bauzinsrechner:hoehe", hoehe: document.body.scrollHeight }, "*")).observe(document.body);
