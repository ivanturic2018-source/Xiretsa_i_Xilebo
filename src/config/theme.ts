/** Boje svijeta kao rampe od sjene prema svjetlu. Svaki level bira temu svojstvom "tema". */
export const INK = '#1c1a30';

export interface Palette {
  name: string;
  /** Skup crteža: pozadina, biljke i kuće. */
  set: 'selo' | 'egipat' | 'rim' | 'britanija' | 'amerika' | 'grobnica' | 'sjever' | 'grcka' | 'istok';
  /** Koji krajolik stoji u pozadini Britanije. */
  view?: 'more' | 'polja' | 'grad' | 'selo' | 'brod' | 'suma' | 'prerija' | 'kanjon' | 'planina' | 'spilja' | 'obala' | 'stadion' | 'pustinja' | 'zid';
  /** Pada kiša. */
  rain?: boolean;
  /** Boje polarne svjetlosti, ako je ima. */
  aurora?: string[];
  /** Unutrašnjost: umjesto krajolika red stupova, bez oblaka i sunca. */
  indoor?: boolean;
  sky: string[];
  sun: { tint: number; x: number; y: number; alpha: number; night?: boolean };
  clouds: number;
  mountains: string[];
  /** Slojevi od daljine prema bliže: [sjena, sredina, osvijetljeno, magla u podnožju]. */
  forests: string[][];
  soil: string[]; grass: string[]; cave: string[]; plank: string[]; water: string[];
  /** Gustoća vlati; tlo od pravilnih klesanih blokova umjesto divljeg kamena. */
  blades: number; bricks: boolean;
  /** Koliko prizor zatamni likove (0-1). */
  gloom: number;
  /** Boja svjetla na biljkama i građevinama. */
  light: number;
}

export const VILLAGE: Palette = {
  name: 'selo', set: 'selo',
  sky: ['#33639f', '#5f9cc8', '#a9d0d6', '#f7dcae', '#f8be8c'],
  sun: { tint: 0xffffff, x: 0.24, y: 250, alpha: 1 }, clouds: 0xffffff,
  mountains: ['#7f9dc0', '#93afcb', '#b3c6d3', '#ecdcc6'],
  forests: [['#7ba3b4', '#8bb3b8', '#a8c6b8', '#bcd3c4'], ['#4f8289', '#5f9488', '#83b088', '#74a596'], ['#2f5f68', '#3a7066', '#5b9064', '#457a70']],
  soil: ['#17172c', '#262038', '#402f45', '#634550', '#8c6153', '#b98a62', '#ddb67e'],
  grass: ['#1f4a48', '#2f7050', '#4d9850', '#86bf52', '#cfe573'],
  cave: ['#10122a', '#191c38', '#262a4b', '#363b61', '#4b5278'],
  plank: ['#2a1c2c', '#472d36', '#6d4640', '#97684c', '#c4925f', '#e8bd84'],
  water: ['#163a5c', '#1f5679', '#2f7f9d', '#5cb4bd', '#c6efe0'],
  blades: 1, bricks: false, gloom: 0, light: 0xffffff,
};

