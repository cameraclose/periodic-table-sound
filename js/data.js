/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* data.js - Tavola periodica completa e mappatura musicale
   Mappatura: classe cromatica = numero atomico (Z), ottava = periodo.
   H (Z=1) -> Do, He (Z=2) -> Do#, Li (Z=3) -> Re ... Z=13 -> Do dell'ottava successiva.
   Il la di C4 = MIDI 60 coincide con l'elemento a periodo 4 e classe Do. */

var NOTE_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

/* Palette delle famiglie chimiche: colori e codici originali scelti per
   questo progetto. Nessun codice o nome di un sistema di colori registrato.
   "code" e' il codice interno della famiglia (CH-xx), "hue" il nome del
   colore, entrambi di fantasia. */
var CATEGORIES = {
  'alcalino':          { label: 'Metalli alcalini',       color: '#C0392B', code: 'CH-01', hue: 'Rosso mattone' },
  'alcalino-terroso':  { label: 'Alcalino-terrosi',        color: '#E08A1E', code: 'CH-02', hue: 'Arancio terra' },
  'transizione':       { label: 'Metalli di transizione', color: '#2E6FB7', code: 'CH-03', hue: 'Blu acciaio' },
  'post-transizione':  { label: 'Post-transizione',       color: '#22A7C4', code: 'CH-04', hue: 'Ciano' },
  'metalloidi':        { label: 'Metalloidi',             color: '#1B9C8F', code: 'CH-05', hue: 'Verde-acqua' },
  'nonmetallo':        { label: 'Non metalli',            color: '#7CB518', code: 'CH-06', hue: 'Verde lime' },
  'alogeno':           { label: 'Alogeni',                color: '#F2C200', code: 'CH-07', hue: 'Giallo' },
  'nobile':            { label: 'Gas nobili',             color: '#6C4FA1', code: 'CH-08', hue: 'Viola' },
  'lantanide':         { label: 'Lantanidi',              color: '#E2714A', code: 'CH-09', hue: 'Corallo' },
  'attinide':          { label: 'Attinidi',               color: '#8C2F52', code: 'CH-10', hue: 'Bordeaux' }
};

