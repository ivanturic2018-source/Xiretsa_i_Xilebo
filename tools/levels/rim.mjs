import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 2, ...extra });
  build(l);
  if (n < 10) l.promote(['legionar', 'stitonosa'], 'gladijator', [2, 2, 3, 3, 3, 4, 4, 5, 5][n - 1], n === 1 ? ['xiretsa', 'Gladijator! Kad skoči, provuci se ispod njega.'] : undefined);
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];

/** Svijet 2: svaka kušnja ima vlastito pravilo, a težina raste do kolosa. */
export const rome = [
  make('2-1', 'Utrka po akvaduktu', 'rim', (l) => l.start()
    .sign('Pustili su vodu! Trči ispred vala. Na svakoj kontrolnoj točki imaš predah.', -2).flat(7).gap(3).flat(9, { enemies: [S(5)] }).up(2).flat(6).gap(6, [[2, 0]]).flat(8, { enemies: [L(5)] })
    .down(2).flat(5).crumbling(1).flat(8, { enemies: [S(4)] }).pots(1).wall().flat(8, { enemies: [L(4)] }).ledge().tunnel(4).flat(7).check()
    .talk('xilebo', 'Zašto trčimo? Kupanje je zdravo!').flat(7, { enemies: [S(4)] }).up(2).flat(6).up(2).flat(8, { enemies: [B(6)] }).gap(3).flat(6).gap(6, [[2, -1]]).up(1).flat(8, { enemies: [L(4)] })
    .crumbling(1).flat(7).descend(17, { niche: true }).flat(6).gap(3).flat(8, { enemies: [T(5)] }).check()
    .pots(2).flat(8, { enemies: [L(3), L(5)] }).awning(5).flat(7).crumbling(1).flat(8, { enemies: [S(3), S(5)] }).gap(3).flat(6).descend(17).wall().flat(7, { enemies: [L(4)] })
    .skyLedge().gap(6, [[2, 0]]).flat(9, { enemies: [T(5)] }).finish(), { pravilo: 'utrka' }),

  make('2-2', 'Zagonetka mozaika', 'rim-vila', (l) => l.start()
    .sign('Stani na ploče redom koji je na zidu. Pogrešna ploča briše niz, a preskočena ne.', -2).flat(5).mosaic([1, 2]).flat(8, { enemies: [L(5)] })
    .up(2).flat(6).scaffold(9, { speed: 120 }).flat(8, { enemies: [S(3), B(6)] }).mosaic([2, 1, 3]).pots(2).flat(9, { enemies: [L(4), L(6)] }).ledge().descend(17).crumbling(1).flat(7, { enemies: [T(4)] })
    .check().talk('xiretsa', 'Tko pločice slaže ovako, taj nije popločavao kupaonicu.').lift(6).flat(8, { enemies: [L(5)] }).mosaic([3, 1, 2]).flat(6).descend(17, { niche: true }).plate(5).flat(8, { enemies: [L(3), S(5)] })
    .crumbling(2).pots(1).flat(9, { enemies: [T(4), B(7)] }).check().mosaic([2, 4, 1, 3]).flat(7, { enemies: [L(4)] }).skyLedge().wall().flat(6).awnings(1).flat(8, { enemies: [L(5)] })
    .mosaic([4, 2, 3, 1]).flat(8, { enemies: [T(4), S(6)] }).finish()),

  make('2-3', 'Odbjegle guske na Forumu', 'rim-forum', (l) => l.start()
    .sign('Pohvataj sve guske da se vrata otvore. Stjerana u kut, guska se na tren zaustavi.', -2).flat(5).pen(14, [6]).flat(8, { enemies: [L(5)] })
    .up(2).flat(6).pen(16, [5, 11], [S(8)]).flat(7, { enemies: [L(4)] }).scaffold(10, { speed: 130 }).pots(2).flat(9, { enemies: [L(4), T(6)] }).ledge().descend(17).check()
    .talk('xilebo', 'Samo ću ih zagrliti. Možda malo začiniti.').crumbling(1).flat(8, { enemies: [S(3), S(5)] }).pen(18, [5, 10, 14], [L(8)]).flat(6).lift(6).flat(8, { enemies: [B(6)] }).awnings(1).flat(8, { enemies: [L(5)] })
    .descend(17, { niche: true }).pots(1).wall().flat(8, { enemies: [T(4)] }).check().gap(6, [[2, 0]]).flat(7).skyLedge().crumbling(2).flat(9, { enemies: [L(3), L(6)] })
    .pen(20, [6, 10, 13, 16], [T(8), S(12)]).flat(8, { enemies: [L(4), B(6)] }).finish()),

  make('2-4', 'Parne kupelji', 'rim-terme', (l) => l.start()
    .sign('Bijela para te diže. Vrela, crvena para prži: pričekaj da utihne.', -2).flat(5).steamLift(5).flat(7, { enemies: [L(4)] }).vents(2).flat(8, { enemies: [S(3), S(5)] })
    .descend(17).pots(1).flat(7, { enemies: [L(4)] }).vents(3).flat(7).steamLift(7).flat(8, { enemies: [B(6)] }).crumbling(1).flat(7, { enemies: [L(4)] }).ledge().descend(17, { niche: true }).check()
    .talk('xilebo', 'Ako ovdje ima i sapuna, ostajem.').tunnel(5).flat(7).vents(3).pots(2).flat(9, { enemies: [L(3), T(5), L(7, 1)] }).steamLift(6).flat(6).scaffold(10, { speed: 135 }).flat(8, { enemies: [L(4), B(6)] })
    .steamLift(5).flat(7, { enemies: [S(4)] }).descend(17).check().wall().vents(3).flat(8, { enemies: [T(5)] }).skyLedge().crumbling(2).flat(8, { enemies: [L(3), L(5)] })
    .vents(2).flat(6).lift(6).flat(8, { enemies: [L(3), L(5)] }).chamber([S(8, 1), S(9, 1)]).flat(5).descend(17).flat(5).finish()),

  make('2-5', 'Svjetiljka na vjetru', 'rim-vjetar', (l) => l.start()
    .sign('Čuvaj plamen! Kad vjetar zapuše, stani iza zida. Žeravnik ga opet razgori.', -2).brazier().flat(8).shelter().flat(8, { enemies: [L(4), S(6)] }).shelter().flat(5).brazier()
    .up(2).flat(8, { enemies: [S(4), L(6)] }).shelter().gap(3).flat(6).shelter().pots(1).flat(7, { enemies: [L(4)] }).brazier().ledge().wall().flat(8, { enemies: [T(4), S(6)] }).shelter().descend(17).brazier().check()
    .talk('xiretsa', 'Ne puši, Xilebo!').flat(8, { enemies: [S(3), S(5)] }).shelter().crumbling(1).flat(6).shelter().flat(8, { enemies: [L(3), L(5)] }).brazier().lift(6).flat(7, { enemies: [L(4)] }).shelter().flat(7, { enemies: [B(5)] })
    .brazier().descend(17, { niche: true }).flat(4).shelter().pots(2).flat(9, { enemies: [L(3), T(5), L(7, 1)] }).brazier().check().gap(6, [[2, 0]]).flat(5).shelter().flat(8, { enemies: [T(4), B(6)] }).shelter()
    .brazier().skyLedge().brazier().crumbling(1).flat(5).shelter().flat(9, { enemies: [L(3), S(5), L(7, 1)] }).brazier().shelter().finish(), { pravilo: 'svjetiljka', vjetar: -60 }),

  make('2-6', 'Labirint skladišta', 'rim-skladiste', (l) => l.start()
    .sign('Vrata otključava ključ na gornjem katu.', -2).flat(5).vault(24, { block: 'zid', up: [L(9, 1)], down: [S(12)] }).flat(8, { enemies: [L(5)] }).crumbling(1).flat(7, { enemies: [T(4)] })
    .vault(24, { block: 'tunel', up: [S(16)], down: [L(12)] }).pots(2).flat(9, { enemies: [L(3), L(5), B(7)] }).ledge().check().talk('xilebo', 'Skladište bez kobasica. Čemu?')
    .plate(6).flat(7, { enemies: [L(4)] }).vault(26, { block: 'zid', up: [T(16)], down: [L(10), S(14)] }).flat(6).lift(6).flat(8, { enemies: [B(6)] }).descend(17, { niche: true }).lift(6).flat(5).chamber([L(8, 1), S(9, 1)]).flat(5).descend(17).check()
    .arena(14, [L(4), T(8), L(10)]).skyLedge().vault(26, { block: 'tunel', up: [L(16), S(18)], down: [T(12)] }).pots(1).flat(8, { enemies: [L(3), L(5)] }).wall().flat(8, { enemies: [T(4)] }).finish()),

  make('2-7', 'Penjanje na slavoluk', 'rim', (l) => l.start()
    .sign('Sve do vrha! Pad u oknu ne boli, samo se vratiš na dno.', -2).flat(5).shaft(8).flat(8, { enemies: [L(3), L(5)] }).awning(5).flat(8, { enemies: [S(3), B(6)] })
    .crumbling(1).flat(7, { enemies: [L(4)] }).shaft(6).flat(8, { enemies: [T(4), L(6, 1)] }).ledge().pots(2).flat(9, { enemies: [L(3), L(5), B(7)] }).check().talk('xiretsa', 'Odozgo se vidi i naše selo. Skoro.')
    .down(4).flat(5).steamLift(7).flat(7, { enemies: [S(3), S(5)] }).scaffoldPair(11, 3).flat(8, { enemies: [L(5)] }).down(5).flat(5).shaft(8).flat(8, { enemies: [T(4), B(6)] }).wall().flat(6)
    .skyLedge().check().down(6).flat(5).lift(7, { mode: 'poluga' }).pots(1).flat(8, { enemies: [L(3), L(5)] }).crumbling(2).flat(8, { enemies: [T(4), S(6)] }).shaft(6).arena(14, [L(5), T(8), L(10)])
    .flat(4).awning(6).flat(8, { enemies: [L(4), L(6)] }).down(5).descend(29, { niche: true }).flat(8, { enemies: [T(4), L(6)] }).finish(), { redova: 64 }),

  make('2-8', 'Zvona i noćna straža', 'rim-noc', (l) => l.start()
    .sign('Zvona drže samo u svojem taktu. Kad zatrepere, skoči na sljedeće!', -2).flat(6).bells(1).flat(10, { enemies: [L(4), S(6)] }).bells(2).flat(8, { enemies: [S(3), L(5)] })
    .sign('Straža! Prođi kad se svjetlo ugasi.').vents(2, 'straza').flat(8, { enemies: [T(3), L(5)] }).up(2).flat(5).ledge().bells(2).pots(2).flat(9, { enemies: [L(3), L(5), T(7, 1)] }).check()
    .talk('xilebo', 'Pst! To mi krulji trbuh, a ne zvono.').descend(17).vents(3, 'straza').flat(8, { enemies: [L(4), B(6)] }).lift(6).flat(10, { enemies: [L(3), S(5)] }).bells(2).flat(8, { enemies: [T(4), L(6)] })
    .descend(17, { niche: true }).lever().flat(7, { enemies: [S(3), S(5)] }).check().arena(15, [L(4), T(8), L(10), ['bacac', 12, 0, 2]]).pots(1).bells(1).flat(6).vents(3, 'straza').flat(8, { enemies: [T(4), L(6)] })
    .skyLedge().scaffold(10, { speed: 145 }).flat(11, { enemies: [L(4), L(6)] }).bells(2).flat(8, { enemies: [T(4), L(6)] }).finish()),

  make('2-9', 'Katakombe i opsadna kula', 'rim-katakombe', (l) => l.start()
    .sign('Skela krene čim staneš na nju. Preskoči stupove i dočekaj se na njoj!', -2).flat(6).cart(20, [10]).flat(8, { enemies: [L(3), L(5)] }).arena(13, [T(5), L(8), S(10, 1)]).flat(6)
    .cart(28, [9, 18]).pots(2).flat(9, { enemies: [L(3), T(5), L(7, 1)] }).ledge().tunnel(5).flat(8, { enemies: [S(3), S(5)] }).check().talk('xiretsa', 'Kočnice? Kakve kočnice?')
    .steamLift(6).flat(8, { enemies: [L(4), B(6)] }).crumbling(2).flat(8, { enemies: [T(4), L(6)] }).descend(17, { niche: true }).siege().flat(8, { enemies: [L(3), L(5)] }).cart(30, [9, 16, 23]).flat(8, { enemies: [T(4), S(6)] }).check()
    .potion(3).flat(6).skyLedge().vents(3).flat(7, { enemies: [L(4)] }).lift(6).flat(8, { enemies: [T(4), B(6)] }).descend(17)
    .pots(2).arena(16, [L(4), T(7), L(10), ['bacac', 13, 0, 2]]).flat(6).siege().flat(7, { enemies: [L(4)] }).finish()),

  make('2-10', 'Mehanički kolos', 'rim-arena', (l) => l.start()
    .talk('xilebo', 'Cijela arena samo za nas? A gdje je buffet?', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Udarne valove preskoči. Kad se kolosu pregrije kotao, udaraj!', -3).check().lair(20, 'kolos').finish(), { nagrada: 200, kolicine: { coins: 0, amulets: 0 } }),
];
