/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* fx-spec.js - specifica degli effetti (categorie, effetti, parametri) */
var FX_SPEC = {
  "categories": [
    { "id": "modulation", "name": "Modulazione" },
    { "id": "space", "name": "Spazio" },
    { "id": "dynamics", "name": "Dinamica ed EQ" },
    { "id": "distortion", "name": "Distorsione" },
    { "id": "synth", "name": "Synth e tastiera" }
  ],
  "effects": [
    {
      "id": "chorus",
      "name": "Chorus",
      "category": "modulation",
      "description": "Duplica il suono con una leggera variazione di intonazione per un effetto piu ampio.",
      "params": [
        { "id": "rate", "name": "Rate", "unit": "Hz", "min": 0.1, "max": 10, "default": 1.5 },
        { "id": "depth", "name": "Depth", "unit": "%", "min": 0, "max": 100, "default": 50 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 50 }
      ]
    },
    {
      "id": "flanger",
      "name": "Flanger",
      "category": "modulation",
      "description": "Ritardo breve modulato con feedback, effetto a getto.",
      "params": [
        { "id": "rate", "name": "Rate", "unit": "Hz", "min": 0.05, "max": 5, "default": 0.5 },
        { "id": "depth", "name": "Depth", "unit": "%", "min": 0, "max": 100, "default": 60 },
        { "id": "feedback", "name": "Feedback", "unit": "%", "min": 0, "max": 95, "default": 40 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 50 }
      ]
    },
    {
      "id": "phaser",
      "name": "Phaser",
      "category": "modulation",
      "description": "Sfasamento del segnale che crea un movimento vorticoso.",
      "params": [
        { "id": "rate", "name": "Rate", "unit": "Hz", "min": 0.05, "max": 8, "default": 0.8 },
        { "id": "depth", "name": "Depth", "unit": "%", "min": 0, "max": 100, "default": 70 },
        { "id": "stages", "name": "Stages", "unit": "", "min": 2, "max": 12, "default": 4 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 50 }
      ]
    },
    {
      "id": "tremolo",
      "name": "Tremolo",
      "category": "modulation",
      "description": "Varia ciclicamente il volume.",
      "params": [
        { "id": "rate", "name": "Rate", "unit": "Hz", "min": 0.1, "max": 20, "default": 5 },
        { "id": "depth", "name": "Depth", "unit": "%", "min": 0, "max": 100, "default": 50 }
      ]
    },
    {
      "id": "vibrato",
      "name": "Vibrato",
      "category": "modulation",
      "description": "Varia ciclicamente l'intonazione.",
      "params": [
        { "id": "rate", "name": "Rate", "unit": "Hz", "min": 0.1, "max": 12, "default": 5 },
        { "id": "depth", "name": "Depth", "unit": "cent", "min": 0, "max": 100, "default": 20 }
      ]
    },
    {
      "id": "rotary",
      "name": "Rotary (Leslie)",
      "category": "modulation",
      "description": "Simula l'altoparlante rotante dell'organo Hammond.",
      "params": [
        { "id": "speed", "name": "Speed", "unit": "", "options": ["slow", "fast"], "default": "slow" },
        { "id": "drive", "name": "Drive", "unit": "%", "min": 0, "max": 100, "default": 30 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 100 }
      ]
    },
    {
      "id": "reverb",
      "name": "Riverbero",
      "category": "space",
      "description": "Simula l'acustica di un ambiente.",
      "params": [
        { "id": "type", "name": "Tipo", "unit": "", "options": ["room", "hall", "church", "plate", "spring"], "default": "hall" },
        { "id": "decay", "name": "Decay", "unit": "s", "min": 0.1, "max": 10, "default": 2.5 },
        { "id": "predelay", "name": "Pre-delay", "unit": "ms", "min": 0, "max": 200, "default": 20 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 30 }
      ]
    },
    {
      "id": "delay",
      "name": "Delay",
      "category": "space",
      "description": "Ripete il suono con un ritardo e un numero di ripetizioni regolabili.",
      "params": [
        { "id": "time", "name": "Time", "unit": "ms", "min": 1, "max": 2000, "default": 350 },
        { "id": "feedback", "name": "Feedback", "unit": "%", "min": 0, "max": 95, "default": 35 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 30 }
      ]
    },
    {
      "id": "compressor",
      "name": "Compressore",
      "category": "dynamics",
      "description": "Riduce le differenze di volume tra note forti e piano.",
      "params": [
        { "id": "threshold", "name": "Threshold", "unit": "dB", "min": -60, "max": 0, "default": -24 },
        { "id": "ratio", "name": "Ratio", "unit": ":1", "min": 1, "max": 20, "default": 4 },
        { "id": "attack", "name": "Attack", "unit": "ms", "min": 0, "max": 200, "default": 10 },
        { "id": "release", "name": "Release", "unit": "ms", "min": 10, "max": 1000, "default": 150 },
        { "id": "makeup", "name": "Makeup gain", "unit": "dB", "min": 0, "max": 24, "default": 0 }
      ]
    },
    {
      "id": "eq",
      "name": "Equalizzatore",
      "category": "dynamics",
      "description": "Regola basse, medie e acute.",
      "params": [
        { "id": "low", "name": "Low", "unit": "dB", "min": -12, "max": 12, "default": 0 },
        { "id": "mid", "name": "Mid", "unit": "dB", "min": -12, "max": 12, "default": 0 },
        { "id": "midFreq", "name": "Mid freq", "unit": "Hz", "min": 200, "max": 5000, "default": 1000 },
        { "id": "high", "name": "High", "unit": "dB", "min": -12, "max": 12, "default": 0 }
      ]
    },
    {
      "id": "limiter",
      "name": "Limiter",
      "category": "dynamics",
      "description": "Impedisce al segnale di superare una soglia massima.",
      "params": [
        { "id": "ceiling", "name": "Ceiling", "unit": "dB", "min": -12, "max": 0, "default": -1 },
        { "id": "release", "name": "Release", "unit": "ms", "min": 10, "max": 500, "default": 100 }
      ]
    },
    {
      "id": "noisegate",
      "name": "Noise gate",
      "category": "dynamics",
      "description": "Silenzia il segnale sotto una certa soglia per eliminare i rumori.",
      "params": [
        { "id": "threshold", "name": "Threshold", "unit": "dB", "min": -80, "max": 0, "default": -50 },
        { "id": "release", "name": "Release", "unit": "ms", "min": 10, "max": 1000, "default": 100 }
      ]
    },
    {
      "id": "overdrive",
      "name": "Overdrive",
      "category": "distortion",
      "description": "Saturazione morbida, aggiunge calore e grinta.",
      "params": [
        { "id": "drive", "name": "Drive", "unit": "%", "min": 0, "max": 100, "default": 40 },
        { "id": "tone", "name": "Tone", "unit": "%", "min": 0, "max": 100, "default": 50 },
        { "id": "level", "name": "Level", "unit": "%", "min": 0, "max": 100, "default": 70 }
      ]
    },
    {
      "id": "distortion",
      "name": "Distorsione",
      "category": "distortion",
      "description": "Saturazione intensa con taglio dei picchi.",
      "params": [
        { "id": "drive", "name": "Drive", "unit": "%", "min": 0, "max": 100, "default": 60 },
        { "id": "tone", "name": "Tone", "unit": "%", "min": 0, "max": 100, "default": 50 },
        { "id": "level", "name": "Level", "unit": "%", "min": 0, "max": 100, "default": 60 }
      ]
    },
    {
      "id": "bitcrusher",
      "name": "Bitcrusher",
      "category": "distortion",
      "description": "Riduce risoluzione e frequenza di campionamento per un suono lo-fi.",
      "params": [
        { "id": "bits", "name": "Bit depth", "unit": "bit", "min": 1, "max": 16, "default": 8 },
        { "id": "sampleRate", "name": "Sample rate", "unit": "Hz", "min": 1000, "max": 44100, "default": 12000 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 100 }
      ]
    },
    {
      "id": "arpeggiator",
      "name": "Arpeggiatore",
      "category": "synth",
      "description": "Suona automaticamente le note di un accordo in sequenza.",
      "params": [
        { "id": "pattern", "name": "Pattern", "unit": "", "options": ["up", "down", "updown", "random"], "default": "up" },
        { "id": "tempo", "name": "Tempo", "unit": "BPM", "min": 40, "max": 240, "default": 120 },
        { "id": "division", "name": "Divisione", "unit": "", "options": ["1/4", "1/8", "1/16", "1/32"], "default": "1/8" },
        { "id": "octaves", "name": "Ottave", "unit": "", "min": 1, "max": 4, "default": 1 },
        { "id": "gate", "name": "Gate", "unit": "%", "min": 10, "max": 100, "default": 80 }
      ]
    },
    {
      "id": "filter",
      "name": "Filtro",
      "category": "synth",
      "description": "Modella il timbro eliminando frequenze alte o basse.",
      "params": [
        { "id": "type", "name": "Tipo", "unit": "", "options": ["lowpass", "highpass", "bandpass", "notch"], "default": "lowpass" },
        { "id": "cutoff", "name": "Cutoff", "unit": "Hz", "min": 20, "max": 20000, "default": 5000 },
        { "id": "resonance", "name": "Resonance", "unit": "Q", "min": 0.1, "max": 20, "default": 1 }
      ]
    },
    {
      "id": "vocoder",
      "name": "Vocoder",
      "category": "synth",
      "description": "Fa parlare il synth modulando il suono con la voce.",
      "params": [
        { "id": "bands", "name": "Bande", "unit": "", "min": 4, "max": 32, "default": 16 },
        { "id": "mix", "name": "Mix", "unit": "%", "min": 0, "max": 100, "default": 100 }
      ]
    },
    {
      "id": "pitchbend",
      "name": "Pitch bend",
      "category": "synth",
      "description": "Varia l'intonazione in tempo reale (ruota o joystick).",
      "params": [
        { "id": "range", "name": "Range", "unit": "semitoni", "min": 1, "max": 12, "default": 2 }
      ]
    },
    {
      "id": "modwheel",
      "name": "Modulation wheel",
      "category": "synth",
      "description": "Controlla in tempo reale la profondita di un effetto assegnato (es. vibrato).",
      "params": [
        { "id": "amount", "name": "Amount", "unit": "%", "min": 0, "max": 100, "default": 0 },
        { "id": "target", "name": "Destinazione", "unit": "", "options": ["vibrato", "filter", "tremolo"], "default": "vibrato" }
      ]
    },
    {
      "id": "layersplit",
      "name": "Layer / Split",
      "category": "synth",
      "description": "Sovrappone due suoni (layer) o divide la tastiera in zone (split).",
      "params": [
        { "id": "mode", "name": "Modalita", "unit": "", "options": ["single", "layer", "split"], "default": "single" },
        { "id": "splitPoint", "name": "Punto di split", "unit": "nota MIDI", "min": 0, "max": 127, "default": 60 },
        { "id": "balance", "name": "Bilanciamento", "unit": "%", "min": 0, "max": 100, "default": 50 }
      ]
    }
  ]
};