/** Egipat danju: pješčenjak, vruće nebo i zelenilo uz rijeku. */
const EGYPT: Palette = {
  ...VILLAGE, name: 'dan', set: 'egipat',
  sky: ['#2f7fb8', '#5fb0cf', '#a8d8cf', '#f6e3ae', '#f7c98a'],
  sun: { tint: 0xffffff, x: 0.66, y: 210, alpha: 1 },
  mountains: ['#b98f7d', '#d3a985', '#eac795', '#f9e3b4'],
  forests: [['#c9a487', '#dcbb93', '#efd5a5', '#f2dcb2'], ['#a98462', '#c49c6c', '#e0ba7d', '#dcb986'], ['#5d7a5f', '#6f8f63', '#a3b36c', '#b99a68']],
  soil: ['#2a1c33', '#48303d', '#714a48', '#9c6c50', '#c4935f', '#e2b878', '#f6dba0'],
  grass: ['#8a5f45', '#b58352', '#d9ab66', '#f1cd85', '#fdebb4'],
  cave: ['#1d1630', '#2c2140', '#43314f', '#5f485c', '#7d6268'],
  blades: 0.3, bricks: true,
};
/** Rim: travertin, crijep i čempresi pod vedrim nebom. */
const ROME: Palette = {
  ...VILLAGE, name: 'rim', set: 'rim',
  sky: ['#3f7cc0', '#78b0d8', '#bcd9dc', '#f7e3c0', '#f9c8a0'], sun: { tint: 0xfff0d8, x: 0.3, y: 210, alpha: 1 },
  mountains: ['#8f8fb4', '#a9a6c0', '#cbbec8', '#f0ddcc'],
  forests: [['#a48aa8', '#bd9caa', '#e0bfae', '#e6cdb8'], ['#a8626a', '#c67c6c', '#eaa980', '#dba58c'], ['#2f5f5c', '#3f7560', '#6f9c62', '#8aa87c']],
  soil: ['#241c36', '#43304a', '#6b4c5c', '#96706c', '#c09a82', '#e2c6a4', '#f8e8cc'],
  grass: ['#2c5048', '#47754c', '#74a054', '#aac862', '#e2e68c'], cave: ['#22132a', '#3a1d33', '#5a2c3c', '#7a4248', '#985e58'],
  blades: 0.45, bricks: true,
};
const PAVED = ['#7d5f6c', '#a98a86', '#d0b49c', '#efd9b8', '#fff4d8'];
/** Dvorane: tamni zid u pozadini i kameni pod. */
const HALL: Palette = { ...ROME, indoor: true, grass: PAVED, blades: 0, sun: { tint: 0xffc890, x: 0.5, y: 200, alpha: 0.35 } };
/** Britanija: vlažno zelenilo, bijele litice i mliječno nebo. */
const BRITAIN: Palette = {
  ...VILLAGE, name: 'brit-litice', set: 'britanija', view: 'more',
  sky: ['#5688b4', '#86b0c8', '#b8d0d2', '#e2e4d4', '#f4e2c4'], sun: { tint: 0xfff4e0, x: 0.62, y: 220, alpha: 0.85 }, clouds: 0xf0f4f6,
  mountains: ['#9aa6bc', '#bcc6d0', '#dfe4e2', '#fbfaf0'],
  forests: [['#6f9c8c', '#86b094', '#a8c8a0', '#b8d2b4'], ['#3f7566', '#55906c', '#86b474', '#7fae88'], ['#245a52', '#33705a', '#5b9860', '#5a8c70']],
  soil: ['#2a3048', '#4c566e', '#7a869a', '#a8b2bc', '#cfd6d6', '#ecefe6', '#ffffff'],
  grass: ['#1f4a48', '#2f7050', '#4a9a52', '#80bf58', '#c0e07c'], cave: ['#161a30', '#232a44', '#36405c', '#4e5a74', '#6c7a90'],
  water: ['#1c4460', '#28607c', '#3c86a0', '#6cb4c0', '#d4f0ea'], blades: 1, bricks: false, light: 0xf4f8f4,
};
const EARTH = ['#1c1c30', '#2e2a40', '#4a3f4e', '#6c5a5c', '#93796c', '#b99c80', '#dcc49c'];
/** Amerika: guste šume, crveni kanjoni i zlatna prerija. */
const AMERICA: Palette = {
  ...VILLAGE, name: 'am-obala', set: 'amerika', view: 'suma',
  sky: ['#2f86b8', '#62b0cc', '#a8d8d0', '#f0ecc4', '#fbdca4'], sun: { tint: 0xfff4dc, x: 0.7, y: 210, alpha: 1 },
  mountains: ['#7a9cb8', '#94b2c4', '#b8ccd0', '#eef0e4'],
  forests: [['#6ea094', '#84b49c', '#a8cca8', '#b8d8b8'], ['#33685c', '#457f62', '#6fa46c', '#6fa080'], ['#1f4c48', '#2c6450', '#4f8c58', '#4f8468']],
  soil: ['#1f1c30', '#362a3c', '#574248', '#7f5c50', '#a87c5c', '#cca276', '#ecd0a0'],
  grass: ['#1f4a44', '#2f7048', '#52984a', '#92c054', '#d8e67c'], water: ['#164460', '#1f6080', '#2f8aa4', '#5cbcc4', '#d0f4ea'],
};
const DECK = { soil: ['#241828', '#3c2834', '#5c3f40', '#82594a', '#a87a56', '#cc9f6c', '#ecc890'], grass: ['#5c3f40', '#82594a', '#a87a56', '#d0a470', '#f4d8a0'], blades: 0, bricks: true };
/** Noćni Egipat: lapis, tirkiz i zlato umjesto dnevnog pijeska. */
const NIGHT: Palette = {
  ...EGYPT, name: 'noc-pustinja', set: 'grobnica',
  sky: ['#080c2c', '#101c4c', '#1c3868', '#2c6478', '#5ca894'], sun: { tint: 0xc8f0ff, x: 0.24, y: 130, alpha: 0.9, night: true }, clouds: 0x3c5c84,
  mountains: ['#1c2c58', '#24406c', '#386084', '#6ca0a4'], forests: [['#1c3058', '#244468', '#386480', '#34607c'], ['#182448', '#203458', '#30506c', '#2c4864'], ['#10183a', '#182448', '#283c5c', '#243858']],
  soil: ['#10122c', '#1c2044', '#2f3460', '#4a4c7c', '#6c6c98', '#9898b8', '#d0ccd8'], grass: ['#2c3460', '#444e80', '#6470a0', '#8c9cc0', '#c8d8e4'], cave: ['#0a0c24', '#141838', '#222850', '#343c68', '#4c5684'],
  water: ['#0c1c3c', '#143458', '#1f5878', '#3c8c98', '#a8ecdc'], blades: 0.3, bricks: true, gloom: 0.3, light: 0x8c9cd4,
};
const TOMB: Palette = {
  ...NIGHT, name: 'grob-plavi', indoor: true, sky: ['#0c1030', '#141c48', '#1f3064', '#2f4c84', '#4c78a4'], sun: { tint: 0xffc890, x: 0.5, y: 200, alpha: 0.2 }, forests: [['#0c1230', '#141e44', '#22305c', '#22305c'], ['#18244c', '#243868', '#3c5c90', '#3c5c90'], ['#080c22', '#0e1530', '#182244', '#182244']],
  soil: ['#14122c', '#24203f', '#3e3458', '#5e4c6c', '#866c7c', '#b4988c', '#e0c8a4'], grass: ['#5a4048', '#8a6a50', '#bc965c', '#e4c070', '#fcecac'], blades: 0, gloom: 0.22, light: 0xb0b4dc,
};
/** Sjever: led, snijeg i polarna svjetlost. */
const NORTH: Palette = {
  ...VILLAGE, name: 'sj-obala', set: 'sjever', view: 'obala',
  sky: ['#2c5c94', '#5c94bc', '#a0c8d8', '#dce8e4', '#f8e4d0'], sun: { tint: 0xfff0dc, x: 0.7, y: 250, alpha: 0.9 }, clouds: 0xf4f8fc,
  mountains: ['#5c80ac', '#84a8c8', '#b8d0e0', '#ffffff'], forests: [['#7ca4b8', '#94b8c4', '#c4dce0', '#d0e4e8'], ['#40707c', '#5c8c90', '#a4c8cc', '#a8c8d0'], ['#24505c', '#38686c', '#7cacac', '#80a8b0']],
  soil: ['#1c2844', '#30425f', '#4c637f', '#7088a0', '#98b0c0', '#c4d8e0', '#f0f8fa'], grass: ['#7c98bc', '#a8c0d8', '#d4e2ee', '#f4f8fc', '#ffffff'], cave: ['#101a34', '#1a2a4c', '#284066', '#3c5c84', '#5880a4'],
  water: ['#103454', '#1c5478', '#34809c', '#74b8c8', '#e0f8fa'], blades: 0.35, light: 0xecf4fc,
};
const GREENS = ['#a0ffd8', '#58e8b0', '#38b0a8', '#4878b8'];
/** Grčka: bijeli mramor, modro more i srebrnaste masline. */
const GREECE: Palette = {
  ...VILLAGE, name: 'gr-obala', set: 'grcka', view: 'more',
  sky: ['#1c6cc4', '#4c9cdc', '#94ccec', '#dcf0ec', '#fcecc8'], sun: { tint: 0xfff8e0, x: 0.66, y: 200, alpha: 1 }, clouds: 0xffffff,
  mountains: ['#7c88b4', '#a4a8c4', '#d0c8cc', '#f8f0e0'], forests: [['#7c9cac', '#98b0b0', '#c0ccb8', '#d4dcc4'], ['#4c7470', '#648c78', '#98b088', '#a0b494'], ['#2c5450', '#40705c', '#789c68', '#6c9070']],
  soil: ['#2c2c54', '#4c4c78', '#7c7ca0', '#aca8bc', '#d4ccd0', '#f0e8dc', '#fffcf0'], grass: ['#4c6c4c', '#74904c', '#a4b458', '#d4d078', '#f4eca8'], cave: ['#1c1c40', '#2c305c', '#40487c', '#5c6898', '#8090b4'],
  water: ['#10487c', '#1868a0', '#2894bc', '#64ccd4', '#e8fff8'], blades: 0.55, bricks: true, light: 0xfffaf0,
};
/** Druga obrana Britanije: kasna jesen, bakreno lišće i kiša. */
const FALL: Palette = {
  ...BRITAIN, name: 'obr-polja', view: 'polja', soil: EARTH,
  sky: ['#4c6c94', '#7c98ac', '#b4bcb4', '#e4d4b0', '#f8c890'], sun: { tint: 0xffe0b0, x: 0.35, y: 250, alpha: 0.85 }, clouds: 0xd8d8d8,
  mountains: ['#8c90a8', '#a8a8b0', '#c8bcb0', '#ecdcc0'], forests: [['#a08c80', '#b89c80', '#d8b888', '#dcc49c'], ['#885444', '#a86c44', '#d89850', '#c09468'], ['#4c3440', '#6c4440', '#a86440', '#94644c']],
  grass: ['#4c4c38', '#6c6c3c', '#989044', '#c8b858', '#ecdc84'], light: 0xf8ecdc,
};
/** Daleki istok: žad, crveni lak, zlato i planine u magli. */
const EAST: Palette = {
  ...VILLAGE, name: 'ist-put', set: 'istok', view: 'planina',
  sky: ['#3c5c94', '#7c8cb4', '#c8a8b4', '#f4c8a4', '#ffe4b0'], sun: { tint: 0xffe0b8, x: 0.5, y: 270, alpha: 1 }, clouds: 0xfce8dc,
  mountains: ['#7c84a4', '#989cb4', '#bcb4c0', '#ecd4c4'], forests: [['#8890ac', '#a4a4b8', '#c8bcc4', '#ecd4c4'], ['#547c84', '#6c948c', '#9cb898', '#c4ccb0'], ['#24504c', '#387058', '#6c9c68', '#8cac88']],
  soil: ['#241c34', '#40304a', '#644c5c', '#8c6c6c', '#b49484', '#dcc0a0', '#f8e8c8'], grass: ['#1c4c40', '#2c704c', '#549c54', '#98c45c', '#dce888'], cave: ['#1c1430', '#302040', '#4c3050', '#6c4860', '#8c6470'],
  water: ['#144050', '#1c6070', '#30908c', '#6cc8b0', '#e0fce8'], light: 0xfcf4ec,
};
const THEMES: Palette[] = [
  EAST,
  { ...EAST, name: 'ist-pustinja', view: 'pustinja', sky: ['#a06c50', '#c48c5c', '#dcac70', '#eccc8c', '#f4dca4'], sun: { tint: 0xffd8a0, x: 0.5, y: 200, alpha: 0.5 }, clouds: 0xe4bc88, mountains: ['#a87858', '#bc8c64', '#d0a474', '#e0bc8c'], forests: [['#b88c60', '#c89c6c', '#d8b080', '#e0bc90'], ['#a07450', '#b4845c', '#cc9c6c', '#d0a878'], ['#80583c', '#986c48', '#b48858', '#b89468']], soil: ['#2c1c30', '#503444', '#84544c', '#b07c58', '#d4a470', '#f0cc94', '#fcecc0'], grass: ['#94643c', '#bc8848', '#dcac5c', '#f0cc80', '#fcecb4'], blades: 0.15, gloom: 0.08, light: 0xf8e0bc },
  { ...EAST, name: 'ist-bambus', view: 'suma', sky: ['#1c645c', '#3c8c70', '#74b888', '#b8dca0', '#f0f4c0'], sun: { tint: 0xf4ffd0, x: 0.45, y: 220, alpha: 0.85 }, clouds: 0xd0ecd0, mountains: ['#4c8c7c', '#64a088', '#88b898', '#b4d4b0'], forests: [['#4c9080', '#64a488', '#90c4a0', '#a8d4b0'], ['#286c5c', '#3c8464', '#6cac74', '#84bc88'], ['#14443c', '#205c48', '#40845c', '#589068']], gloom: 0.08, light: 0xe0f0d4 },
  { ...EAST, name: 'ist-riza', view: 'polja', sky: ['#4c94c4', '#8cc0d4', '#cce0d0', '#f4ecc0', '#fce0a0'], sun: { tint: 0xfffce0, x: 0.6, y: 210, alpha: 1 }, soil: ['#1c2030', '#343444', '#544c54', '#786864', '#a08c78', '#c8b490', '#ece0b8'], blades: 1 },
  { ...EAST, name: 'ist-grad', view: 'grad', sky: ['#14143c', '#2c2058', '#543470', '#8c4c78', '#cc7470'], sun: { tint: 0xffe0c8, x: 0.7, y: 130, alpha: 0.9, night: true }, clouds: 0x5c3c70, mountains: ['#2c2450', '#403060', '#5c4070', '#8c5878'], forests: [['#3c2c5c', '#50386c', '#6c4878', '#6c4878'], ['#302048', '#442c58', '#644064', '#644064'], ['#1c1434', '#2c1c44', '#442c50', '#442c50']], soil: ['#1c1230', '#342040', '#543050', '#7c4858', '#a46c64', '#cc9c7c', '#f0cca0'], grass: ['#5c3450', '#844854', '#b06c5c', '#d89c70', '#fcd49c'], blades: 0, bricks: true, gloom: 0.2, light: 0xccacc8 },
  { ...EAST, name: 'ist-zid', view: 'zid', sky: ['#2c5ca4', '#6c94c4', '#b4c8d0', '#ecdcb8', '#fcc890'], sun: { tint: 0xfff0d0, x: 0.35, y: 230, alpha: 1 }, soil: ['#2c2838', '#48404c', '#6c6064', '#94847c', '#b8a894', '#dcccac', '#f8ecc8'], grass: ['#6c6058', '#94846c', '#bca880', '#dccc9c', '#f8ecc4'], blades: 0.1, bricks: true },
  { ...EAST, name: 'ist-radionica', view: 'grad', sky: ['#381c3c', '#6c2c48', '#ac4850', '#e47c54', '#fcbc6c'], sun: { tint: 0xffb070, x: 0.5, y: 320, alpha: 1 }, clouds: 0xc06c64, mountains: ['#583050', '#74405c', '#a05c64', '#d88c70'], forests: [['#643858', '#804860', '#a86468', '#a86468'], ['#482848', '#603450', '#844858', '#844858'], ['#2c1838', '#402440', '#5c344c', '#5c344c']], soil: ['#241430', '#40243c', '#683c48', '#905854', '#b87c60', '#dcaa78', '#f8d8a4'], grass: ['#683c48', '#905854', '#bc7c58', '#e4a868', '#fcd890'], blades: 0, bricks: true, gloom: 0.1, light: 0xf4ccb4 },
  { ...EAST, name: 'ist-vrt', view: 'polja', sky: ['#5c7cb4', '#a0a4c8', '#e0bcc8', '#fcd4c4', '#fff0d0'], sun: { tint: 0xffe8e0, x: 0.4, y: 240, alpha: 1 }, clouds: 0xfff0f0, forests: [['#a08cac', '#b8a0b8', '#dcb8c4', '#ecd0cc'], ['#6c8c8c', '#84a090', '#b0c0a0', '#c8ccb4'], ['#2c5c54', '#407860', '#74a470', '#90b48c']] },
  { ...EAST, name: 'ist-tamnica', indoor: true, sky: ['#140c24', '#24143c', '#3c2050', '#5c3460', '#844c6c'], sun: { tint: 0xffc890, x: 0.5, y: 200, alpha: 0.2 }, forests: [['#140c24', '#221434', '#38204c', '#38204c'], ['#28183c', '#40244c', '#603860', '#603860'], ['#0c0818', '#180e28', '#28163c', '#28163c']], soil: ['#140f28', '#26203c', '#403858', '#605474', '#847890', '#aca4ac', '#dcd4c8'], grass: ['#403858', '#605474', '#887c94', '#b4aab4', '#e4dcd0'], cave: ['#0e0a1c', '#1a1430', '#2c2048', '#44305c', '#5c446c'], blades: 0, bricks: true, gloom: 0.28, light: 0xb0a4cc },
  { ...EAST, name: 'ist-dvorana', indoor: true, sky: ['#380c24', '#64182c', '#98302c', '#cc6438', '#f4a450'], sun: { tint: 0xffd890, x: 0.5, y: 190, alpha: 0.7 }, forests: [['#4c1428', '#741c30', '#a83438', '#a83438'], ['#6c2430', '#983838', '#cc6040', '#cc6040'], ['#380c20', '#541428', '#7c2430', '#7c2430']], soil: ['#1c1230', '#381c3c', '#642c40', '#983c40', '#c85c44', '#ec9458', '#ffd088'], grass: ['#b87a32', '#dc9c38', '#f4c454', '#ffe07a', '#fff7c8'], blades: 0, bricks: true, gloom: 0.02, light: 0xfce0c0 },
  FALL,
  { ...FALL, name: 'obr-obala', view: 'more', rain: true, soil: BRITAIN.soil, sky: ['#3c5470', '#5c7888', '#8ca0a0', '#bcc0ac', '#dccca4'], sun: { tint: 0xe8e0c8, x: 0.6, y: 220, alpha: 0.5 }, clouds: 0xa8b0b8, mountains: ['#8c98ac', '#a8b0bc', '#ccd0cc', '#ecece0'], light: 0xe0e4e4 },
  { ...FALL, name: 'obr-krug', sky: ['#3c4884', '#7c6c9c', '#c48c98', '#f4b484', '#ffdc98'], sun: { tint: 0xffc898, x: 0.5, y: 300, alpha: 1 }, clouds: 0xf4c8b8 },
  { ...FALL, name: 'obr-blato', rain: true, sky: ['#48545c', '#68747c', '#8c9490', '#b0ac98', '#ccbc98'], sun: { tint: 0xd8d8c8, x: 0.5, y: 190, alpha: 0.3 }, clouds: 0x8c9498, mountains: ['#747c88', '#8c9094', '#a8a49c', '#c4bca8'], soil: ['#1f1824', '#34242c', '#523a3a', '#74564a', '#967460', '#b8967c', '#dcc0a0'], gloom: 0.12, light: 0xc8ccc4 },
  { ...FALL, name: 'obr-grad', view: 'grad', rain: true, sky: ['#101834', '#1c2c4c', '#30486c', '#546884', '#848c94'], sun: { tint: 0xc8d8f0, x: 0.3, y: 140, alpha: 0.7, night: true }, clouds: 0x44546c, mountains: ['#243450', '#344464', '#4c5c78', '#74808c'], forests: [['#2c3850', '#3c4860', '#546074', '#546074'], ['#2c2c48', '#443c54', '#645464', '#5c5464'], ['#1c2038', '#2c2c40', '#444050', '#3c3c4c']], soil: ['#141424', '#242234', '#3c3848', '#5c5460', '#7c747c', '#a09890', '#c8bca8'], grass: ['#3c4048', '#545860', '#787878', '#a09c90', '#ccc4ac'], blades: 0.1, bricks: true, gloom: 0.26, light: 0x98a4c0 },
  { ...FALL, name: 'obr-tabor', sky: ['#5c3c5c', '#985c64', '#d8886c', '#f8b87c', '#ffe0a0'], sun: { tint: 0xffb880, x: 0.6, y: 320, alpha: 1 }, clouds: 0xe8b0a0, mountains: ['#7c5870', '#9c7078', '#c89484', '#f0c09c'], light: 0xf8d8c0 },
  { ...AMERICA, ...DECK, name: 'obr-brod', view: 'brod', sky: ['#2c4464', '#4c6c84', '#7c989c', '#b4bca4', '#dcc898'], sun: { tint: 0xf0dcb0, x: 0.4, y: 240, alpha: 0.7 }, clouds: 0x98a4ac, mountains: ['#5c6c80', '#748490', '#949ca0', '#c0c0b4'], water: ['#143040', '#1c4858', '#306c78', '#649c9c', '#d0ece0'], gloom: 0.08, light: 0xdce0dc },
  { ...FALL, name: 'obr-temza', view: 'grad', sky: ['#4c7ca4', '#80a4b4', '#b8c4b4', '#e8d4a8', '#fcc488'], water: ['#1c3c48', '#28545c', '#3c7c78', '#74a898', '#dcf0d8'] },
  { ...FALL, name: 'obr-selo', view: 'selo', sky: ['#3c3864', '#7c5474', '#c47874', '#f4a870', '#ffd890'], sun: { tint: 0xffb480, x: 0.4, y: 330, alpha: 1 }, clouds: 0xf0b8a4, light: 0xf0d0c0 },
  { ...FALL, name: 'obr-luka', view: 'more', rain: true, soil: BRITAIN.soil, sky: ['#242c4c', '#44486c', '#74688c', '#b08890', '#e0b094'], sun: { tint: 0xf0c0a0, x: 0.5, y: 280, alpha: 0.7 }, clouds: 0x746c84, mountains: ['#5c5c7c', '#747090', '#9c90a0', '#ccb8b0'], gloom: 0.1, light: 0xd8ccd0 },
  GREECE,
  { ...GREECE, name: 'gr-maslinik', view: 'polja', sky: ['#3c84c4', '#7cb4d4', '#c0dcd0', '#f4ecbc', '#fcd898'], sun: { tint: 0xfff0c0, x: 0.3, y: 240, alpha: 1 }, soil: ['#2c1c30', '#4c3040', '#784c4c', '#a8705c', '#d09870', '#ecc490', '#fce8bc'], bricks: false, blades: 0.9 },
  { ...GREECE, name: 'gr-stadion', view: 'stadion', sky: ['#2c78c8', '#64a8dc', '#acd8e8', '#ece8cc', '#fcd8a8'], sun: { tint: 0xffffff, x: 0.5, y: 180, alpha: 1 }, grass: ['#a8643c', '#c88448', '#e4a860', '#f8cc84', '#fff0b8'], blades: 0 },
  { ...GREECE, name: 'gr-hram', view: 'planina', indoor: true, sky: ['#1c2c60', '#2c4884', '#4c74a8', '#84a8c4', '#c8d8d8'], sun: { tint: 0xfff0d0, x: 0.5, y: 190, alpha: 0.45 }, forests: [['#24346c', '#344c84', '#5474a0', '#5474a0'], ['#40588c', '#6480a8', '#a0b8cc', '#a0b8cc'], ['#1c2858', '#2c3c70', '#445c8c', '#445c8c']], grass: ['#7c7ca0', '#aca8bc', '#d8d0d0', '#f4ecdc', '#fffcf0'], blades: 0, gloom: 0.06, light: 0xe4e8f8 },
  { ...GREECE, name: 'gr-noc', view: 'stadion', sky: ['#0c1440', '#18285c', '#2c447c', '#4c6c98', '#8c94ac'], sun: { tint: 0xd0e0ff, x: 0.7, y: 130, alpha: 0.9, night: true }, clouds: 0x4c6090, mountains: ['#2c3868', '#404c7c', '#606c98', '#98a0b8'], forests: [['#2c3868', '#3c4c78', '#586c90', '#586c90'], ['#202c58', '#304068', '#4c6080', '#4c6080'], ['#141c40', '#202c50', '#344464', '#344464']], soil: ['#141838', '#242c54', '#3c4874', '#5c6890', '#8490ac', '#b0b8c8', '#dce0e4'], grass: ['#3c3c64', '#58587c', '#7c7894', '#a8a0ac', '#dcd0c8'], water: ['#0c2450', '#143c70', '#1f6090', '#4c98b0', '#c0ecec'], blades: 0, gloom: 0.28, light: 0x8898cc },
  { ...GREECE, name: 'gr-hipodrom', view: 'stadion', sky: ['#3c3c84', '#7c5c9c', '#cc7c94', '#f8b080', '#ffe0a0'], sun: { tint: 0xffc890, x: 0.4, y: 310, alpha: 1 }, clouds: 0xffd0c0, mountains: ['#6c5890', '#907098', '#c494a0', '#f4c4a8'], forests: [['#7c6498', '#a07ca0', '#d0a4a4', '#d0a4a4'], ['#5c4878', '#7c5c80', '#b08488', '#b08488'], ['#342c54', '#4c3c60', '#745c70', '#745c70']], soil: ['#301c3c', '#54344c', '#885c5c', '#b88470', '#dcb08c', '#f4d4ac', '#fff4d4'], grass: ['#9c5444', '#c0744c', '#e09c60', '#f8c484', '#ffecb4'], blades: 0, gloom: 0.06, light: 0xf8dccc },
  NORTH,
  { ...NORTH, name: 'sj-more', view: 'more', sky: ['#244c80', '#4c80a8', '#90b8c8', '#d4e0dc', '#f4dcc4'] },
  { ...NORTH, name: 'sj-suma', view: 'suma', sky: ['#28446c', '#4c7494', '#88acb8', '#c8d8d4', '#f0e0cc'], sun: { tint: 0xfff4e8, x: 0.4, y: 270, alpha: 0.7 } },
  { ...NORTH, name: 'sj-selo', view: 'selo', sky: ['#1c2450', '#443c74', '#8c5c88', '#dc8c84', '#fcc890'], sun: { tint: 0xffb488, x: 0.3, y: 330, alpha: 1 }, clouds: 0xe0b0bc, mountains: ['#4c4c80', '#6c6498', '#a088ac', '#f0c8c0'], forests: [['#645c90', '#7c70a0', '#ac98b8', '#b4a0bc'], ['#40406c', '#58547c', '#8c80a0', '#8c80a0'], ['#282c50', '#3c3c60', '#646484', '#606084']], grass: ['#7078a8', '#9c98c0', '#ccc0d8', '#f0e4ec', '#fffaf6'], gloom: 0.1, light: 0xe0c8dc },
  { ...NORTH, name: 'sj-planina', view: 'planina', sky: ['#1c4c94', '#4484bc', '#94c4dc', '#dcf0f0', '#fcf4e4'], sun: { tint: 0xffffff, x: 0.6, y: 180, alpha: 1 } },
  { ...NORTH, name: 'sj-spilja', view: 'spilja', indoor: true, sky: ['#0c1c3c', '#143258', '#1f5078', '#3c80a0', '#74b8c8'], sun: { tint: 0xa0e0ff, x: 0.5, y: 200, alpha: 0.25 }, forests: [['#0c2040', '#143054', '#24506c', '#24506c'], ['#1c4064', '#2c5c80', '#5498b0', '#5498b0'], ['#081630', '#0e2240', '#183450', '#183450']], soil: ['#10183a', '#1c2c54', '#304874', '#4c7098', '#749cbc', '#a8ccdc', '#e4f8fc'], gloom: 0.18, light: 0xb4dcf0 },
  { ...NORTH, name: 'sj-noc', view: 'suma', sky: ['#0c0a34', '#201a5c', '#34347c', '#3c6c8c', '#6cb49c'], sun: { tint: 0xc8f0ff, x: 0.72, y: 120, alpha: 0.7, night: true }, clouds: 0x3c5c84, aurora: GREENS, mountains: ['#1c3460', '#2c4c78', '#507ca0', '#b0dce4'], forests: [['#1c3c60', '#284c70', '#447088', '#40687c'], ['#14284c', '#1c385c', '#305470', '#2c4c68'], ['#0c1a38', '#142848', '#223c5c', '#203858']], grass: ['#3c5c90', '#5c84b0', '#90b8d4', '#d0ecf4', '#ffffff'], gloom: 0.22, light: 0x94b4dc },
  { ...NORTH, name: 'sj-tvrdjava', view: 'planina', sky: ['#080c2c', '#101c4c', '#183868', '#286078', '#5c9c94'], sun: { tint: 0xc8f0ff, x: 0.2, y: 130, alpha: 0.7, night: true }, clouds: 0x3c5c84, aurora: GREENS, mountains: ['#1c3460', '#2c4c78', '#507ca0', '#b0dce4'], forests: [['#1c3c60', '#284c70', '#447088', '#40687c'], ['#14284c', '#1c385c', '#305470', '#2c4c68'], ['#0c1a38', '#142848', '#223c5c', '#203858']], grass: ['#3c5c90', '#5c84b0', '#90b8d4', '#d0ecf4', '#ffffff'], gloom: 0.22, light: 0x94b4dc },
  NIGHT, TOMB,
  { ...TOMB, name: 'grob-zlatni', sky: ['#2c1430', '#48223c', '#6c3844', '#985848', '#cc8c58'], forests: [['#241028', '#3a1c34', '#582e40', '#582e40'], ['#48243c', '#6c3c44', '#a0644c', '#a0644c'], ['#180a1e', '#281428', '#402434', '#402434']], soil: ['#2a1630', '#48283c', '#704444', '#a06c50', '#cc9c60', '#ecc87c', '#fcecb0'], cave: ['#1c0c24', '#301834', '#4c2c44', '#6c4654', '#8c6464'], gloom: 0.12, light: 0xf0d0b4 },
  { ...TOMB, name: 'grob-rijeka', sky: ['#081c2c', '#0e3444', '#185460', '#2c8080', '#64b8a4'], forests: [['#081a28', '#0e2c3a', '#184454', '#184454'], ['#123444', '#1c4e5c', '#307c80', '#307c80'], ['#06121e', '#0a1e2c', '#12303e', '#12303e']], water: ['#0c3040', '#125060', '#1c8088', '#48c4b4', '#d0fff0'], light: 0xa4d8d4 },
  { ...NIGHT, name: 'noc-gradiliste', sky: ['#140c34', '#2c1c58', '#50347c', '#885c90', '#d09494'], sun: { tint: 0xffe0f0, x: 0.7, y: 140, alpha: 0.9, night: true }, clouds: 0x6c5490, mountains: ['#342858', '#483870', '#6c5888', '#a888a0'], forests: [['#382c5c', '#4c3c70', '#6c5884', '#685480'], ['#2c2048', '#3c2c58', '#584470', '#54406c'], ['#1c1438', '#281e48', '#40305c', '#3c2c58']], soil: ['#1a1232', '#2e2248', '#4a3860', '#6c5478', '#947a90', '#bca4a8', '#e4d4c8'], grass: ['#4a3860', '#6c5478', '#94789a', '#c0a4b4', '#ecdcd8'], gloom: 0.22, light: 0xb09cd4 },
  { ...NIGHT, name: 'noc-tvrdjava', sky: ['#1c0c2c', '#401840', '#782c4c', '#b85048', '#f09850'], sun: { tint: 0xffa070, x: 0.4, y: 320, alpha: 0.9 }, clouds: 0x80405c, mountains: ['#401c40', '#582848', '#844050', '#c07058'], forests: [['#441c40', '#5c2a48', '#884454', '#844050'], ['#301434', '#44203c', '#683448', '#643044'], ['#200c28', '#301430', '#4c223c', '#482038']], soil: ['#1f1230', '#38203c', '#5c3448', '#885050', '#b87c5c', '#dcac74', '#f8dca0'], grass: ['#5c3448', '#885050', '#bc8458', '#e4b870', '#fce8a8'], gloom: 0.14, light: 0xdca8a4 },
  AMERICA,
  { ...AMERICA, ...DECK, name: 'am-more', view: 'brod' },
  { ...AMERICA, ...DECK, name: 'am-oluja', view: 'brod', sky: ['#1f2a48', '#38466a', '#5a6a84', '#84909c', '#aab0ac'], sun: { tint: 0xc8d4e8, x: 0.5, y: 180, alpha: 0.35 }, clouds: 0x707c94, mountains: ['#46526c', '#5a6880', '#8490a0', '#c4ccd0'], water: ['#14263c', '#1f3a54', '#305470', '#5a8296', '#c0d8dc'], gloom: 0.22, light: 0xa8b4c8 },
  { ...AMERICA, name: 'am-suma', view: 'suma', sky: ['#1f5c5c', '#38806c', '#6aa880', '#b0d09c', '#ecebb8'], sun: { tint: 0xf4ffc8, x: 0.4, y: 230, alpha: 0.8 }, clouds: 0xc8e4c8, mountains: ['#4c8478', '#5e9680', '#7cae8c', '#a4c8a0'], forests: [['#4a8070', '#5c9478', '#84b48c', '#8cb894'], ['#28544c', '#366854', '#588c64', '#5c8c70'], ['#163a3a', '#1f4c42', '#38704c', '#3c6c54']], gloom: 0.1, light: 0xdcecc8 },
  { ...AMERICA, name: 'am-brzaci', view: 'planina' },
  { ...AMERICA, name: 'am-prerija', view: 'prerija', sky: ['#3f8cc4', '#7cb8d4', '#c4dcc8', '#fbe4a4', '#fcc478'], sun: { tint: 0xffe8b8, x: 0.35, y: 260, alpha: 1 }, mountains: ['#a88c94', '#c0a098', '#dcbc9c', '#f8e0ac'], forests: [['#b89c70', '#d0b478', '#e8d088', '#ecd8a0'], ['#a88448', '#c4a050', '#e4c464', '#dcbc78'], ['#7c6c3c', '#988444', '#c0a850', '#b89c60']], grass: ['#6c5c34', '#94803c', '#c0a448', '#e4cc60', '#fcf0a0'] },
  { ...AMERICA, name: 'am-kanjon', view: 'kanjon', sky: ['#3c74b4', '#7ca4cc', '#d0c4bc', '#fcd4a0', '#fcb07c'], sun: { tint: 0xffdcb0, x: 0.6, y: 250, alpha: 1 }, mountains: ['#8c4c58', '#b46454', '#d88860', '#f4b880'], forests: [['#a45c58', '#c47858', '#e89c68', '#e8b080'], ['#7c3c48', '#a05048', '#cc7850', '#c88460'], ['#5c4438', '#7c5c40', '#a88450', '#9c7450']],
    soil: ['#2c1630', '#4c2438', '#7c3c40', '#a85848', '#d08054', '#eca870', '#fcd8a0'], grass: ['#7c3c40', '#a85848', '#dc8c5c', '#f4b878', '#fce0ac'], blades: 0.25, light: 0xffe8d0 },
  { ...AMERICA, name: 'am-planina', view: 'planina', sky: ['#3464a4', '#6494c4', '#a8c8dc', '#e4ecec', '#f8f0dc'], sun: { tint: 0xf4faff, x: 0.55, y: 190, alpha: 0.9 }, mountains: ['#6c84ac', '#8ca4c4', '#b8c8dc', '#ffffff'], soil: ['#1c2038', '#30344c', '#4c5268', '#6c7488', '#949cac', '#c0c8d0', '#f4f8fc'], grass: ['#6c84a4', '#94acc4', '#c4d4e0', '#ecf4f8', '#ffffff'], blades: 0.3 },
  { ...AMERICA, name: 'am-tabor', view: 'suma', sky: ['#1c2048', '#443c70', '#8c5c80', '#dc8874', '#fcc080'], sun: { tint: 0xffa878, x: 0.65, y: 330, alpha: 1 }, clouds: 0xd898a0, mountains: ['#50487c', '#6c5880', '#a07888', '#dca08c'], forests: [['#5c5480', '#746488', '#a0808c', '#a88890'], ['#342c54', '#483c5c', '#705868', '#6c5468'], ['#181c38', '#242844', '#3c4454', '#383c50']], gloom: 0.2, light: 0xc8a4b8 },
  { ...AMERICA, ...DECK, name: 'am-brod', view: 'brod', sky: ['#241c48', '#5c3870', '#b05c78', '#f0946c', '#fcd088'], sun: { tint: 0xffb080, x: 0.5, y: 330, alpha: 1 }, clouds: 0xe8a8a8, mountains: ['#5c4478', '#7c587c', '#b88084', '#f0bc98'], forests: [['#4c3868', '#64486c', '#906478', '#a07480'], ['#342850', '#483458', '#6c4c64', '#745468'], ['#241c40', '#342848', '#4c3c54', '#544058']], water: ['#2c2450', '#4c3868', '#80507c', '#c47c84', '#fcd0a0'], gloom: 0.1, light: 0xf0c0b8 },
  BRITAIN,
  { ...BRITAIN, name: 'brit-more', sky: ['#4a7fae', '#7fb0cc', '#b4d4d8', '#e6e6d0', '#f8dcb4'], sun: { tint: 0xffffff, x: 0.3, y: 230, alpha: 1 } },
  { ...BRITAIN, name: 'brit-magla', view: 'polja', sky: ['#8496a6', '#9cacb6', '#b4c0c4', '#ccd4d2', '#dee0d8'], sun: { tint: 0xe8f0f4, x: 0.5, y: 190, alpha: 0.35 }, clouds: 0xc4ced4, mountains: ['#a4b0ba', '#b0bcc2', '#bec8ca', '#ccd4d2'],
    forests: [['#8c9ea4', '#98aaac', '#a8b8b4', '#b8c4c0'], ['#6c868a', '#7a9490', '#8ea69a', '#a0b2a8'], ['#4a686c', '#587870', '#6e8e7c', '#84a090']], soil: EARTH, gloom: 0.1, light: 0xd4e0e2 },
  { ...BRITAIN, name: 'brit-krov', view: 'grad', sky: ['#3c4a86', '#74689c', '#bc849c', '#f0ac8c', '#ffd49c'], sun: { tint: 0xffc898, x: 0.7, y: 320, alpha: 1 }, clouds: 0xffd0c4, mountains: ['#6c6894', '#8878a0', '#b494a4', '#e4b4a4'],
    forests: [['#7c6a92', '#94789a', '#bc929c', '#c49c9c'], ['#4c3c5e', '#6a4c62', '#946a62', '#8e6c70'], ['#2c2a48', '#3e3650', '#5e4a54', '#5a4c5c']], soil: ['#2a1c2c', '#472d36', '#6d4640', '#97684c', '#c08c50', '#dcb060', '#f6d888'], grass: ['#5a3a3a', '#8a5a40', '#bc8444', '#e0b054', '#f8dc80'], blades: 0.7, bricks: true, gloom: 0.08, light: 0xf0ccc8 },
  { ...HALL, name: 'brit-skladiste', set: 'britanija', sky: ['#1c2438', '#2c3a50', '#445468', '#66747c', '#949a90'], forests: [['#182034', '#243046', '#36465c', '#36465c'], ['#2a384e', '#3e5064', '#5e7280', '#5e7280'], ['#101828', '#1a2438', '#28364c', '#28364c']], soil: EARTH, cave: ['#1c1420', '#30222c', '#4a3438', '#664a46', '#846456'], gloom: 0.14, light: 0xd8dce0 },
  { ...BRITAIN, name: 'brit-cesta', view: 'polja', sky: ['#3f80bc', '#74acd0', '#b0d4d4', '#ece8c4', '#fcd8a0'], sun: { tint: 0xffecc8, x: 0.4, y: 220, alpha: 1 }, soil: EARTH },
  { ...HALL, name: 'brit-tamnica', set: 'britanija', sky: ['#0c1420', '#142232', '#203446', '#34505c', '#547474'], forests: [['#0a121e', '#121e2e', '#1e3042', '#1e3042'], ['#162636', '#22384a', '#385464', '#385464'], ['#060c16', '#0c1622', '#162432', '#162432']],
    soil: ['#121828', '#1e283c', '#323f56', '#4c5c72', '#6c7e90', '#94a6b0', '#c4d2d0'], grass: ['#1e3c3a', '#2c5648', '#447a56', '#74a468', '#b0cc88'], cave: ['#0a0e1a', '#141c2c', '#222e42', '#364660', '#50627c'], blades: 0.3, gloom: 0.32, light: 0x9cb4bc },
  { ...BRITAIN, name: 'brit-temza', view: 'grad', sky: ['#5a8cb0', '#8cb4c4', '#bcd0c8', '#e8dcbc', '#f8cc9c'], sun: { tint: 0xffe4c0, x: 0.55, y: 240, alpha: 0.9 }, forests: [['#8ca0a8', '#a0b0ac', '#c0c8b4', '#c8ccbc'], ['#6c5a5e', '#8c7264', '#b4966e', '#a89880'], ['#3c4a4c', '#50605a', '#74866a', '#7c8c7c']], soil: EARTH },
  { ...BRITAIN, name: 'brit-selo', view: 'selo', sky: ['#4c4a80', '#8a6494', '#cc7c88', '#f6a878', '#ffd694'], sun: { tint: 0xffb890, x: 0.35, y: 330, alpha: 1 }, clouds: 0xffc8bc, mountains: ['#6c5a88', '#8c6c92', '#bc8c96', '#eab09c'],
    forests: [['#7c6c94', '#947c9c', '#bc989c', '#c8a49c'], ['#5a4460', '#785462', '#a47464', '#9c7470'], ['#2c3c50', '#3c5058', '#5c7460', '#5e6c68']], soil: EARTH, gloom: 0.12, light: 0xe8c8cc },
  { ...BRITAIN, name: 'brit-luka', view: 'grad', sky: ['#2c3c5c', '#4c5e78', '#7c8890', '#b4aca0', '#dcc4a0'], sun: { tint: 0xe8d8c0, x: 0.5, y: 260, alpha: 0.7 }, clouds: 0x8c98a8, mountains: ['#5c6a80', '#728094', '#94a0a8', '#bcc0bc'],
    forests: [['#5c6c80', '#70808c', '#94a09c', '#a0a8a0'], ['#4a4458', '#645a62', '#8c7c70', '#887e78'], ['#26323e', '#36444a', '#526058', '#58645c']], soil: ['#231a2a', '#3c2c38', '#5c4444', '#82624e', '#a8845c', '#cca874', '#ecd29c'], grass: ['#4a3438', '#6d4c42', '#97704c', '#c49a5f', '#e8c88c'], blades: 0, bricks: true, gloom: 0.14, light: 0xccd4dc },
  ROME,
  { ...ROME, name: 'rim-vila', sky: ['#4a86c4', '#93bfd6', '#d8dfd0', '#fbe0b0', '#fbc48c'], sun: { tint: 0xffe8c0, x: 0.68, y: 230, alpha: 1 }, grass: PAVED, blades: 0.1 },
  { ...ROME, name: 'rim-forum', sky: ['#4470b4', '#8f9fce', '#e0b4b4', '#fbc890', '#ffe0a0'], sun: { tint: 0xffd8a0, x: 0.5, y: 300, alpha: 1 }, clouds: 0xffe0d0, light: 0xfff0e0, grass: PAVED, blades: 0.1 },
  { ...ROME, name: 'rim-vjetar', sky: ['#4a5478', '#6d7896', '#95a0ae', '#bcbcb4', '#d6ccb4'], sun: { tint: 0xd8dce8, x: 0.4, y: 200, alpha: 0.5 }, clouds: 0x9aa2b8, mountains: ['#626a88', '#767e98', '#949aac', '#b4b6bc'],
    forests: [['#6c6884', '#7f7a90', '#9d969e', '#a8a2a6'], ['#6e4c5c', '#855c62', '#a67c74', '#a08682'], ['#26444c', '#335652', '#54735a', '#667c70']], gloom: 0.16, light: 0xc4cadc },
  { ...HALL, name: 'rim-terme', sky: ['#173e54', '#226074', '#35848c', '#66aca4', '#a6d2bc'], forests: [['#123044', '#1b4458', '#2a6070', '#2a6070'], ['#1b4658', '#286476', '#439096', '#439096'], ['#0f2436', '#163446', '#24505e', '#24505e']],
    cave: ['#0f2234', '#173448', '#245060', '#3a7078', '#5c9490'], soil: ['#1a2440', '#2c3c5a', '#486078', '#6c8c98', '#98b8b4', '#c6dcca', '#eef8e4'], gloom: 0.08, light: 0xd8f0ea },
  { ...HALL, name: 'rim-skladiste', sky: ['#2a1a30', '#442838', '#643c40', '#8c5a48', '#b48058'], forests: [['#221428', '#341e32', '#4e2e3a', '#4e2e3a'], ['#3a2234', '#54323c', '#7c4e48', '#7c4e48'], ['#180e20', '#26162a', '#3a2232', '#3a2232']], gloom: 0.14, light: 0xecd0b8 },
  { ...HALL, name: 'rim-katakombe', sky: ['#120e24', '#1e1834', '#302646', '#483858', '#645068'], forests: [['#100c20', '#1c162e', '#2c2240', '#2c2240'], ['#1e1832', '#2e2444', '#483a5c', '#483a5c'], ['#0a0818', '#141024', '#221a34', '#221a34']],
    soil: ['#141228', '#262040', '#403456', '#5e4e6c', '#80708a', '#a898a8', '#d4c8c8'], grass: ['#3c3454', '#584c6c', '#80708a', '#aa9caa', '#d8ccc8'], cave: ['#0c0a1c', '#181430', '#282042', '#3e3256', '#564668'], gloom: 0.3, light: 0xa89cc4 },
  { ...ROME, name: 'rim-noc', sky: ['#0c1030', '#181e4c', '#2c3468', '#4a4e84', '#7a7098'], sun: { tint: 0xb8d0ff, x: 0.28, y: 140, alpha: 0.85, night: true }, clouds: 0x565f94, mountains: ['#2c3260', '#3a4070', '#525486', '#7672a0'],
    forests: [['#2c2c5a', '#383668', '#50497a', '#4c4674'], ['#30234c', '#42305a', '#62486c', '#54406a'], ['#141c3a', '#1c2848', '#2e3e5c', '#283654']], soil: ['#14122c', '#24203e', '#3a3456', '#56506e', '#767088', '#9c96a6', '#c6c2c8'], grass: ['#26344e', '#34485e', '#4c6474', '#7690a0', '#b4c8cc'],
    water: ['#0e1c3c', '#162c54', '#234574', '#3f6f9c', '#a9cfe8'], gloom: 0.38, light: 0x7c88c0 },
  { ...ROME, name: 'rim-arena', sky: ['#4c4484', '#8a5c94', '#d07a84', '#f7a870', '#ffd890'], sun: { tint: 0xffb888, x: 0.5, y: 320, alpha: 1 }, clouds: 0xffc8b8, mountains: ['#744e80', '#935f86', '#c27e86', '#f2aa86'],
    forests: [['#9c6686', '#b47686', '#d69488', '#dea08a'], ['#7c4668', '#9a566c', '#c67a74', '#b87678'], ['#3e3856', '#524660', '#7c6266', '#765a66']], grass: ['#8a5f55', '#b58562', '#dcae72', '#f3d08c', '#fdeec0'], blades: 0.15, gloom: 0.1, light: 0xf0c4c0 },
  VILLAGE, EGYPT,
  { ...EGYPT, name: 'nil', grass: ['#2f5a45', '#4a7f4c', '#7ba653', '#b6c868', '#eee29a'], blades: 0.9 },
  { ...EGYPT, name: 'trznica', sky: ['#3a78b8', '#7fb6cc', '#cfdcbd', '#fbd9a0', '#f7b07c'], sun: { tint: 0xffe6c0, x: 0.3, y: 240, alpha: 1 } },
  { ...EGYPT, name: 'oluja', sky: ['#a8794f', '#c4925c', '#d9ac6c', '#e6c083', '#edcf98'], sun: { tint: 0xffd9a0, x: 0.6, y: 190, alpha: 0.45 }, clouds: 0xe0b880,
    mountains: ['#b58a5e', '#c4996a', '#d1a878', '#dcb888'], forests: [['#b98f60', '#c59b69', '#d0a873', '#d6b07c'], ['#9d774f', '#ae875a', '#c09a68', '#c39f6e'], ['#80633f', '#92734a', '#aa8a5a', '#a98a5c']], gloom: 0.12, light: 0xf2dcb4 },
  { ...EGYPT, name: 'sumrak', sky: ['#3d3f7a', '#7a5a92', '#c9708a', '#f59a72', '#ffd08a'], sun: { tint: 0xffb080, x: 0.7, y: 330, alpha: 1 }, clouds: 0xffc0b0,
    mountains: ['#6d4d7c', '#8f5f82', '#c17f82', '#f0a882'], forests: [['#9a6486', '#b17585', '#d39187', '#dd9c86'], ['#6f4a6e', '#875a70', '#b07a74', '#a8706f'], ['#443a5c', '#574863', '#7e6468', '#785a68']], gloom: 0.15, light: 0xe6b8c4 },
  { ...EGYPT, name: 'noc', sky: ['#0d1230', '#17204a', '#263767', '#3f5283', '#6a759a'], sun: { tint: 0xb8d0ff, x: 0.72, y: 150, alpha: 0.85, night: true }, clouds: 0x5a6a9c,
    mountains: ['#2a3560', '#34426f', '#465884', '#6a7ca4'], forests: [['#2f3b66', '#384672', '#4a5a86', '#44547f'], ['#222c52', '#2a365f', '#3b4974', '#35426c'], ['#171f3e', '#1e294b', '#2d3b60', '#28355a']],
    soil: ['#12122a', '#1e1c3a', '#332c50', '#4c4366', '#69607f', '#8b849c', '#b3aebd'], grass: ['#35345a', '#4b4a70', '#67688c', '#8a8eab', '#bcc4d6'],
    water: ['#0e1c3c', '#162c54', '#234574', '#3f6f9c', '#a9cfe8'], gloom: 0.4, light: 0x7484bc },
  { ...EGYPT, name: 'zora', sky: ['#35508f', '#7585b5', '#d9a0a8', '#fbc48e', '#ffe6a8'], sun: { tint: 0xffd0a0, x: 0.5, y: 330, alpha: 1 }, clouds: 0xffd8c8,
    mountains: ['#8d6c86', '#b0828a', '#dba48c', '#fbd29c'], forests: [['#b58a92', '#c99a92', '#e6b896', '#e9bf9c'], ['#8c6a74', '#a57d78', '#cb9f80', '#c69a80'], ['#5a5266', '#6d626a', '#9a8670', '#917868']], gloom: 0.06, light: 0xf6d2c4 },
];
export function themeOf(name: string): Palette {
  const found = THEMES.find((t) => t.name === name);
  if (!found) throw new Error(`Nepoznata tema "${name}".`);
  return found;
}
