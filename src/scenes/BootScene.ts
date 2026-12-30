import Phaser from 'phaser';
import { egyptProps } from '../art/egypt';
import { northProps } from '../art/north';
import { greeceProps } from '../art/greece';
import { addChariots } from '../art/horse';
import { defenseProps } from '../art/defense';
import { eastProps } from '../art/east';
import { nightProps } from '../art/night';
import { americaProps } from '../art/america';
import { britainProps } from '../art/britain';
import { romeProps } from '../art/rome';
import { buildProps } from '../art/props';
import { LEVELS as ALL_LEVELS } from '../config/worlds';
import { INK } from '../config/theme';
import { HERO_PIXEL } from '../config/balance';
import { addFigure, addLazy, addSource, bakeFigure, canvas, drawHead, figure, hasSource, pixelate, source } from '../systems/pixel';

/** Strip-natpisi: riječ, boje oblaka (rub, sredina, sjaj) i veličina. */
const POWS: [string, [string, string, string], number][] = [
  ['TRAS!', ['#b87a32', '#f0ab3c', '#ffe07a'], 1.05], ['BUM!', ['#862440', '#d8433f', '#ff9a62'], 1.15], ['KRC!', ['#83301f', '#d9743c', '#ffc27a'], 0.85],
  ['ŠIC!', ['#1f4a48', '#3f9a58', '#a8dc72'], 0.9], ['TUP!', ['#83301f', '#cc5526', '#ffa45c'], 0.9], ['ŠKLJOC!', ['#173c56', '#2a8a90', '#8fe6cf'], 1.15],
  ['BAM!', ['#862440', '#e0603f', '#ffc27a'], 0.95], ['DONG!', ['#2b3350', '#6d7ea6', '#dfe8f5'], 1.05], ['FIJU!', ['#a8642e', '#ffc62b', '#fff3b8'], 1.15], ['JAO!', ['#4a1238', '#bb3159', '#ff9ab0'], 0.9],
  ['HAP!', ['#2d6b4c', '#5fae4a', '#d8f0a0'], 0.9], ['KRAK!', ['#472d36', '#a8652f', '#ffd889'], 1.15], ['VRUUM!', ['#6a1a34', '#d8433f', '#ffc27a'], 1.2],
  ['GA-GA!', ['#83301f', '#f0903c', '#fff0c0'], 1.1], ['DIN-DON!', ['#a8642e', '#ffc62b', '#fff3b8'], 1.25], ['KABUM!', ['#83301f', '#f0702c', '#fff0a0'], 1.3], ['PUK!', ['#1f4a78', '#4a9cc8', '#e0f8ff'], 1.05], ['KRC-KRC!', ['#1f4a78', '#5aa8d0', '#f0fcff'], 1.2], ['PUF!', ['#6a5a48', '#b8a684', '#fff4d8'], 0.95], ['UUUU!', ['#173c56', '#2a8a80', '#b8fff0'], 1.1], ['KVRC!', ['#83301f', '#c97a3c', '#ffd89a'], 0.95], ['PSSST!', ['#2b3350', '#8292b0', '#f2f7ff'], 1.1], ['TRES!', ['#6a1a34', '#d8433f', '#ffc27a'], 1.2],
  ['BUM-BUM!', ['#7d4a2a', '#e8b13c', '#fff7c8'], 1.15],
['TUTUUU!', ['#7d4a2a', '#e8b13c', '#ffe07a'], 1.1], ['HOP!', ['#83301f', '#c97a3c', '#ffd89a'], 0.85], ['GNJEC!', ['#1f4a48', '#3f9a58', '#d8f0a0'], 0.95],
['DUM!', ['#4a1428', '#c83c3c', '#ffac74'], 0.95], ['GONGGG!', ['#7d4a2a', '#e8b13c', '#fff7c8'], 1.25], ['ŠUUU!', ['#14303c', '#2f8468', '#a8dc94'], 1],
  ['PLJUS!', ['#163a5c', '#2f7fc0', '#a8e0f2'], 1.15],
];

