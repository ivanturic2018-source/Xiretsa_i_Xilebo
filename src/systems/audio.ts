import { Music } from './music';

/** Zvukovi i glazba sintetizirani u pregledniku; bez vanjskih datoteka. */
export class Audio {
  private effects?: GainNode;
  private musicOut?: GainNode;
  private music?: Music;
  private volumes = { music: 6, effects: 8 };
  private song = '';
  private ducked = 1;
  private ctx?: AudioContext;
  private noise?: AudioBuffer;

  /** Preglednik dopušta zvuk tek nakon prvog pritiska igrača. */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      // Blagi kompresor da se glazba i mnogo zvukova odjednom ne izobliče.
      const limit = this.ctx.createDynamicsCompressor();
      limit.connect(this.ctx.destination);
      this.effects = this.ctx.createGain(); this.effects.connect(limit);
      this.musicOut = this.ctx.createGain(); this.musicOut.connect(limit);
      this.music = new Music(this.ctx, this.noise, this.musicOut);
      this.setVolumes(this.volumes.music, this.volumes.effects);
      if (this.song) this.music.play(this.song);
      this.music.duck(this.ducked);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Glasnoća 0-10; uho je ne čuje linearno, pa se potencira. */
  setVolumes(music: number, effects: number) {
    this.volumes = { music, effects };
    if (this.effects) this.effects.gain.value = (effects / 10) ** 1.6 * 1.3;
    if (this.musicOut) this.musicOut.gain.value = (music / 10) ** 1.6 * 1.25;
  }
  playSong(name: string) { this.song = name; this.music?.play(name); }
  /** 1 = puna glazba, manje = stišana (izbornik, napitak). */
  duck(level: number) { if (level === this.ducked) return; this.ducked = level; this.music?.duck(level); }
  /** Kartica u pozadini ili ponovno sprijeda. */
  sleep(on: boolean) { if (on) void this.ctx?.suspend(); else void this.ctx?.resume(); }

  private tone(from: number, to: number, time: number, type: OscillatorType = 'triangle', vol = 0.16, delay = 0) {
    if (!this.ctx || !this.effects || !this.volumes.effects || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + time);
    osc.connect(gain).connect(this.effects);
    osc.start(t);
    osc.stop(t + time);
  }
  private hiss(freq: number, time: number, vol = 0.2) {
    if (!this.ctx || !this.effects || !this.volumes.effects || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
    src.buffer = this.noise!;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(freq / 3, t + time);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + time);
    src.connect(filter).connect(gain).connect(this.effects);
    src.start(t, 0, time);
  }

  private lastNote = -1;
  /** Posebna melodija dok napitak djeluje. Vodi je preostalo vrijeme, pa staje i s pauzom. */
  potionNote(left: number) {
    const step = Math.floor(left / 0.15);
    if (step === this.lastNote) return;
    this.lastNote = step;
    const i = 1000 - step, tune = [0, 7, 12, 7, 3, 10, 15, 10, 5, 12, 17, 12, 7, 14, 19, 14];
    const pitch = 220 * 2 ** (tune[i % 16] / 12);
    this.tone(pitch * 2, pitch * 2, 0.13, 'square', left < 3 && i % 2 ? 0.015 : 0.035);
    if (i % 4 === 0) this.tone(pitch / 2, pitch / 2, 0.24, 'triangle', 0.13);
  }

