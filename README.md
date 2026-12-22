# Was kostet mich die Anschlussfinanzierung?

Vier Angaben, sofort die neue Monatsrate. Statische Seite in `docs/`, alle Eingaben bleiben im Browser.

## Daten
| Quelle | Rolle | Stand | Zulässiges Alter |
|---|---|---|---|
| Deutsche Bundesbank, MFI-Zinsstatistik (Effektivzins Neugeschäft Wohnungsbaukredite) | Hauptdaten | in `docs/daten/zinsen.json` | 6 Monate |
| § 489 BGB; Forward-Aufschlag laut Baufi24 (16.12.2026) | Ergänzung | 12/2026 | 2 Jahre |

GitHub Actions prüft täglich auf neue Werte. Nutzungsbedingungen der Bundesbank vor einer Veröffentlichung prüfen.

## Befehle
`npm test`, `npm run daten`, Vorschau mit `python3 -m http.server -d docs`.

## Grenzen
Schätzung ohne Gebühren und Sondertilgungen. Der Effektivzins wird wie ein Sollzins verrechnet.

## Offen vor einer Veröffentlichung
- Automatische Browsertests (Barrierefreiheit, WebKit) in den Ablauf aufnehmen
- Forward-Aufschlag an einer zweiten Quelle prüfen
