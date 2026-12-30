import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 4, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['legionar', 'stitonosa'], 'gusar', [2, 2, 3, 3, 4, 4, 5, 5, 6][n - 1], n === 1 ? ['xiretsa', 'Bomba! Odmakni se ili je udari natrag.'] : undefined);
    l.promote(['stitonosa', 'legionar'], 'grmalj', [1, 1, 1, 2, 2, 2, 3, 3, 3][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [1, 1, 2, 2, 2, 3, 3, 3, 4][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];

/** Svijet 4: lijane i užad, riječna struja s trupcima i vjetar. */
export const america = [
  make('4-1', 'Potjera morem', 'am-more', (l) => l.start()
    .sign('Skoči na uže i zanjiši se. {skok} te odbaci dalje!', -2).flat(6).lianas(1).flat(9, { enemies: [L(4), L(6)] }).up(2).flat(8, { enemies: [S(4)] }).lianas(1).pots(1).flat(9, { enemies: [L(4), S(6)] }).ledge()
    .raft(22).flat(9, { enemies: [L(4), B(7)] }).wall().check().talk('xilebo', 'Oteli su druida! Tko će sad kuhati?').flat(9, { enemies: [T(5), S(7, 1)] }).lianas(2).flat(9, { enemies: [L(5)] }).lift(6).flat(9, { enemies: [L(4), B(7)] })
    .descend(17, { niche: true }).lianas(1).flat(9, { enemies: [S(4), L(6)] }).pots(1).skyLedge().raft(24, [11]).flat(10, { enemies: [L(5)] }).finish()),

  make('4-2', 'Oluja', 'am-oluja', (l) => l.start()
    .sign('Nalet vjetra gura unatrag. U zavjetrini iza zida miruješ.', -2).flat(8).shelter().flat(9, { enemies: [L(4), L(6)] }).lianas(1).flat(9, { enemies: [S(4), L(6)] }).up(2).flat(5).gap(3).flat(9, { enemies: [T(5)] }).pots(1).lift(5).flat(9, { enemies: [L(4), B(7)] }).ledge()
    .descend(17).crumbling(1).flat(9, { enemies: [L(4), S(6)] }).wall().check().talk('xiretsa', 'Drži se za jarbol! Ne, Xilebo, ti budi jarbol!').shelter().flat(9, { enemies: [L(4), T(6)] }).lianas(2).flat(9, { enemies: [L(5), B(7)] }).plate(5).pots(2)
    .flat(9, { enemies: [S(3), L(5)] }).lianas(1).flat(9, { enemies: [L(5)] }).skyLedge().lift(6).flat(8, { enemies: [S(4)] }).descend(17, { niche: true }).gap(3).flat(9, { enemies: [T(4), L(6)] }).finish(), { vjetar: -150 }),

  make('4-3', 'Nepoznata obala', 'am-obala', (l) => l.start()
    .talk('xilebo', 'Ovo nije Britanija. Nema kiše.', -2).flat(6).logs(14).flat(9, { enemies: [L(4), L(6)] }).sign('Struja nosi trupce. Kad se trupac zatrese, tone!', 0).logs(14).flat(9, { enemies: [S(4), T(6)] }).up(2).flat(6).lianas(1).pots(1).flat(9, { enemies: [L(4), B(7)] })
    .ledge().descend(17).tunnel(5).flat(9, { enemies: [L(4), S(6)] }).check().logs(15).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(5), B(7)] }).lianas(2).flat(9, { enemies: [L(4), S(6)] }).descend(17, { niche: true }).wall()
    .flat(9, { enemies: [L(4), L(6)] }).pots(2).logs(14, -1).flat(9, { enemies: [T(5), S(7, 1)] }).skyLedge().crumbling(1).flat(9, { enemies: [L(4), S(6)] }).finish()),

  make('4-4', 'Velika šuma', 'am-suma', (l) => l.start()
    .sign('Lijana na lijanu: pusti prvu kad se zanjiše naprijed.', -2).flat(6).lianas(2).flat(9, { enemies: [L(4), L(6)] }).shaft(6).flat(9, { enemies: [S(4), B(7)] }).lianas(1).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).awning(5).flat(8, { enemies: [L(5)] })
    .descend(17).flat(9, { enemies: [L(4), S(6)] }).crumbling(1).flat(9, { enemies: [L(4), T(6)] }).check().talk('xiretsa', 'Ova stabla su starija od Cezarova ega.').lianas(2).flat(9, { enemies: [L(4), B(7)] }).lever().flat(9, { enemies: [S(3), S(5), L(7, 1)] })
    .shaft(8).flat(9, { enemies: [T(4), L(6)] }).lianas(1).flat(9, { enemies: [L(5)] }).pots(2).descend(17, { niche: true }).skyLedge().wall().lianas(2).flat(9, { enemies: [L(4), T(6)] }).finish()),

  make('4-5', 'Brzaci', 'am-brzaci', (l) => l.start()
    .sign('Brzaci! Neki trupci plove prema tebi: skači s jednog na drugi.', -2).flat(6).logs(14).flat(9, { enemies: [L(4), L(6)] }).logs(14, -1).flat(9, { enemies: [S(4), L(6)] }).ledge().raft(26, [9, 17]).flat(9, { enemies: [T(4), B(7)] }).pots(1).logs(15, 1, 125).flat(9, { enemies: [L(4), L(6)] })
    .lift(6).flat(9, { enemies: [L(4), S(6)] }).lianas(1).flat(9, { enemies: [T(5), B(7)] }).descend(17, { niche: true }).check().talk('xilebo', 'Lososi idu uzvodno. A meni je večera nizvodno.').raft(30, [9, 17, 24]).flat(9, { enemies: [L(4), T(6)] }).logs(14, -1).pots(2)
    .arena(14, [L(4), T(7), L(10)]).flat(5).logs(15, 1, 130).flat(9, { enemies: [L(4), S(6)] }).wall().skyLedge().lianas(2).flat(10, { enemies: [L(3), T(5), S(7)] }).finish()),

  make('4-6', 'Prerija u trku', 'am-prerija', (l) => l.start()
    .sign('Bizoni su se uplašili pucnjeva. Trči pred stadom, ne protiv njega!', -2).flat(9).flat(9, { enemies: [L(4), S(6)] }).up(1).flat(9, { enemies: [L(4), L(6)] }).up(1).flat(8, { enemies: [S(4)] }).down(2).flat(9, { enemies: [L(4), T(6)] }).wall().flat(9, { enemies: [L(4), S(6)] }).ledge().tunnel(5)
    .flat(9, { enemies: [T(5), B(7)] }).check().talk('xiretsa', 'Lijepo ih zamoli da stanu!').flat(9, { enemies: [L(4), L(6)] }).up(1).flat(9, { enemies: [T(5)] }).pots(2).down(1).flat(9, { enemies: [L(5)] }).wall().flat(4).up(1).flat(9, { enemies: [L(5)] }).awning(5).flat(8, { enemies: [L(5)] })
    .descend(17, { niche: true }).tunnel(4).flat(9, { enemies: [T(4), L(6)] }).check().pots(2).flat(9, { enemies: [L(3), L(5), S(7)] }).up(1).flat(9, { enemies: [T(5), B(7)] }).down(1).skyLedge().wall().flat(10, { enemies: [L(4), T(6)] }).finish(), { pravilo: 'stampedo' }),

  make('4-7', 'Kanjon', 'am-kanjon', (l) => l.start()
    .sign('Topli zrak iz kanjona diže uvis. Iskoristi ga!', -2).flat(6).steamLift(6).flat(9, { enemies: [L(4), B(7)] }).lianas(2).flat(9, { enemies: [L(4), T(6)] }).crumbling(1).pots(1).flat(9, { enemies: [L(4), L(6)] }).ledge().down(5).flat(6).shaft(8).flat(9, { enemies: [S(4), T(6)] })
    .scaffoldPair(11, 2).flat(9, { enemies: [L(4), B(7)] }).check().talk('xilebo', 'Odjek! ...Jek! ...Jesti!').down(6).flat(9, { enemies: [L(4), L(6)] }).steamLift(7).flat(9, { enemies: [T(4), L(6)] }).lianas(1).pots(2).arena(14, [L(4), L(7), T(10)]).flat(5).crumbling(2)
    .flat(9, { enemies: [L(4), S(6)] }).skyLedge().down(5).flat(9, { enemies: [L(4), T(6)] }).lianas(2).flat(9, { enemies: [L(4), L(6)] }).steamLift(6).flat(9, { enemies: [T(4), B(7)] }).wall().descend(33, { niche: true }).flat(9, { enemies: [L(4), S(6)] }).finish(), { redova: 46 }),

  make('4-8', 'Planinski prijelaz', 'am-planina', (l) => l.start()
    .sign('Vjetar u leđa nosi dalje. Skoči kad zapuše!', -2).flat(7).gap(4).flat(9, { enemies: [L(4), L(6)] }).up(2).flat(5).lift(6).flat(9, { enemies: [T(4), B(7)] }).crumbling(1).flat(9, { enemies: [L(4), S(6)] }).pots(1).lianas(1).flat(9, { enemies: [L(4), T(6)] }).ledge().descend(17)
    .wall().flat(9, { enemies: [L(3), S(5), L(7, 1)] }).scaffold(10, { speed: 130 }).flat(9, { enemies: [T(5), B(7)] }).check().talk('xiretsa', 'Hladno je. Gdje mi je drugi brk?').shaft(8).flat(9, { enemies: [L(4), T(6)] }).lianas(2).flat(9, { enemies: [L(4), L(6)] }).pots(2)
    .arena(14, [T(4), L(7), T(10)]).descend(17, { niche: true }).plate(5).flat(9, { enemies: [L(4), S(6)] }).crumbling(2).flat(9, { enemies: [T(4), L(6)] }).skyLedge().lift(6).flat(9, { enemies: [L(4), B(7)] }).lianas(1).flat(9, { enemies: [L(4), T(6)] }).descend(17).flat(5).finish(), { vjetar: 130 }),

  make('4-9', 'Skriveni tabor otmičara', 'am-tabor', (l) => l.start()
    .talk('xiretsa', 'Vidim dim. I osjećam lošu juhu. To su oni.', -2).flat(6).lianas(1).flat(9, { enemies: [L(4), T(6)] }).arena(14, [L(4), L(7), T(10)]).flat(6).pots(1).logs(14).flat(9, { enemies: [L(3), S(5), L(7, 1)] }).ledge().shaft(6).flat(9, { enemies: [T(4), B(7)] })
    .lianas(2).flat(9, { enemies: [L(4), L(6)] }).descend(17).vault(24, { block: 'zid', up: [L(9, 1)], down: [T(12)] }).check().pots(2).arena(16, [T(4), L(7), L(10), ['bacac', 13, 0, 2]]).flat(5).crumbling(2).flat(9, { enemies: [L(4), T(6)] }).potion(3).flat(6)
    .lift(6).flat(9, { enemies: [L(4), B(7)] }).lianas(1).flat(9, { enemies: [T(4), L(6)] }).descend(17, { niche: true }).check().logs(14, -1).flat(9, { enemies: [L(4), S(6)] }).skyLedge().pots(2).arena(16, [L(4), T(7), T(10), L(13, 1)]).wall().flat(9, { enemies: [L(4), T(6)] }).finish()),

  make('4-10', 'Kapetan Crnozub', 'am-brod', (l) => l.start()
    .talk('xiretsa', 'Čudomikse! Dolazimo!', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Brod se ljulja i nosi te sa sobom. Od sablje bježi na police!', -3).check().lair(20, 'kapetan').finish(), { nagrada: 200, kolicine: { coins: 0, amulets: 0 }, ljuljanje: 1 }),
];
