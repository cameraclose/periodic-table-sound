# Periodic Table Sound

**Autore:** Alessio Guarino
**Licenza:** MIT (codice) · CC BY 4.0 (testi, documentazione e grafica originali)
**Demo:** https://cameraclose.github.io/periodic-table-sound/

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
   durata è regolabile (5, 10 o 15 secondi, oppure uguale alla lunghezza
   del loop). **Quantizza** allinea
   alla griglia 1/16, **+ Traccia** aggiunge un canale, **M**/**S** silenziano
   o isolano.
4. **Esporta**: il **Mixdown WAV** fonde tutte le tracce, il **MIDI
   multi-traccia** salva un canale per traccia. Entrambi i file contengono i
   crediti di attribuzione nei metadati.

## Demo sonora

Il pulsante **▶ Ascolta la demo** in alto a destra avvia una composizione di
**24 secondi** interamente generata dal motore di sintesi del progetto:
nessun campione, nessun file audio esterno, nessuna rete.

La traccia si chiama *Tre Strati - The Layers* ed è fatta di **tre strati
soltanto**, senza sezioni complesse e senza effetti:

- **basso**: ottave pulsanti sull'organo (Do4 e Sol4), a 120 BPM;
- **beat**: cassa, rullante e hi-hat presi dal kit di batteria;
- **melodia**: motivo sulla campana, due frasi che si alternano.

È una **traccia originale**, composta da zero per questo progetto: non
riprende né evoca brani o artisti specifici. Tutte le note stanno nella
**scala attiva** scelta dal visitatore: la partitura viene adattata alla
tonica e al modo selezionati, mantenendo il contorno melodico.

Durante la riproduzione la tavola si illumina sugli elementi che stanno
suonando e il player in basso mostra simbolo e nome dell'elemento, la
progressione dei 24 secondi, i BPM e il volume, con Play/Pausa, Stop e
Replay. **Stop** spegne tutte le voci e lascia la tavola suonabile; la demo
si interrompe anche da sola se suoni un elemento o se premi Registra.

Il pulsante crea o riprende l'AudioContext **dentro il gesto del clic**, come
chiedono i browser, e poi programma tutte le note con il clock
dell'AudioContext: nessun timer, nessuna promise, nessun effetto. Se il
browser tiene l'audio bloccato, la demo lo dice con un avviso chiaro
("Clicca per attivare l'audio") e il pulsante torna allo stato iniziale
invece di restare fermo.

## Schermi piccoli

Sotto i 700 px di larghezza la pagina mette in alto un avviso con due
scelte: **Ascolta la demo** (attiva subito l'audio e salta l'avviso) e
**Provalo comunque** (chiude l'avviso e lascia provare la tavola). La scelta
"Provalo comunque" resta memorizzata tra le visite. La tavola scorre in
orizzontale e i pulsanti restano grandi abbastanza per il tocco; la
mini-guida si apre a schermo intero e si chiude con "Salta" o con Esc.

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
    js/demo.js            partitura e controller della demo sonora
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