/** Crtani likovi: SVG dijelovi koji se u igri slažu, okreću i pretvaraju u sitne piksele. */
const PARTS = ['glava-bez', 'oci', 'zjenice', 'nos', 'trup', 'noga', 'ruka'];
const FIGURES = [...PARTS.map((p) => `xiretsa-${p}`), ...PARTS.map((p) => `xilebo-${p}`), 'xiretsa-krilo', 'xiretsa-torbica', 'mac', 'druid', 'cezar',
  'legionar-glava', 'legionar-trup', 'legionar-noga', 'legionar-ruka', 'bacac-glava', 'bacac-trup', 'bacac-ruka', 'koplje', 'stit',
  'nacrtis', 'kleopatra', 'nadzornik', 'skarabej', 'krokodil-mir', 'krokodil-ugriz', 'guska', 'sob', 'pisar', 'bacva', 'jazavac', 'cajomir', 'carinik',
  'gladijator-glava', 'gladijator-trup', 'gladijator-ruka', 'grmalj-glava', 'grmalj-trup', 'grmalj-ruka', 'toljaga',
  'gusar-glava', 'gusar-trup', 'gusar-ruka', 'bomba', 'rakun', 'vodicica', 'kapetan', 'bizon',
  'mumija-glava', 'mumija-trup', 'mumija-ruka', 'mumija-noga', 'katapult-baza', 'katapult-ruka', 'skorpion',
  'viking-glava', 'viking-trup', 'viking-ruka', 'sjekira', 'lisica', 'sigrun', 'drhtimir', 'ledobrad',
  'hrvac-glava', 'hrvac-trup', 'hrvac-ruka', 'hrvac-lopta', 'kornjaca', 'varalikos', 'varalikos-stoji', 'kasnokles', 'talija',
  'trubac-glava', 'trubac-trup', 'trubac-ruka', 'rog', 'jez', 'general', 'keksimir',
  'sjenka-glava', 'sjenka-trup', 'sjenka-ruka', 'rakovica', 'lian', 'carica', 'vojskovodja', 'brutalius'];
