# Periodic Table Sound

**Autore:** Alessio Guarino
**Licenza:** MIT (codice) · CC BY 4.0 (testi, documentazione e grafica originali)
## Contributi 

Concept, mappatura elementi → note, scale, struttura dell'interfaccia e
scelte di design: Alessio Guarino. Il codice è stato generato con
l'assistenza di MiniMax Code sulla base delle sue istruzioni.
**Demo:** (https://cameraclose.github.io/periodic-table-sound/)
La tavola periodica come strumento musicale. Ogni elemento è una nota: il
numero atomico Z decide la classe cromatica, il periodo decide l'ottava.
118 elementi, 9 timbri sintetizzati, un rack di 21 effetti, registrazione
multi-traccia, quantizzazione ed export WAV e MIDI.

## Come si usa

1. **Suona**: passa il mouse su un elemento per l'anteprima, clicca per
   fissare la nota (clicca di nuovo per spegnerla, <kbd>Esc</kbd> spegne
   tutte). Su telefono: tocca per sentire, tieni premuto per fissare.
2. **Scala e tonica**: scegli la scala (Libera, Maggiore, Minore naturale,
   Pentatonica maggiore, Pentatonica minore) e la tonica. All'avvio è attiva
   la pentatonica maggiore in Do: gli elementi fuori scala restano leggibili
   ma non suonano, così ogni combinazione suona bene. *Libera* sblocca tutte
   le note. Il pulsante **♪ Prova** ascolta la scala scelta.
3. **Basi**: arma una traccia (punto rosso), premi **Registra** e suona: il
   trasporto gira da solo e le note cadono sulla posizione che vedi. La
   durata è regolabile (Loop, 5, 10 o 15 secondi). **Quantizza** allinea
   alla griglia 1/16, **+ Traccia** aggiunge un canale, **M**/**S** silenziano
   o isolano.
4. **Esporta**: il **Mixdown WAV** fonde tutte le tracce, il **MIDI
   multi-traccia** salva un canale per traccia. Entrambi i file contengono i
   crediti di attribuzione nei metadati.

## Requisiti

Nessuna installazione, nessuna dipendenza, nessuna richiesta di rete: è un
sito statico che funziona anche offline. Serve un browser con Web Audio API
(Chrome, Edge, Firefox, Safari, incluse le versioni mobili). Il primo tocco
o click attiva l'AudioContext, come richiesto dai browser.

## Struttura del progetto

    index.html            struttura della pagina, metadati e JSON-LD
    css/style.css         stile dell'interfaccia
    css/fonts.css         dichiarazioni @font-face dei font locali
    fonts/                file .woff2 serviti dal progetto stesso
    fonts/LICENSES/       testi completi delle licenze dei font
    js/data.js            dati dei 118 elementi e palette delle famiglie
    js/audio.js           motore di sintesi Web Audio
    js/effects.js         implementazione DSP del rack di effetti
    js/fx-spec.js         specifica degli effetti
    js/app.js             interfaccia, trasporto, registrazione, export
    LICENSE               licenza MIT del codice
    THIRD_PARTY.md        audit dei contenuti di terze parti

## Licenza

Il codice (HTML, CSS, JavaScript) è rilasciato sotto licenza **MIT**.
I testi, la documentazione e la grafica originali sono rilasciati sotto
**CC BY 4.0** con attribuzione ad Alessio Guarino.

> Se usi o modifichi questo progetto, mantieni l'avviso di copyright
> e cita Alessio Guarino come autore originale.

I font sono di terze parti e restano sotto le rispettive licenze (OFL 1.1 e
Apache 2.0): vedi [THIRD_PARTY.md](THIRD_PARTY.md) e la cartella
`fonts/LICENSES/`.

## Crediti

Progettato e scritto da Alessio Guarino. Creato con MiniMax Code.
