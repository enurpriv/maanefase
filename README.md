# Månefase

**Adresse:** https://enurpriv.github.io/maanefase/  
**Delekopi:** https://maanefase.enurr.workers.dev (oppdateres automatisk)  
**Versjon:** 2.1

## Hva programmet gjør
En nettside (som kan installeres som app på mobilen) som viser:
- månefasen i dag, og dager til og siden fullmåne, med fullmåneperiode du velger selv
- når månen og sola står opp og går ned, og hvor lang dagen er
- månekalender og de neste fullmånene
- lufttrykk med varsel ved raske endringer (værdata fra Open-Meteo)
- en kalenderfil med fullmåner som kan legges inn i Google Kalender
- **Norsk og svensk:** flaggene øverst bytter språk, også datoer og kalenderfilen, og valget huskes. Adressen med `#sv` eller `#no` bakerst åpner rett på språket.
- **Hjelp (gul «?» øverst til høyre):** faner med Kom i gang, Månen, Sol og dagslys, Vær og lufttrykk, Kalender, Steder, Tips, Personvern, Hvem står bak?. Nederst står «Et Enur-program · versjon 1.7 · Vær hentet …» med tidspunktet for siste henting av værdata.
- **💬 Gi tilbakemelding** nederst i «?»-vinduet: feil, forslag, ros eller annet, med frivillig e-post. Sendes til en egen mottaker og blir en sak i et privat repo. Stedet ditt følger ikke med.

Standardsted er Oslo (også i delekopien). Andre steder kan velges, søkes opp, eller finnes med «Finn meg».

## Filer
| Fil | Hva den er |
| --- | --- |
| `index.html` | Selve programmet. Versjonen står i konstanten `VERSJON`, standardstedet i `STANDARDSTED`. |
| `sprak.js` | Den svenske teksten og språkvalget. Ny norsk tekst må også inn her |
| `verktoy/sprak-test.js` | Prøver begge språk i en nettleser |
| `verktoy/enfil.py` | Samler programmet i én fil til den private prøvesiden |
| `manifest.json`, `icon-192.png`, `icon-512.png`, `sw.js` | Gjør at siden kan installeres som app med måneikon |
| `.github/workflows/del-cloudflare.yml` | Legger en ren kopi (uten README og GitHub-spor) ut på Cloudflare hver gang appen endres |
| `dmserif.woff2`, `inter.woff2` | Skrifttypene DM Serif Display og Inter, se `skrifttyper-lisens.txt` |

## Status
Versjon 2.1 (2.1.2027): lysegrønn knapp «Flere programmer i Enurs verksted» nederst under «?», synlig på alle faner.

Versjon 2.0 (2.1.2027): hele programmet på norsk og svensk. Værruten går over to linjer på mobil, så teksten får plass.

Versjon 1.8 (2.1.2027): hjelpevinduet er bredere på PC, og fanene går over flere linjer, så alle er synlige på både PC og mobil.

Versjon 1.7 (30.12.2026): ny hjelpefane «Hvem står bak?», med lenke til Enurs verksted.

Versjon 1.6 (30.12.2026): «Hvem har laget dette?» nederst i hjelpefanen «Personvern».

Versjon 1.5 (29.12.2026): 👍 tommel opp ved siden av tilbakemeldingsknappen under «?». Bare programnavnet sendes, og nettleseren husker at den er gitt.

I bruk, installert som app på Samsung Fold. Laget 7.12.2026. Sol opp/ned lagt til 24.12.2026. Versjon 1.0 (25.12.2026): hjelpevindu med signatur, versjonsnummer og automatisk delekopi på Cloudflare. Versjon 1.1 (25.12.2026): viser når vær og lufttrykk sist ble hentet. Versjon 1.3 (27.12.2026): knapp for tilbakemelding og hjelpefane «Personvern». Versjonsnummeret økes ved hver endring.

Del av Runes programsamling – se startsiden https://enurpriv.github.io

Versjon 1.4 (28.12.2026): standardsted er Oslo i stedet for Moss, og skrifttypene ligger nå sammen med programmet, så ingenting hentes fra Google.

## Besøkstelling (fra versjon 1.2)
Bare delekopien teller besøk, med Cloudflare Web Analytics (sidevisninger, land og type enhet, ikke hvem).
Jobben `.github/workflows/del-cloudflare.yml` setter inn kodelinjen og et avsnitt under «Personvern» i hjelpen der `index.html` har merkene `telling-hjelp` og `telling-kode`.
Adressen på GitHub teller ingenting. Tom `TELLEKODE` i jobben slår tellingen av.
