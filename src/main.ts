import '@fontsource/jersey-10/index.css';
import './ui/style.css';
import Phaser from 'phaser';
import { app } from './app';
import { PIXEL } from './config/balance';
import { BootScene } from './scenes/BootScene';
import { LevelScene } from './scenes/LevelScene';
import { Audio } from './systems/audio';
import { FineLayer } from './systems/layer';
import { Progress } from './systems/save';
import { InputSystem } from './systems/input';
import { applySettings } from './ui/Settings';
import { Quality } from './systems/quality';
import { Ui } from './ui/Ui';

const area = document.getElementById('igra')!;
const level = () => game.scene.getScene('level') as LevelScene;
const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');

/** Neki preglednici bace grešku već pri dodiru pohrane. */
function storage() { try { return window.localStorage; } catch { return null; } }

const pause = () => {
  if (app.mode !== 'playing') return;
  app.mode = 'paused';
  app.ui.show('pause');
};
const resume = () => {
  if (portrait.matches) return;
  app.mode = 'playing';
  app.ui.show(null);
};

app.audio = new Audio();
app.fine = new FineLayer();
app.progress = new Progress(storage());
app.input = new InputSystem(area);
app.ui = new Ui(document.getElementById('sucelje')!, {
  play() { app.audio.unlock(); level().startPlaying(); resume(); fit(); level().snapCamera(); },
  resume,
  pause,
  // Kupnja ili nova igra mijenjaju početno stanje levela.
  refresh() { level().scene.restart(); },
  start(id) { app.level = id; app.mode = 'playing'; fit(); level().scene.restart(); },
  home() { app.level = 'probni-level'; app.mode = 'title'; fit(); level().scene.restart(); },
  restart() { app.input.reset(); app.mode = 'playing'; level().scene.restart(); },
});
applySettings();
if (app.progress.status === 'restored') app.ui.toast('Spremanje je bilo oštećeno, pa je vraćena zadnja ispravna kopija.');
if (app.progress.status === 'damaged') app.ui.toast('Spremljeni napredak nije se mogao pročitati. Kreće nova igra.');
app.input.onDevice = (d) => app.ui.setDevice(d);
app.input.onPause = () => (app.mode === 'paused' ? resume() : pause());

document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); app.audio.sleep(document.hidden); });
addEventListener('blur', pause);
portrait.addEventListener('change', () => { if (portrait.matches) pause(); });

const touch = matchMedia('(pointer: coarse)').matches;
/** Mobitel kreće sa sniženom razlučivosti: na malom zaslonu razlika se jedva vidi, a posla je upola manje. */
const quality = new Quality(touch ? 1 : 0);
/** Najviša visina sloja s likovima po stupnju kvalitete, u pikselima uređaja. */
const SHARP = [Infinity, 720, 540, 400];

/**
 * Svijet se crta u mreži piksela koji na zaslonu smiju imati i necijelu
 * veličinu: platno je uvećano `m` puta (cijeli broj), a preglednik ga onda
 * blago smanji. Rubovi ostaju oštri, a pikseli jednaki.
 */
function layout() {
  const w = innerWidth * devicePixelRatio, h = innerHeight * devicePixelRatio;
  // Koliko piksela uređaja pokriva jedan piksel svijeta.
  let k = Math.max(1, Math.ceil(h / 250) * (PIXEL / 3));
  if (app.mode === 'title') k *= 1.35;
  // Na sporijem uređaju oba platna dobiju manju razlučivost; razmjeri slike ostaju isti.
  const m = Math.min(Math.ceil(k - 0.01), [6, 2, 2, 1][quality.level]);
  const even = (n: number) => Math.ceil(n / k / 2) * 2;
  return { width: even(w), height: even(h), k, m };
}
function fit() {
  const s = layout(), css = s.k / devicePixelRatio;
  app.density = s.m;
  game.scale.resize(s.width * s.m, s.height * s.m);
  const fine = app.fine.el;
  if (!fine.parentNode) { fine.className = 'likovi'; area.append(fine); }
  app.lite = quality.level > 1;
  game.canvas.style.imageRendering = s.m === 1 ? 'pixelated' : '';
  const sharp = Math.min(1, SHARP[quality.level] / (s.height * s.k));
  app.fine.resize(Math.round(s.width * s.k * sharp), Math.round(s.height * s.k * sharp), (s.k * sharp) / PIXEL);
  for (const el of [game.canvas, fine]) {
    el.style.width = `${s.width * css}px`;
    el.style.height = `${s.height * css}px`;
  }
}

const first = layout();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: area,
  width: first.width * first.m,
  height: first.height * first.m,
  pixelArt: true,
  powerPreference: 'high-performance',
  backgroundColor: '#33639f',
  scale: { mode: Phaser.Scale.NONE },
  input: { mouse: false, touch: false, keyboard: false, gamepad: false },
  audio: { noAudio: true },
  scene: [BootScene, LevelScene],
});
game.events.once('ready', fit);
addEventListener('resize', fit);
// Neki mobiteli novu veličinu jave tek kad traka preglednika do kraja nestane.
for (const type of ['fullscreenchange', 'webkitfullscreenchange', 'orientationchange']) addEventListener(type, () => { fit(); setTimeout(fit, 350); }, true);
let shownFps = 0;
game.events.on('prestep', (_time: number, ms: number) => {
  if (app.mode === 'playing' && !document.hidden) { if (quality.feed(ms)) fit(); }
  else quality.rest();
  if (++shownFps % 20 === 0) app.ui.setFps(app.progress.data.settings.fps ? Math.round(quality.fps) : null);
  const fresh = app.input.pollPad();
  if (app.mode !== 'playing') app.ui.padMenu(fresh);
});

if (import.meta.env.DEV) Object.assign(window, { igra: { app, level, game, quality, fit } });
