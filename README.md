# Was kostet mich die Anschlussfinanzierung?

Vier Angaben in drei Schritten (oder alle auf einmal), dann die neue Monatsrate mit allen Angaben auf einer Seite. Statische Seite in `docs/`, alle Eingaben bleiben im Browser.

## Daten
| Quelle | Rolle | Stand | Zulässiges Alter |
|---|---|---|---|
| Deutsche Bundesbank, MFI-Zinsstatistik (Effektivzins Neugeschäft Wohnungsbaukredite) | Hauptdaten | in `docs/daten/zinsen.json` | 6 Monate |
| § 489 BGB; Forward-Aufschlag laut Baufi24 (16.12.2026) | Ergänzung | 12/2026 | 2 Jahre |

Neue Werte holt GitHub Actions bei einer Veröffentlichung oder einem Start von Hand, der tägliche Lauf ist abgeschaltet. Weiterverwendung laut [Regelung für ESZB-Statistiken](https://www.bundesbank.de/de/startseite/benutzerhinweise/nutzungsbedingungen-regelung-fuer-die-weiterverwendung-von-eszb-statistiken-613500) kostenlos, mit Quellenangabe und ohne Veränderung der Werte (geprüft 22.12.2026).

## Befehle
`npm test`, `npm run daten`, Vorschau mit `python3 -m http.server -d docs`.

## Grenzen
Schätzung ohne Gebühren und Sondertilgungen. Der Effektivzins wird wie ein Sollzins verrechnet.

## Offen
- Automatische Browsertests in den Ablauf aufnehmen (Barrierefreiheit von Hand geprüft, Safari noch nicht)
- Forward-Aufschlag an einer zweiten Quelle prüfen
