import { ENEMIES, TILE } from '../config/balance';
import { PLATFORM_KINDS } from './platforms';
import { COINS } from '../config/economy';

/** Dio formata Tiled JSON koji igra koristi. */
interface TiledProp { name: string; value: unknown }
interface TiledObject {
  id: number; name: string; type?: string; class?: string;
  x: number; y: number; width: number; height: number;
  properties?: TiledProp[];
}
interface TiledLayer {
  name: string; type: string; width?: number; height?: number;
  data?: number[]; objects?: TiledObject[];
}
export interface TiledMap {
  width: number; height: number; tilewidth: number;
  layers: TiledLayer[]; properties?: TiledProp[];
}

export const Cell = { Empty: 0, Ground: 1, Stone: 2, OneWay: 3, Cave: 4 } as const;

export interface LevelObject {
  id: number; kind: string;
  x: number; y: number; w: number; h: number;
  props: Record<string, unknown>;
}

export interface Level {
  name: string;
  /** Jednokratna nagrada za prvi prolazak. */
  reward: number;
  /** Izgled i snaga vjetra (0 = nema oluje; negativno puše ulijevo). */
  theme: string;
  wind: number;
  /** Posebno pravilo levela: 'utrka', 'potjera' (roj pčela), 'stampedo' (bizoni), 'kugla' (kamena kugla), 'kisa' (padaju kamenovi), 'lavina', 'plivanje' i 'dvokolica' (suparnik za petama; na dvokolici junak juri sam), 'fitilj' (iskre) ili 'svjetiljka'. */
  rule: string;
  /** Magla skriva neprijatelje dok im se junak ne približi. */
  fog: boolean;
  /** Paluba broda koja se ljulja. */
  sway: boolean;
  /** Natjecanje: iz vrčeva nikad ne ispadne napitak. */
  clean: boolean;
  /** Koliko je mračno, od 0 do 1. */
  dark: number;
  /** 0-1 unutar svijeta, i redni broj svijeta. */
  hardness: number; world: number;
  cols: number; rows: number;
  width: number; height: number;
  /** Čvrste pločice i jednosmjerne police. */
  cells: number[];
  /** Samo ukras iza junaka. */
  back: number[];
  objects: LevelObject[];
  spawn: { x: number; y: number };
}

const OBJECT_KINDS = new Set([
  'spawn', 'goal', 'checkpoint', 'sign', 'wall', 'floor', 'vine', 'pot', 'block', 'lever', 'gate', 'hut', 'talk',
  'rock', 'coin', 'amulet', 'potion', 'enemy',
  'platform', 'plate', 'arena', 'boss',
  'para', 'ploca', 'mozaik', 'tor', 'guska', 'zeravnik', 'kljuc', 'kula', 'bacva', 'lijana',
  'baklja', 'zrcalo', 'izvor', 'kristal', 'strijelac', 'gradnja',
  'led', 'zmaj', 'siga',
  'daska', 'disk', 'meta', 'bazen', 'meduza', 'lopta', 'naprava', 'blato', 'bambus', 'kosina', 'gong',
]);

const toProps = (list?: TiledProp[]) =>
  Object.fromEntries((list ?? []).map((p) => [p.name, p.value]));

/** Pretvara Tiled JSON u podatke za igru. Baca jasnu grešku ako level nije ispravan. */
export function parseLevel(map: TiledMap): Level {
  const layer = (name: string) => map.layers.find((l) => l.name === name);
  const solid = layer('teren');
  const objectLayer = layer('objekti');
  if (map.tilewidth !== TILE) throw new Error(`Level mora imati pločice od ${TILE} px.`);
  if (!solid?.data) throw new Error('Levelu nedostaje sloj pločica "teren".');
  if (!objectLayer?.objects) throw new Error('Levelu nedostaje sloj objekata "objekti".');
  if (solid.data.length !== map.width * map.height) throw new Error('Sloj "teren" ima krivi broj pločica.');

  const objects = objectLayer.objects.map((o): LevelObject => {
    const kind = o.type || o.class || '';
    if (!OBJECT_KINDS.has(kind)) throw new Error(`Objekt ${o.id} ima nepoznatu vrstu "${kind}".`);
    return { id: o.id, kind, x: o.x, y: o.y, w: o.width, h: o.height, props: toProps(o.properties) };
  });
  const gates = new Set(objects.filter((o) => o.kind === 'gate' || o.kind === 'platform').map((o) => o.props.key));
  for (const o of objects) {
    if (['lever', 'plate', 'arena', 'mozaik', 'tor', 'kljuc', 'kula', 'kristal', 'meta'].includes(o.kind) && !gates.has(o.props.key)) throw new Error(`Objekt ${o.id} (${o.kind}) ne pokreće ništa.`);
  }
  for (const o of objects) {
    if (o.kind === 'enemy' && !(String(o.props.vrsta) in ENEMIES)) throw new Error(`Neprijatelj ${o.id} ima nepoznatu vrstu "${o.props.vrsta}".`);
  }
  for (const o of objects) {
    if (o.kind === 'platform' && !PLATFORM_KINDS.includes(String(o.props.vrsta))) throw new Error(`Platforma ${o.id} ima nepoznatu vrstu "${o.props.vrsta}".`);
  }
  const count = (kind: string) => objects.filter((o) => o.kind === kind).length;
  if (count('coin') > COINS.perLevel) throw new Error(`Level smije imati najviše ${COINS.perLevel} novčića.`);
  if (count('amulet') > COINS.amulets) throw new Error(`Level smije imati najviše ${COINS.amulets} amuleta.`);
  if (count('boss') && !objects.some((o) => o.kind === 'gate' && o.props.key === 'boss')) throw new Error('Iza bossa moraju biti vrata s oznakom "boss".');
  const spawn = objects.find((o) => o.kind === 'spawn');
  if (!spawn) throw new Error('Levelu nedostaje "spawn".');
  if (!objects.some((o) => o.kind === 'goal')) throw new Error('Levelu nedostaje "goal".');

  return {
    name: String(toProps(map.properties).naziv ?? 'Bez naziva'),
    reward: Number(toProps(map.properties).nagrada ?? 0),
    theme: String(toProps(map.properties).tema ?? 'selo'),
    wind: Number(toProps(map.properties).vjetar ?? 0),
    hardness: Math.max(0, Math.min(1, Number(toProps(map.properties).tezina ?? 0))),
    world: Number(toProps(map.properties).svijet ?? 1),
    rule: String(toProps(map.properties).pravilo ?? ''),
    fog: Number(toProps(map.properties).magla ?? 0) > 0,
    sway: Number(toProps(map.properties).ljuljanje ?? 0) > 0,
    clean: Number(toProps(map.properties).cisto ?? 0) > 0,
    dark: Number(toProps(map.properties).mrak ?? 0),
    cols: map.width, rows: map.height,
    width: map.width * TILE, height: map.height * TILE,
    cells: solid.data,
    back: layer('pozadina')?.data ?? new Array(solid.data.length).fill(0),
    objects,
    spawn: { x: spawn.x + spawn.w / 2, y: spawn.y + spawn.h },
  };
}