const LEVELS = ALL_LEVELS.map((l) => l.id);

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    const bar = document.getElementById('ucitavanje');
    this.load.on('progress', (part: number) => bar?.style.setProperty('--napredak', String(part * 0.8)));
    this.load.on('loaderror', (file: { key: string }) => console.error(`Nije učitano: ${file.key}`));
    for (const id of LEVELS) this.load.json(id, `levels/${id}.json`);
    for (const name of FIGURES) this.load.svg(`lik:${name}`, `assets/likovi/${name}.svg`);
  }

  async create() {
    // Natpisi u igri crtaju se na platno, pa font mora biti spreman prije levela.
    await document.fonts.load('40px "Jersey 10"', 'BUMŠČ').catch(() => {});
    for (const name of FIGURES) addFigure(name, this.textures.get(`lik:${name}`).getSourceImage() as HTMLImageElement);
    this.bakePeople();
    addChariots();
    // Predmeti svih svjetova samo se prijave; svaki se nacrta kad ga prvi put zatreba slika na ekranu.
    for (const props of [buildProps(), egyptProps(), romeProps(), britainProps(), americaProps(), nightProps(), northProps(), greeceProps(), defenseProps(), eastProps()]) for (const [name, draw] of Object.entries(props)) addLazy(name, draw);
    const { textures } = this, find = textures.get.bind(textures);
    textures.get = (key) => {
      if (typeof key === 'string' && !textures.exists(key) && hasSource(key)) textures.addCanvas(key, source(key));
      return find(key);
    };
    // Natpisi su dvaput smanjeni (za 10 pa za još 15 %), da ne prekrivaju borbu.
    for (const [word, colors, size] of POWS) addLazy(`pow:${word}`, () => this.bakePow(word, colors, size * 0.765));
    this.scene.start('level');
  }

  /** Lica za sučelje te druid i Cezar, koji se ne slažu od dijelova. */
  private bakePeople() {
    for (const hero of ['xiretsa', 'xilebo'] as const) {
      addSource(`${hero}-lice`, bakeFigure(54, 48, (g) => { g.translate(hero === 'xiretsa' ? 25 : 27, 44); g.scale(0.4, 0.4); drawHead(g, hero); }));
    }
    const whole = (name: string, units: number) => {
      const { img, w, h } = figure(name), f = units / h / HERO_PIXEL;
      addLazy(name, () => bakeFigure(Math.ceil(w * f) + 2, Math.ceil(h * f) + 1, (g) => g.drawImage(img, 1, 1, w * f, h * f)));
    };
    whole('druid', 150); whole('cezar', 178); whole('mac', 60);
    whole('nacrtis', 158); whole('kleopatra', 150); whole('nadzornik', 104);
    whole('lian', 146); whole('carica', 168); whole('vojskovodja', 172); whole('brutalius', 168); whole('general', 128); whole('keksimir', 140); whole('varalikos', 178); whole('varalikos-stoji', 140); whole('kasnokles', 152); whole('talija', 150); whole('hrvac-lopta', 70);
    whole('guska', 78); whole('sob', 96); whole('sigrun', 152); whole('drhtimir', 128); whole('ledobrad', 224); whole('sjekira', 60); whole('vodicica', 152); whole('kapetan', 158); whole('bizon', 120); whole('bomba', 44); whole('cajomir', 158); whole('carinik', 122); whole('bacva', 62);
    // Oštećena bačva: pukotine preko istog crteža.
    for (const [i, cracks] of [[[30, 10, 24, 38, 38, 56]], [[30, 10, 24, 38, 38, 56], [70, 90, 76, 60, 60, 44, 70, 24]]].entries()) {
      const { img } = figure('bacva'), f = 62 / 100 / HERO_PIXEL;
      addLazy(`bacva-${i + 1}`, () => bakeFigure(Math.ceil(100 * f) + 2, Math.ceil(100 * f) + 1, (g) => {
        g.drawImage(img, 1, 1, 100 * f, 100 * f);
        g.strokeStyle = INK; g.lineWidth = 5 * f; g.lineJoin = 'round';
        for (const c of cracks) { g.beginPath(); for (let k = 0; k < c.length; k += 2) g.lineTo(1 + c[k] * f, 1 + c[k + 1] * f); g.stroke(); }
      }));
    }
    whole('pisar', 160);
    // Ledobrad do pasa u ledu: donji dio je odrezan na rubu rupe.
    addLazy('ledobrad-pas', () => {
      const full = source('ledobrad'), waist = canvas(full.width, full.height - 56);
      waist.getContext('2d')!.drawImage(full, 0, 0);
      return waist;
    });
    whole('krokodil-mir', 58); whole('krokodil-ugriz', 87);
  }

  /** Natpis se nacrta glatko, a onda kao cijela slika prijeđe u piksele. */
  private bakePow(word: string, [edge, body, shine]: [string, string, string], size: number) {
    const K = 4, w = Math.round(84 * size), h = Math.round(62 * size);
    const big = canvas(w * K, h * K), g = big.getContext('2d')!;
    const star = (k: number, color: string) => {
      g.beginPath();
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2, r = (i % 2 ? 0.66 : i % 4 ? 0.86 : 1) * k;
        g.lineTo(big.width / 2 + Math.cos(a) * r * big.width * 0.49, big.height / 2 + Math.sin(a) * r * big.height * 0.49);
      }
      g.fillStyle = color;
      g.fill();
    };
    star(1, INK); star(0.93, edge); star(0.84, body); star(0.6, shine);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'miter';
    let px = 150;
    do g.font = `${(px -= 2)}px "Jersey 10"`; while (g.measureText(word).width > big.width * 0.8);
    g.strokeStyle = g.fillStyle = INK;
    g.lineWidth = 18;
    g.strokeText(word, big.width / 2, big.height / 2);
    g.fillText(word, big.width / 2, big.height / 2 + 6);
    g.fillStyle = '#ffffff';
    g.fillText(word, big.width / 2, big.height / 2);
    return pixelate(big, w, h, K);
  }
}