  play(name: string, big = false) {
    const k = big ? 0.6 : 1;
    switch (name) {
      case 'jump': return this.tone(300 * k, 620 * k, 0.16);
      case 'airJump': return this.tone(480, 980, 0.16);
      case 'land': return this.hiss(big ? 260 : 600, 0.08, big ? 0.3 : 0.1);
      case 'slide': return this.hiss(1800, 0.3, 0.16);
      case 'charge': this.tone(110, 210, 0.25, 'sawtooth', 0.1); return this.hiss(500, 0.25, 0.14);
      case 'attack': if (big) { this.tone(210, 70, 0.12, 'triangle', 0.26); return this.hiss(900, 0.1, 0.16); } return this.hiss(3200, 0.13, 0.2);
      case 'swap': this.tone(big ? 520 : 390, big ? 390 : 520, 0.08, 'square', 0.06); return this.tone(big ? 260 : 780, big ? 200 : 900, 0.14, 'square', 0.06, 0.08);
      case 'coin': this.tone(990, 990, 0.06, 'square', 0.05); return this.tone(1320, 1320, 0.16, 'square', 0.05, 0.06);
      case 'amulet': [659, 880, 1109, 1319].forEach((f, i) => this.tone(f, f, 0.3, 'triangle', 0.15, i * 0.09)); return;
      case 'potion': [330, 440, 554, 659, 880].forEach((f, i) => this.tone(f, f * 1.01, 0.22, 'sawtooth', 0.07, i * 0.06)); return;
      case 'potionEnd': return this.tone(660, 220, 0.4, 'triangle', 0.14);
      case 'hurt': this.tone(320, 120, 0.22, 'sawtooth', 0.12); return this.hiss(700, 0.12, 0.2);
      case 'armor': case 'shieldBlock': case 'helmet': this.tone(880, 860, 0.28, 'triangle', 0.18); return this.tone(1330, 1300, 0.2, 'square', 0.04);
      case 'shieldBreak': this.hiss(1500, 0.25, 0.32); return this.tone(400, 90, 0.22, 'square', 0.08);
      case 'stomp': return this.tone(240, 520, 0.12, 'triangle', 0.2);
      case 'enemyHurt': this.hiss(900, 0.08, 0.26); return this.tone(230, 120, 0.12, 'square', 0.08);
      case 'enemyDown': this.hiss(800, 0.12, 0.3); return this.tone(520, 130, 0.34, 'triangle', 0.18);
      case 'windup': return this.tone(520, 700, 0.1, 'square', 0.04);
      case 'throw': return this.hiss(2400, 0.16, 0.16);
      case 'javelinHit': return this.hiss(1500, 0.07, 0.2);
      case 'defeat': [392, 330, 262, 196].forEach((f, i) => this.tone(f, f, 0.32, 'triangle', 0.16, 0.2 + i * 0.18)); return;
      case 'buy': [784, 988, 1175].forEach((f, i) => this.tone(f, f, 0.2, 'triangle', 0.15, i * 0.08)); return;
      case 'bounce': return this.tone(180, 720, 0.24, 'triangle', 0.22);
      case 'creak': return this.tone(190, 150, 0.2, 'sawtooth', 0.05);
      case 'crumble': return this.hiss(700, 0.25, 0.26);
      case 'snap': this.hiss(1800, 0.08, 0.35); return this.tone(150, 80, 0.14, 'square', 0.12);
      case 'plate': case 'arenaClear': [262, 392, 523].forEach((f, i) => this.tone(f, f, 0.24, 'triangle', 0.16, i * 0.09)); return;
      case 'windWarn': return this.hiss(500, 0.5, 0.12);
      case 'windStart': this.hiss(900, 0.5, 0.22); return this.hiss(420, 0.5, 0.2);
      case 'bossWake': case 'bossPhase': [98, 104, 98].forEach((f, i) => this.tone(f, f * 0.96, 0.3, 'sawtooth', 0.14, i * 0.2)); return;
      case 'bossWarn': [330, 330, 330].forEach((f, i) => this.tone(f, f, 0.1, 'square', 0.07, i * 0.2)); return;
      case 'bossRam': this.hiss(300, 0.5, 0.3); return this.tone(70, 130, 0.6, 'sawtooth', 0.14);
      case 'bossTired': return this.tone(420, 160, 0.5, 'triangle', 0.14);
      case 'bossHit': this.hiss(1000, 0.1, 0.3); return this.tone(180, 90, 0.16, 'square', 0.1);
      case 'bossGuard': return this.tone(880, 860, 0.22, 'triangle', 0.14);
      case 'stoneLand': this.tone(120, 36, 0.3, 'sine', 0.42); return this.hiss(400, 0.16, 0.24);
      case 'bossDown': this.hiss(600, 0.5, 0.4); [196, 262, 330, 392, 523].forEach((f, i) => this.tone(f, f, 0.3, 'triangle', 0.17, 0.3 + i * 0.12)); return;
      case 'kljuc': case 'mosaicDone': case 'geeseDone': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.15, i * 0.07)); return;
      case 'tileGood': return this.tone(660, 700, 0.22, 'triangle', 0.18);
      case 'tileBad': this.tone(220, 150, 0.3, 'square', 0.08); return this.tone(180, 120, 0.3, 'square', 0.06, 0.08);
      case 'goose': case 'gooseFlap': this.tone(420, 300, 0.12, 'sawtooth', 0.1); return this.tone(460, 280, 0.16, 'sawtooth', 0.1, 0.13);
      case 'steam': return this.hiss(2600, 0.7, 0.1);
      case 'beat': return this.tone(784, 780, 0.4, 'sine', 0.12);
      case 'cart': this.hiss(300, 0.4, 0.2); return this.tone(120, 180, 0.4, 'sawtooth', 0.06);
      case 'waveStart': return this.hiss(500, 0.5, 0.35);
      case 'swept': this.hiss(900, 0.5, 0.35); return this.tone(500, 110, 0.5, 'triangle', 0.16);
      case 'lampLit': return this.tone(300, 620, 0.25, 'sine', 0.14);
      case 'lampOut': return this.tone(500, 90, 0.5, 'sine', 0.18);
      case 'bossLeap': return this.tone(80, 300, 0.5, 'sawtooth', 0.12);
      case 'bossSlam': this.tone(110, 30, 0.45, 'sine', 0.5); return this.hiss(350, 0.35, 0.3);
      case 'taiko': this.tone(130, 48, 0.32, 'sine', 0.5); return this.hiss(320, 0.1, 0.2);
      case 'bambooGrab': return this.tone(300, 230, 0.12, 'triangle', 0.18);
      case 'bambooFling': this.hiss(1500, 0.22, 0.2); return this.tone(260, 880, 0.24, 'triangle', 0.2);
      case 'gong': this.tone(196, 190, 1.6, 'sine', 0.36); this.tone(293, 288, 1.2, 'triangle', 0.14); return this.tone(523, 510, 0.8, 'sine', 0.08);
      case 'smoke': return this.hiss(700, 0.3, 0.24);
      case 'bossSwap': this.hiss(600, 0.4, 0.26); return this.tone(180, 360, 0.3, 'triangle', 0.12);
      case 'bossGong': return this.tone(420, 160, 0.5, 'triangle', 0.16);
      case 'ballKick': this.tone(170, 80, 0.14, 'triangle', 0.34); return this.hiss(700, 0.07, 0.18);
      case 'ballBounce': return this.tone(150, 95, 0.09, 'triangle', 0.18);
      case 'ballBack': return this.tone(500, 800, 0.14, 'sine', 0.1);
      case 'device': this.hiss(500, 0.3, 0.3); return this.tone(120, 220, 0.3, 'square', 0.1);
      case 'deviceWait': return this.tone(170, 130, 0.14, 'square', 0.06);
      case 'cabbage': this.hiss(1100, 0.16, 0.28); return this.tone(260, 110, 0.14, 'triangle', 0.16);
      case 'logBreak': return this.hiss(800, 0.18, 0.24);
      case 'horn': this.tone(220, 218, 0.2, 'sawtooth', 0.13); return this.tone(330, 326, 0.5, 'sawtooth', 0.13, 0.2);
      case 'bossShield': this.hiss(1500, 0.22, 0.3); return this.tone(420, 110, 0.22, 'square', 0.1);
      case 'bossLand': [196, 196, 262].forEach((f, i) => this.tone(f, f, 0.22, 'sawtooth', 0.09, i * 0.15)); return;
      case 'drum': this.tone(150, 62, 0.22, 'sine', 0.34); return this.hiss(500, 0.06, 0.1);
      case 'drumGood': this.tone(170, 60, 0.3, 'sine', 0.45); return this.tone(360, 1080, 0.4, 'triangle', 0.18);
      case 'drumBad': return this.tone(170, 120, 0.2, 'square', 0.07);
      case 'splash': this.hiss(1300, 0.35, 0.28); return this.tone(420, 140, 0.25, 'sine', 0.12);
      case 'swim': this.hiss(900, 0.16, 0.12); return this.tone(260, 420, 0.14, 'sine', 0.12);
      case 'diskTake': return this.tone(700, 1050, 0.16, 'triangle', 0.15);
      case 'diskThrow': this.hiss(2000, 0.24, 0.18); return this.tone(520, 760, 0.2, 'triangle', 0.1);
      case 'diskLand': return this.tone(1250, 900, 0.16, 'triangle', 0.12);
      case 'targetHit': this.hiss(1000, 0.1, 0.25); return this.tone(880, 1320, 0.22, 'triangle', 0.18);
      case 'targetsDone': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.15, i * 0.07)); return;
      case 'bossWheel': this.hiss(1100, 0.4, 0.35); return this.tone(420, 70, 0.4, 'square', 0.12);
      case 'kiteTake': return this.tone(440, 880, 0.2, 'triangle', 0.16);
      case 'kiteOpen': return this.hiss(800, 0.3, 0.18);
      case 'icicleWarn': return this.tone(1800, 1500, 0.12, 'square', 0.04);
      case 'icicleFall': this.hiss(3000, 0.14, 0.25); return this.tone(1600, 500, 0.12, 'triangle', 0.12);
      case 'bossStuck': this.hiss(2200, 0.4, 0.35); return this.tone(300, 60, 0.4, 'sawtooth', 0.14);
      case 'torch': this.hiss(1400, 0.35, 0.2); return this.tone(260, 520, 0.25, 'sine', 0.12);
      case 'mirror': this.tone(1200, 1600, 0.18, 'triangle', 0.14); return this.tone(1800, 2100, 0.2, 'sine', 0.08, 0.06);
      case 'crystal': case 'siteSaved': [659, 880, 1109, 1319].forEach((f, i) => this.tone(f, f, 0.35, 'triangle', 0.14, i * 0.08)); return;
      case 'dart': return this.hiss(2600, 0.12, 0.14);
      case 'rockLand': this.tone(120, 40, 0.22, 'sine', 0.3); return this.hiss(420, 0.14, 0.2);
      case 'siteHit': this.hiss(900, 0.14, 0.3); return this.tone(200, 100, 0.18, 'square', 0.1);
      case 'siteLost': this.hiss(600, 0.5, 0.4); return this.tone(260, 60, 0.4, 'square', 0.1);
      case 'siteStart': [262, 262, 392].forEach((f, i) => this.tone(f, f, 0.2, 'sawtooth', 0.08, i * 0.14)); return;
      case 'mummyPile': return this.hiss(700, 0.3, 0.25);
      case 'mummyRise': return this.tone(140, 260, 0.6, 'sawtooth', 0.08);
      case 'bossShot': this.tone(150, 50, 0.3, 'sine', 0.4); return this.hiss(700, 0.2, 0.3);
      case 'grab': return this.tone(240, 340, 0.12, 'triangle', 0.18);
      case 'swingOff': return this.tone(320, 760, 0.2, 'triangle', 0.18);
      case 'explode': this.tone(140, 28, 0.5, 'sine', 0.5); return this.hiss(500, 0.45, 0.4);
      case 'bombKick': this.hiss(1200, 0.1, 0.25); return this.tone(400, 700, 0.12, 'square', 0.08);
      case 'leap': return this.tone(260, 560, 0.2, 'sawtooth', 0.08);
      case 'quake': this.tone(120, 34, 0.35, 'sine', 0.45); return this.hiss(380, 0.25, 0.26);
      case 'trapSafe': return this.tone(990, 1480, 0.2, 'triangle', 0.12);
      case 'barrelUp': return this.tone(180, 300, 0.12, 'triangle', 0.24);
      case 'barrelThrow': this.hiss(700, 0.14, 0.2); return this.tone(240, 420, 0.16, 'triangle', 0.16);
      case 'barrelDown': case 'barrelLand': this.hiss(420, 0.1, 0.22); return this.tone(150, 80, 0.14, 'triangle', 0.24);
      case 'barrelHit': this.hiss(1100, 0.12, 0.3); return this.tone(200, 90, 0.18, 'square', 0.1);
      case 'barrelBroken': this.hiss(1000, 0.35, 0.4); return this.tone(260, 60, 0.3, 'square', 0.1);
      case 'barrelLost': return this.tone(500, 120, 0.45, 'triangle', 0.16);
      case 'goalBlocked': case 'needBarrel': return this.tone(300, 220, 0.2, 'triangle', 0.12);
      case 'waveCall': [196, 196, 262].forEach((f, i) => this.tone(f, f, 0.24, 'sawtooth', 0.09, i * 0.16)); return;
      case 'bossBarrel': return this.tone(200, 500, 0.4, 'triangle', 0.16);
      case 'potionRefused':
      case 'noRoom': return this.tone(170, 120, 0.18, 'square', 0.08);
      case 'resist': return this.tone(1500, 900, 0.12, 'square', 0.05);
      case 'bump': return this.tone(140, 60, 0.18, 'triangle', 0.3);
      case 'poundHit': case 'blockLand': this.tone(130, 38, 0.32, 'sine', 0.45); return this.hiss(400, 0.2, 0.25);
      case 'broken': this.hiss(1200, 0.28, 0.35); return this.tone(260, 70, 0.2, 'square', 0.07);
      case 'gateOpen': [196, 262, 330].forEach((f, i) => this.tone(f, f, 0.2, 'triangle', 0.14, 0.12 + i * 0.09)); return;
      case 'checkpoint': [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.14, i * 0.08)); return;
      case 'fell': this.tone(600, 110, 0.5, 'triangle', 0.16); return this.hiss(900, 0.4, 0.2);
      case 'win': [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.3, 'triangle', 0.16, i * 0.12)); return;
    }
  }
}
