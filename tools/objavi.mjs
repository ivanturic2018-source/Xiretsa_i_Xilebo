/**
 * npm run objavi - izgradi igru i objavi je na web stranici (grana gh-pages).
 * Radna mapa i grana main ostaju netaknute.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const temp = mkdtempSync(join(tmpdir(), 'xixi-')), env = { ...process.env, GIT_INDEX_FILE: join(temp, 'index') };
const git = (...args) => execFileSync('git', args, { env, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
try {
  writeFileSync('dist/.nojekyll', '');
  git('--work-tree=dist', 'add', '-A', '-f', '.');
  const tree = git('write-tree'), source = git('rev-parse', '--short', 'HEAD');
  let parent = [];
  try { git('fetch', '-q', 'origin', 'gh-pages'); parent = ['-p', git('rev-parse', 'FETCH_HEAD')]; } catch { /* prva objava */ }
  const commit = git('commit-tree', tree, ...parent, '-m', `Objava igre (${source})`);
  git('push', 'origin', `${commit}:refs/heads/gh-pages`);
  console.log('Objavljeno. Stranica se osvježi za minutu-dvije.');
} finally { rmSync(temp, { recursive: true, force: true }); }
