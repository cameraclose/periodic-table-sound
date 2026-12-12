# Audit dei contenuti di terze parti — Periodic Table Sound

Autore del progetto: **Alessio Guarino**. Licenza del codice: MIT.
Data dell'audit: 12 dicembre 2026 (aggiornata lo stesso giorno dopo la
riscrittura della demo sonora).

Obiettivo: verificare che il progetto non incorpori contenuti di terze parti
protetti da licenze incompatibili con MIT, che non usi marchi altrui e che
non dipenda da servizi esterni.

## 1. Librerie JavaScript e CSS

**Nessuna.** Tutto il codice è JavaScript e CSS originali scritti per questo
progetto, senza alcuna dipendenza.

| Libreria | Versione | Licenza | Link |
|---|---|---|---|
| _(nessuna)_ | — | — | — |

Il progetto non usa npm, bundler, framework, polyfill o librerie di terze
parti. L'`AudioContext`, il `Blob`, il `DataView` e le API del DOM sono
API standard del browser.

**Compatibilità con MIT**: non ci sono licenze copyleft (GPL, AGPL, CC BY-SA)
o altri obblighi da valutare. Nessuna alternativa da proporre.

## 2. Font

Quattro famiglie tipografiche, tutte open source, ospitate **in locale**
nella cartella `fonts/` (file `.woff2`, sottoinsiemi latin e latin-ext).
Prima dell'audit i font arrivavano da `fonts.googleapis.com`; ora il sito non
effettua alcuna richiesta verso servizi esterni.

| Font | Versione | Licenza | Link | File locali |
|---|---|---|---|---|
| Inter | v21 | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Inter | `fonts/inter-*.woff2` |
| Playfair Display | v40 | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Playfair+Display | `fonts/playfair-display-*.woff2` |
| Space Grotesk | v22 | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Space+Grotesk | `fonts/space-grotesk-*.woff2` |
| Special Elite | v20 | Apache License 2.0 | https://fonts.google.com/specimen/Special+Elite | `fonts/special-elite-*.woff2` |

Testi completi delle licenze in `fonts/LICENSES/`:

- `Inter-OFL-1.1.txt` — Copyright 2020 The Inter Project Authors
- `PlayfairDisplay-OFL-1.1.txt` — Copyright 2017 The Playfair Display Project Authors
- `SpaceGrotesk-OFL-1.1.txt` — Copyright 2020 The Space Grotesk Project Authors
- `SpecialElite-Apache-2.0.txt` — Apache License 2.0

**Obblighi**: la OFL 1.1 impone di conservare i file di licenza e di non
usare i nomi delle famiglie come marchi; il progetto li include nella
cartella `fonts/LICENSES/` e non usa i nomi dei font in modo esclusivo. La
Apache 2.0 richiede di conservare la licenza e le dichiarazioni di
copyright: anche in questo caso il testo è incluso. **Nessun obbligo di
copyleft**: nessuno dei quattro font è incompatibile con MIT.

Nessun font è di sistema: tutti sono scaricati e serviti localmente, quindi
l'aspetto è identico per tutti e il sito funziona offline.

## 3. Suoni

**Tutti i suoni sono sintetizzati con la Web Audio API.** Non esistono campioni
audio, loop registrati, wavetable o file sonori di terze parti nel repository.

| Sorgente | Implementazione | Campioni esterni |
|---|---|---|
| Flauto, chitarra, piano, marimba, campana, laser, organo, tastiera | oscillatori, inviluppi e filtri generati in `js/audio.js` | nessuno |
| Batteria elettronica (kit) | sintesi di cassa, tom, rullante, clap, hi-hat, crash, ride e rimshot in `js/audio.js` | nessuno |
| Click del metronomo | oscillatore quadrato con inviluppo in `js/audio.js` | nessuno |
| Rumore (hi-hat, clap) | buffer di rumore generato a runtime con `Math.random()` | nessuno |

