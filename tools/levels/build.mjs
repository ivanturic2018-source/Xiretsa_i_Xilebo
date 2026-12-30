/**
 * npm run levels - gradi levele iz mape tools/levels u public/levels.
 * Level koji je u međuvremenu ručno uređen (npr. u Tiledu) ne dira, osim uz --prepisi.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { egypt } from './egipat.mjs';
import { rome } from './rim.mjs';
import { britain } from './britanija.mjs';
import { america } from './amerika.mjs';
import { night } from './noc.mjs';
import { north } from './sjever.mjs';
import { greece } from './grcka.mjs';
import { defense } from './obrana.mjs';
import { east } from './istok.mjs';

const root = new URL('../../', import.meta.url), force = process.argv.includes('--prepisi');
const stampFile = new URL('tools/levels/otisci.json', root);
const stamps = existsSync(stampFile) ? JSON.parse(readFileSync(stampFile, 'utf8')) : {};
const hash = (text) => createHash('sha1').update(text).digest('hex').slice(0, 12);

for (const level of [...egypt, ...rome, ...britain, ...america, ...night, ...north, ...greece, ...defense, ...east]) {
  const { id } = level.meta, file = new URL(`public/levels/${id}.json`, root);
  if (existsSync(file) && stamps[id] && hash(readFileSync(file, 'utf8')) !== stamps[id] && !force) {
    console.log(`${id}: ručno uređen, preskačem (za prepisivanje: npm run levels -- --prepisi)`);
    continue;
  }
  const text = JSON.stringify(level.toTiled(level.meta.kolicine));
  writeFileSync(file, text);
  writeFileSync(new URL(`tests/routes/${id}.json`, root), JSON.stringify(level.route));
  stamps[id] = hash(text);
  console.log(`${id} ${level.meta.naziv}: ${level.x} stupaca, ${level.objects.filter((o) => o.type === 'enemy').length} neprijatelja`);
}
writeFileSync(stampFile, JSON.stringify(stamps, null, 1));
