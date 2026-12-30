import { SONGS, notesOf, songLength, type Voice } from '../config/music';

interface Playing { name: string; out: GainNode; start: number; next: number; length: number; step: number; events: { at: number; play: (t: number) => void }[] }

/** Svira skladbe iz nota: svakih 90 ms zakaže ono što slijedi u idućih 350 ms. */
export class Music {
  private now?: Playing;
  private wanted = '';
  private timer = 0;
  readonly bus: GainNode;

  constructor(private ctx: AudioContext, private noise: AudioBuffer, out: AudioNode) {
    this.bus = ctx.createGain();
    this.bus.connect(out);
  }

  play(name: string) {
    if (this.wanted === name) return;
    this.wanted = name;
    const t = this.ctx.currentTime, old = this.now;
    if (old) {
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setValueAtTime(old.out.gain.value, t);
      old.out.gain.linearRampToValueAtTime(0, t + 0.6);
      window.setTimeout(() => old.out.disconnect(), 1200);
    }
    this.now = undefined;
    if (!SONGS[name]) return;
    this.now = this.prepare(name, t + (old ? 0.45 : 0.08));
    if (!this.timer) this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  /** Stiša glazbu pod izbornikom ili napitkom. */
  duck(level: number) { this.bus.gain.setTargetAtTime(level, this.ctx.currentTime, 0.12); }

  private prepare(name: string, start: number): Playing {
    const song = SONGS[name], step = 60 / song.bpm / 4, out = this.ctx.createGain(), events: Playing['events'] = [];
    out.connect(this.bus);
    for (const track of song.tracks) for (const n of notesOf(track)) events.push({ at: n.at, play: (t) => this.voice(track.voice, n.freq, t, n.length * step, track.volume, out) });
    song.drums?.bars.forEach((bar, b) => [...bar].forEach((hit, i) => { if (hit !== '.') events.push({ at: b * 16 + i, play: (t) => this.drum(hit, t, song.drums!.volume, out) }); }));
    events.sort((a, b) => a.at - b.at);
    return { name, out, start, next: 0, length: songLength(song), step, events };
  }

  private schedule() {
    const p = this.now;
    if (!p || this.ctx.state !== 'running') return;
    const horizon = this.ctx.currentTime + 0.35;
    // Nakon duge stanke (kartica u pozadini) nastavi od sadašnjeg trenutka.
    for (let guard = 0; guard < 400; guard++) {
      const loop = Math.floor(p.next / p.events.length), e = p.events[p.next % p.events.length];
      const t = p.start + (loop * p.length + e.at) * p.step;
      if (t > horizon) break;
      if (t >= this.ctx.currentTime - 0.02) e.play(Math.max(t, this.ctx.currentTime));
      p.next++;
    }
  }

  private voice(kind: Voice, freq: number, t: number, length: number, volume: number, out: AudioNode) {
    const { ctx } = this, gain = ctx.createGain(), osc = ctx.createOscillator();
    const end = t + length;
    let tail = 0.05;
    osc.frequency.value = freq;
    if (kind === 'flauta') {
      osc.type = 'triangle';
      const vibrato = ctx.createOscillator(), depth = ctx.createGain();
      vibrato.frequency.value = 5.2;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(freq * 0.008, t + Math.min(0.35, length));
      vibrato.connect(depth).connect(osc.frequency);
      vibrato.start(t); vibrato.stop(end + 0.1);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume * 0.2, t + 0.03);
      gain.gain.setValueAtTime(volume * 0.17, Math.max(t + 0.03, end - 0.04));
      gain.gain.linearRampToValueAtTime(0, end + 0.04);
      osc.connect(gain);
    } else if (kind === 'bas') {
      osc.type = 'triangle';
      gain.gain.setValueAtTime(volume * 0.34, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.16, length * 0.95));
      osc.connect(gain);
    } else {
      const filter = ctx.createBiquadFilter(), horn = kind === 'rog';
      osc.type = horn ? 'sawtooth' : 'square';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(horn ? 1900 : 2600, t);
      filter.frequency.exponentialRampToValueAtTime(horn ? 900 : 500, t + (horn ? length : 0.22));
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume * (horn ? 0.13 : 0.085), t + (horn ? 0.02 : 0.005));
      gain.gain.exponentialRampToValueAtTime(0.001, t + (horn ? Math.max(0.12, length * 0.95) : 0.42));
      if (!horn) tail = 0.45 - Math.min(0.4, length);
      osc.connect(filter).connect(gain);
    }
    gain.connect(out);
    osc.start(t);
    osc.stop(end + Math.max(0.06, tail));
  }

  private drum(hit: string, t: number, volume: number, out: AudioNode) {
    const { ctx } = this, gain = ctx.createGain();
    gain.connect(out);
    if (hit === 'k') {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);
      gain.gain.setValueAtTime(volume * 0.42, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain); osc.start(t); osc.stop(t + 0.22);
      return;
    }
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), long = hit === 's' ? 0.13 : hit === 't' ? 0.07 : 0.035;
    src.buffer = this.noise;
    filter.type = hit === 'h' ? 'highpass' : 'bandpass';
    filter.frequency.value = hit === 'h' ? 7000 : hit === 't' ? 2300 : 1500;
    gain.gain.setValueAtTime(volume * (hit === 'h' ? 0.07 : 0.2), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + long);
    src.connect(filter).connect(gain);
    src.start(t, Math.random() * 0.3, long + 0.02);
  }
}