Verifiche fatte sul sorgente: nessun `fetch`, `XMLHttpRequest`,
`decodeAudioData`, `new Audio()` o riferimento a file `.wmp3`, `.ogg`,
`.wav`, `.m4a`. L'unico riferimento a un file `.wav` è il nome del file
**prodotto** dall'export (`periodic-table-sound-mixdown.wav`).

### La traccia della demo

La composizione di 24 secondi che si avvia con il pulsante **▶ Ascolta la
demo** (*Tre Strati - The Layers*) è **originale**: è stata **composta da
zero** per questo progetto, a tre strati (basso pulsante sull'organo, beat
con il kit di batteria, motivo sulla campana), senza effetti, e non riprende
né evoca brani o artisti specifici. Tutti i suoni sono **sintetizzati con la
Web Audio API** (oscillatori, filtri e inviluppi in `js/audio.js`): nessun
campione, nessuna registrazione, nessun file audio. Il rack DSP di
`js/effects.js` resta a disposizione della tavola, ma la demo non lo usa.

La partitura è scritta in termini di numeri atomici, quindi la luce sulla
tavola indica sempre l'elemento che suona davvero, e viene adattata alla
**scala attiva** scelta dal visitatore (tonica e modo), così la traccia resta
sempre nella tonalità scelta.

## 4. Marchi

**"Pantone" è un marchio registrato** e il progetto non lo usa più.

Prima dell'audit la scala colori era chiamata "Scala Pantone", ogni famiglia
chimica aveva un codice Pantone (186 C, 2935 C, 340 C, …) e un nome di
colore Pantone ("Carmine", "Cerulean", "Teal", …). Sono state fatte queste
modifiche:

- la scala si chiama ora **"Palette famiglie chimiche"** e il pulsante di
  modalità colore **"Famiglie"**;
- i codici Pantone sono stati sostituiti da codici interni originali
  (`CH-01` … `CH-10`) e i nomi Pantone da nomi di colore in italiano
  ("Rosso mattone", "Blu acciaio", …);
- i valori RGB dei colori sono stati **sostituiti con una palette originale**
  (scelta per questo progetto), diversa dai valori RGB pubblicati per le
  tinte Pantone;
- il testo "Come funziona" e i commenti del codice non citano più Pantone.

Non è rimasto alcun riferimento a Pantone nel codice, nei testi o nel CSS.

Altri marchi verificati: nessun logo, nessun nome di prodotto, nessun
riferimento a enti, università o aziende. "Periodic Table Sound" è il titolo
originale del progetto.

## 5. Testi e dati

- **Dati fattuali**: nomi, simboli, numeri atomici, masse atomiche, gruppi,
  periodi e categorie chimiche dei 118 elementi sono dati oggettivi di
  pubblico dominio e non costituiscono opera protetta. Sono stati verificati
  a campione contro valori noti (H=1,008; He=4,0026; C=12,011; U=238,029;
  Og=294).
- **Testi originali**: le descrizioni dell'interfaccia, la mini-guida, i
  commenti nel codice e la documentazione sono stati scritti per questo
  progetto. Nessuna descrizione di elemento, nessuna voce enciclopedica e
  nessun periodo storico è stato ripreso da Wikipedia o da altre fonti
  enciclopediche (che avrebbero introdotto un rischio CC BY-SA).
- **Nomi delle famiglie chimiche** ("metalli alcalini", "alcalino-terrosi",
  "metalloidi", "alogeni", "gas nobili", …) sono terminologia tecnica
  generica della chimica, non una scelta lessicale espressiva.
- I nomi delle note ("Do", "Re", "Mi", …) sono la solfeggia italiana
  tradizionale, d'uso pubblico.

## 6. Immagini, icone ed emoji

- **Nessuna immagine raster**: il progetto non contiene PNG, JPG, SVG
  esterni, sprite o favicon pre-costruite.