/* z, simbolo, nome, massa, categoria, gruppo, periodo, blocco ('' = tavola principale, 'f' = serie f) */
var ELEMENTS_RAW = [
  [1,  'H',  'Idrogeno',    '1.008',    'nonmetallo',       1,  1, ''],
  [2,  'He', 'Elio',        '4.0026',   'nobile',           18, 1, ''],
  [3,  'Li', 'Litio',       '6.94',     'alcalino',         1,  2, ''],
  [4,  'Be', 'Berillio',    '9.0122',   'alcalino-terroso', 2,  2, ''],
  [5,  'B',  'Boro',        '10.81',    'metalloidi',       13, 2, ''],
  [6,  'C',  'Carbonio',    '12.011',   'nonmetallo',       14, 2, ''],
  [7,  'N',  'Azoto',       '14.007',   'nonmetallo',       15, 2, ''],
  [8,  'O',  'Ossigeno',    '15.999',   'nonmetallo',       16, 2, ''],
  [9,  'F',  'Fluoro',      '18.998',   'alogeno',          17, 2, ''],
  [10, 'Ne', 'Neon',        '20.180',   'nobile',           18, 2, ''],
  [11, 'Na', 'Sodio',       '22.990',   'alcalino',         1,  3, ''],
  [12, 'Mg', 'Magnesio',    '24.305',   'alcalino-terroso', 2,  3, ''],
  [13, 'Al', 'Alluminio',   '26.982',   'post-transizione', 13, 3, ''],
  [14, 'Si', 'Silicio',     '28.085',   'metalloidi',       14, 3, ''],
  [15, 'P',  'Fosforo',     '30.974',   'nonmetallo',       15, 3, ''],
  [16, 'S',  'Zolfo',       '32.06',    'nonmetallo',       16, 3, ''],
  [17, 'Cl', 'Cloro',       '35.45',    'alogeno',          17, 3, ''],
  [18, 'Ar', 'Argon',       '39.948',   'nobile',           18, 3, ''],
  [19, 'K',  'Potassio',    '39.098',   'alcalino',         1,  4, ''],
  [20, 'Ca', 'Calcio',      '40.078',   'alcalino-terroso', 2,  4, ''],
  [21, 'Sc', 'Scandio',     '44.956',   'transizione',      3,  4, ''],
  [22, 'Ti', 'Titanio',     '47.867',   'transizione',      4,  4, ''],
  [23, 'V',  'Vanadio',     '50.942',   'transizione',      5,  4, ''],
  [24, 'Cr', 'Cromo',       '51.996',   'transizione',      6,  4, ''],
  [25, 'Mn', 'Manganese',   '54.938',   'transizione',      7,  4, ''],
  [26, 'Fe', 'Ferro',       '55.845',   'transizione',      8,  4, ''],
  [27, 'Co', 'Cobalto',     '58.933',   'transizione',      9,  4, ''],
  [28, 'Ni', 'Nichel',      '58.693',   'transizione',      10, 4, ''],
  [29, 'Cu', 'Rame',        '63.546',   'transizione',      11, 4, ''],
  [30, 'Zn', 'Zinco',       '65.38',    'transizione',      12, 4, ''],
  [31, 'Ga', 'Gallio',      '69.723',   'post-transizione', 13, 4, ''],
  [32, 'Ge', 'Germanio',    '72.630',   'metalloidi',       14, 4, ''],
  [33, 'As', 'Arsenico',    '74.922',   'metalloidi',       15, 4, ''],
  [34, 'Se', 'Selenio',     '78.971',   'nonmetallo',       16, 4, ''],
  [35, 'Br', 'Bromo',       '79.904',   'alogeno',          17, 4, ''],
  [36, 'Kr', 'Kripton',     '83.798',   'nobile',           18, 4, ''],
  [37, 'Rb', 'Rubidio',     '85.468',   'alcalino',         1,  5, ''],
  [38, 'Sr', 'Stronzio',    '87.62',    'alcalino-terroso', 2,  5, ''],
  [39, 'Y',  'Ittrio',      '88.906',   'transizione',      3,  5, ''],
  [40, 'Zr', 'Zirconio',    '91.224',   'transizione',      4,  5, ''],
  [41, 'Nb', 'Niobio',      '92.906',   'transizione',      5,  5, ''],
  [42, 'Mo', 'Molibdeno',   '95.95',    'transizione',      6,  5, ''],
  [43, 'Tc', 'Tecnetio',    '98',       'transizione',      7,  5, ''],
  [44, 'Ru', 'Rutenio',     '101.07',   'transizione',      8,  5, ''],
  [45, 'Rh', 'Rodio',       '102.906',  'transizione',      9,  5, ''],
  [46, 'Pd', 'Palladio',    '106.42',   'transizione',      10, 5, ''],
  [47, 'Ag', 'Argento',     '107.868',  'transizione',      11, 5, ''],
  [48, 'Cd', 'Cadmio',      '112.414',  'transizione',      12, 5, ''],
  [49, 'In', 'Indio',       '114.818',  'post-transizione', 13, 5, ''],
  [50, 'Sn', 'Stagno',      '118.710',  'post-transizione', 14, 5, ''],
  [51, 'Sb', 'Antimonio',   '121.760',  'metalloidi',       15, 5, ''],
  [52, 'Te', 'Tellurio',    '127.60',   'metalloidi',       16, 5, ''],
  [53, 'I',  'Iodio',       '126.904',  'alogeno',          17, 5, ''],
  [54, 'Xe', 'Xenon',       '131.293',  'nobile',           18, 5, ''],
  [55, 'Cs', 'Cesio',       '132.905',  'alcalino',         1,  6, ''],
  [56, 'Ba', 'Bario',       '137.327',  'alcalino-terroso', 2,  6, ''],
  [57, 'La', 'Lantano',     '138.905',  'lantanide',        3,  6, 'f'],
  [58, 'Ce', 'Cerio',       '140.116',  'lantanide',        3,  6, 'f'],
  [59, 'Pr', 'Praseodimio', '140.908',  'lantanide',        3,  6, 'f'],
  [60, 'Nd', 'Neodimio',    '144.242',  'lantanide',        3,  6, 'f'],
  [61, 'Pm', 'Promezio',    '145',      'lantanide',        3,  6, 'f'],
  [62, 'Sm', 'Samario',     '150.36',   'lantanide',        3,  6, 'f'],
  [63, 'Eu', 'Europio',     '151.964',  'lantanide',        3,  6, 'f'],
  [64, 'Gd', 'Gadolinio',   '157.25',   'lantanide',        3,  6, 'f'],
  [65, 'Tb', 'Terbio',      '158.925',  'lantanide',        3,  6, 'f'],
  [66, 'Dy', 'Disprosio',   '162.500',  'lantanide',        3,  6, 'f'],
  [67, 'Ho', 'Olmio',       '164.930',  'lantanide',        3,  6, 'f'],
  [68, 'Er', 'Erbio',       '167.259',  'lantanide',        3,  6, 'f'],
  [69, 'Tm', 'Tulio',       '168.934',  'lantanide',        3,  6, 'f'],
  [70, 'Yb', 'Itterbio',    '173.045',  'lantanide',        3,  6, 'f'],
  [71, 'Lu', 'Lutezio',     '174.967',  'lantanide',        3,  6, 'f'],
  [72, 'Hf', 'Afnio',       '178.49',   'transizione',      4,  6, ''],
  [73, 'Ta', 'Tantalio',    '180.948',  'transizione',      5,  6, ''],
  [74, 'W',  'Wolframio',   '183.84',   'transizione',      6,  6, ''],
  [75, 'Re', 'Renio',       '186.207',  'transizione',      7,  6, ''],
  [76, 'Os', 'Osmio',       '190.23',   'transizione',      8,  6, ''],
  [77, 'Ir', 'Iridio',      '192.217',  'transizione',      9,  6, ''],
  [78, 'Pt', 'Platino',     '195.084',  'transizione',      10, 6, ''],
  [79, 'Au', 'Oro',         '196.967',  'transizione',      11, 6, ''],
  [80, 'Hg', 'Mercurio',    '200.592',  'transizione',      12, 6, ''],
  [81, 'Tl', 'Tallio',      '204.38',   'post-transizione', 13, 6, ''],
  [82, 'Pb', 'Piombo',      '207.2',    'post-transizione', 14, 6, ''],
  [83, 'Bi', 'Bismuto',     '208.980',  'post-transizione', 15, 6, ''],
  [84, 'Po', 'Polonio',     '209',      'post-transizione', 16, 6, ''],
  [85, 'At', 'Astato',      '210',      'alogeno',          17, 6, ''],
  [86, 'Rn', 'Radon',       '222',      'nobile',           18, 6, ''],
  [87, 'Fr', 'Francio',     '223',      'alcalino',         1,  7, ''],
  [88, 'Ra', 'Radio',       '226',      'alcalino-terroso', 2,  7, ''],
  [89, 'Ac', 'Attinio',     '227',      'attinide',         3,  7, 'f'],
  [90, 'Th', 'Torio',       '232.038',  'attinide',         3,  7, 'f'],
  [91, 'Pa', 'Protattinio', '231.036',  'attinide',         3,  7, 'f'],
  [92, 'U',  'Uranio',      '238.029',  'attinide',         3,  7, 'f'],
  [93, 'Np', 'Nettunio',    '237',      'attinide',         3,  7, 'f'],
  [94, 'Pu', 'Plutonio',    '244',      'attinide',         3,  7, 'f'],
  [95, 'Am', 'Americio',    '243',      'attinide',         3,  7, 'f'],
  [96, 'Cm', 'Curio',       '247',      'attinide',         3,  7, 'f'],
  [97, 'Bk', 'Berkelio',    '247',      'attinide',         3,  7, 'f'],
  [98, 'Cf', 'Californio',  '251',      'attinide',         3,  7, 'f'],
  [99, 'Es', 'Einsteinio',  '252',      'attinide',         3,  7, 'f'],
  [100,'Fm', 'Fermio',      '257',      'attinide',         3,  7, 'f'],
  [101,'Md', 'Mendelevio',  '258',      'attinide',         3,  7, 'f'],
  [102,'No', 'Nobelio',     '259',      'attinide',         3,  7, 'f'],
  [103,'Lr', 'Lawrencio',   '266',      'attinide',         3,  7, 'f'],
  [104,'Rf', 'Rutherfordio','267',      'transizione',      4,  7, ''],
  [105,'Db', 'Dubnio',      '268',      'transizione',      5,  7, ''],
  [106,'Sg', 'Seaborgio',   '269',      'transizione',      6,  7, ''],
  [107,'Bh', 'Bohrio',      '270',      'transizione',      7,  7, ''],
  [108,'Hs', 'Hassio',      '269',      'transizione',      8,  7, ''],
  [109,'Mt', 'Meitnerio',   '278',      'transizione',      9,  7, ''],
  [110,'Ds', 'Darmstadtio', '281',      'transizione',      10, 7, ''],
  [111,'Rg', 'Roentgenio',  '282',      'transizione',      11, 7, ''],
  [112,'Cn', 'Copernicio',  '285',      'transizione',      12, 7, ''],
  [113,'Nh', 'Nihonio',     '286',      'post-transizione', 13, 7, ''],
  [114,'Fl', 'Flerovio',    '289',      'post-transizione', 14, 7, ''],
  [115,'Mc', 'Moscovio',    '290',      'post-transizione', 15, 7, ''],
  [116,'Lv', 'Livermorio',  '293',      'post-transizione', 16, 7, ''],
  [117,'Ts', 'Tennessine',  '294',      'alogeno',          17, 7, ''],
  [118,'Og', 'Oganesson',   '294',      'nobile',           18, 7, '']
];

function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

function buildElements() {
  var fCount = {};
  return ELEMENTS_RAW.map(function (r) {
    var z = r[0], sym = r[1], name = r[2], mass = r[3], cat = r[4], group = r[5], period = r[6], block = r[7];
    var k = (z - 1) % 12;              // classe cromatica
    var midi = 12 * (period + 1) + k;  // ottava = periodo
    var col, row;
    if (block === 'f') {
      col = 3 + (fCount[period] || 0);
      fCount[period] = (fCount[period] || 0) + 1;
      row = period === 6 ? 9 : 10;
    } else {
      col = group; row = period;
    }
    return {
      z: z, sym: sym, name: name, mass: mass, cat: cat, group: group,
      period: period, block: block, col: col, row: row,
      k: k, midi: midi, octave: period,
      note: NOTE_NAMES[k], noteLabel: NOTE_NAMES[k] + period,
      freq: midiToFreq(midi),
      color: CATEGORIES[cat].color
    };
  });
}

var ELEMENTS = buildElements();
