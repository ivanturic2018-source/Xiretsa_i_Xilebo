import { shopOpensAfter } from './economy';
import type { Panel } from './story';
import { EGYPT_INTRO, EGYPT_OUTRO, INTRO, OUTRO, ROME_INTRO, ROME_OUTRO, BRITAIN_INTRO, BRITAIN_OUTRO, AMERICA_INTRO, AMERICA_OUTRO, NIGHT_INTRO, NIGHT_OUTRO, NORTH_INTRO, NORTH_OUTRO, GREECE_INTRO, GREECE_OUTRO, DEFENSE_INTRO, DEFENSE_OUTRO, EAST_INTRO, EAST_OUTRO } from './story';

export interface LevelInfo {
  id: string; name: string;
  /** Broj na karti. */
  mark: string;
  boss?: boolean;
  /** Nakon ovog levela otvara se trgovina. */
  shop?: boolean;
}
export interface WorldInfo { id: string; name: string; levels: LevelInfo[]; intro: Panel[]; outro: Panel[]; victory: string }

const names = (world: number, list: string[]): LevelInfo[] =>
  list.map((name, i) => ({ id: `${world}-${i + 1}`, name, mark: String(i + 1), boss: i === list.length - 1, shop: shopOpensAfter(i + 1, list.length) }));

export const WORLDS: WorldInfo[] = [
  { id: 'prolog', name: 'Prolog', levels: [{ id: 'probni-level', name: 'Seoski poligon', mark: 'P', shop: true }], intro: INTRO, outro: OUTRO, victory: 'Napitak je spreman!' },
  {
    id: 'egipat', name: 'Egipat, palača na rok', intro: EGYPT_INTRO, outro: EGYPT_OUTRO, victory: 'Palača je spašena!',
    levels: names(1, ['Luka na Nilu', 'Kamenolom', 'Splavi među krokodilima', 'Skele', 'Pješčana oluja', 'Sabotirano gradilište', 'Tržnica tkanina', 'Legija na vratima', 'Zadnja noć gradnje', 'Zavidni nadzornik']),
  },
  {
    id: 'rim', name: 'Rim, dvanaest kušnji', intro: ROME_INTRO, outro: ROME_OUTRO, victory: 'Sve su kušnje položene!',
    levels: names(2, ['Utrka po akvaduktu', 'Zagonetka mozaika', 'Odbjegle guske na Forumu', 'Parne kupelji', 'Svjetiljka na vjetru', 'Labirint skladišta', 'Penjanje na slavoluk', 'Zvona i noćna straža', 'Katakombe i opsadna kula', 'Mehanički kolos']),
  },
  {
    id: 'britanija', name: 'Britanija, bačva preko mora', intro: BRITAIN_INTRO, outro: BRITAIN_OUTRO, victory: 'Bačva je stigla!',
    levels: names(3, ['Prijelaz kanala', 'Bijele litice', 'Magleni putovi', 'Krovovi Londiniuma', 'Rimsko skladište', 'Bijeg pred rojem', 'Podzemne tamnice', 'Splavarenje Temzom', 'Opsjednuto selo', 'Carinik Grabežije']),
  },
  {
    id: 'amerika', name: 'Amerika, s onu stranu oceana', intro: AMERICA_INTRO, outro: AMERICA_OUTRO, victory: 'Druid je spašen!',
    levels: names(4, ['Potjera morem', 'Oluja', 'Nepoznata obala', 'Velika šuma', 'Brzaci', 'Prerija u trku', 'Kanjon', 'Planinski prijelaz', 'Skriveni tabor otmičara', 'Kapetan Crnozub']),
  },
  {
    id: 'noc', name: 'Egipat, noć sabotera', intro: NIGHT_INTRO, outro: NIGHT_OUTRO, victory: 'Palača je obranjena!',
    levels: names(5, ['Noćna pustinja', 'Ulaz u piramidu', 'Dvorana zamki', 'Zrcala i svjetlo', 'Bijeg iz zatočeništva', 'Podzemna rijeka', 'Kiša kamenja', 'Lov na katapulte', 'Obrana palače', 'Opsadna tvrđava']),
  },
  {
    id: 'sjever', name: 'Sjever, među ledom', intro: NORTH_INTRO, outro: NORTH_OUTRO, victory: 'Rođak je spašen!',
    levels: names(6, ['Hladno more', 'Ledena obala', 'Borova šuma', 'Vikinško selo', 'Snježna lavina', 'Špilja siga', 'Polarna svjetlost', 'Pucajući fjord', 'Uspon na liticu', 'Poglavica Ledobrad']),
  },
  {
    id: 'grcka', name: 'Grčka, igre u Olimpiji', intro: GREECE_INTRO, outro: GREECE_OUTRO, victory: 'Igre su osvojene!',
    levels: names(7, ['Put do Olimpije', 'Maslinici', 'Trening', 'Skok udalj', 'Bacanje diska', 'Plivačka utrka', 'Mramorni hram', 'Noć varalica', 'Utrka dvokolica', 'Varalikos']),
  },
  {
    id: 'obrana', name: 'Britanija, druga obrana otoka', intro: DEFENSE_INTRO, outro: DEFENSE_OUTRO, victory: 'Otok je obranjen!',
    levels: names(8, ['Iskrcavanje', 'Živice i polja', 'Kameni krug', 'Blatni teren', 'Gradska straža', 'Rimski tabor', 'Sjevernjački brod', 'Mostovi preko Temze', 'Zadnja crta obrane', 'General Naredbius']),
  },
  {
    id: 'istok', name: 'Daleki istok, carstvo u opasnosti', intro: EAST_INTRO, outro: EAST_OUTRO, victory: 'Kraj! Svijet je spašen.',
    levels: names(9, ['Put svile', 'Pustinjski karavan', 'Bambusova šuma', 'Rižina polja', 'Grad lampiona', 'Veliki zid', 'Radionica vatrometa', 'Dvorski vrtovi', 'Tamnica carice', 'Prijestolna dvorana']),
  },
];
export const LEVELS: LevelInfo[] = WORLDS.flatMap((w) => w.levels);
export const levelInfo = (id: string) => LEVELS.find((l) => l.id === id)!;
export const worldOf = (id: string) => WORLDS.find((w) => w.levels.some((l) => l.id === id))!;
export const nextLevel = (id: string): LevelInfo | undefined => LEVELS[LEVELS.findIndex((l) => l.id === id) + 1];
/** Level je otključan kad je prijeđen prethodni. */
export const isOpen = (id: string, done: Record<string, number>) => {
  const i = LEVELS.findIndex((l) => l.id === id);
  return i === 0 || LEVELS[i - 1].id in done;
};
export const shopIsOpen = (done: Record<string, number>) => LEVELS.some((l) => l.shop && l.id in done);