- **Icone**: i simboli delle icone sono caratteri Unicode tipografici
  standard (punti, quadrati, triangoli, note, frecce, simbolo di cancella)
  scritti come entità HTML e resi dal font di sistema: non sono immagini e
  non provengono da set di icone di terze parti.
- **Grafica originale**: il logo dell'atomo in alto a sinistra e l'icona
  grande sulla lastra sono SVG inline composti da ellissi e cerchi, scritti a
  mano per questo progetto (geometria elementare, nessun tracciato importato).
- **Nessuna emoji**: i caratteri non ASCII presenti sono la lineetta (—), il
  punto medio (·), la è e i simboli Unicode sopra elencati.

## 7. Script esterni, CDN, tracker e analytics

| Risorsa esterna | Prima | Ora |
|---|---|---|
| `fonts.googleapis.com` (CSS dei font) | sì | **rimossa**, font serviti in locale |
| `fonts.gstatic.com` (file woff2) | sì (via CDN) | **rimossa**, file in `fonts/` |
| Script, tracker, analytics nel codice | nessuno | nessuno |

Il **codice del progetto** non carica alcun JavaScript esterno, non usa cookie,
non contiene pixel di tracking e non invia dati a servizi terzi: eseguendo il
sito in locale, tutte le richieste di rete sono locali.

**Nota sulla versione ospitata**: la piattaforma di hosting che pubblica questa
demo (un servizio di MiniMax Code) inietta di sua iniziativa una richiesta di
conteggio delle page view (agent.minimax.io/.../website-traffic/page-views)
nella pagina servita. Non fa parte del sorgente del progetto, non e' controllabile
dal codice e si disattiva dalle impostazioni della piattaforma di hosting.
Chi ospita il progetto altrove (GitHub Pages, un proprio server, Netlify)
non ha quel beacon.

## 8. Riepilogo dei rischi e delle soluzioni

| # | Rischio | Livello | Soluzione applicata |
|---|---|---|---|
| 1 | Uso del marchio "Pantone" (codici e nomi) | **alto** | Rinominata la scala in "Palette famiglie chimiche", codici interni originali, palette RGB originale, testo e codice ripuliti |
| 2 | Font serviti da CDN esterno (dipendenza e richieste a terzi) | medio | Font scaricati e serviti in locale, licenze incluse, nessuna richiesta esterna |
| 3 | Possibile riutilizzo di testi da fonti enciclopediche | medio | Testi riscritti originali; i dati rimanenti sono fattuali e di pubblico dominio |
| 4 | Nessuna licenza nel repository | medio | Aggiunti `LICENSE` (MIT), intestazioni nei file, link nel footer, meta tag e JSON-LD |
| 5 | Assenza di crediti nelle esportazioni | basso | Metadati MIDI (copyright + testo) e chunk WAV LIST/INFO (titolo, autore, copyright, commento) |
| 6 | Nessun manifesto delle terze parti | basso | Creato questo file `THIRD_PARTY.md` |
| 7 | Demo che richiamano brani o artisti noti | basso | La traccia della demo è originale, composta a tre strati senza riferimenti a brani o artisti e senza effetti; nessun campione registrato |

## 9. Verifiche eseguite e non eseguite

Eseguite: ricerca in tutti i file del progetto di `Pantone`, `fetch`,
`decodeAudioData`, `XMLHttpRequest`, URL esterni, file audio e caratteri non
ASCII; controllo delle licenze dei quattro font sui repository ufficiali
`google/fonts`; confronto dei valori RGB con le tinte Pantone pubblicate;
lettura dei termini di servizio MiniMax Code.

Non eseguite: un confronto testuale esaustivo frase per frase con le
voci di Wikipedia (i testi sono originali, ma un revisore umano può
confermarlo); una verifica legale della compatibilità fra MIT e CC BY 4.0 per
la distribuzione congiunta di codice e documentazione.
