type Root = HTMLElement & { webkitRequestFullscreen?: () => void };
type Doc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
const root = document.documentElement as Root, doc = document as Doc;

/** Igra je pokrenuta s početnog zaslona, pa trake preglednika ionako nema. */
const installed = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const active = () => Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);

/** Cijeli zaslon. Na mobitelu se uključi čim igrač krene igrati, osim ako ga je sam isključio. */
export class Fullscreen {
  /** iPhone to u pregledniku ne dopušta; ondje igru treba dodati na početni zaslon. */
  readonly supported = Boolean(root.requestFullscreen ?? root.webkitRequestFullscreen);
  onChange: () => void = () => {};
  private declined = false;

  constructor() {
    for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => {
      if (!active()) this.declined = true;
      this.onChange();
    });
  }
  get on() { return active(); }
  /** Gumb nema smisla kad je igra već instalirana. */
  get useful() { return active() || !installed(); }

  /** Smije se zvati samo iz klika ili dodira. */
  async enter() {
    if (!this.supported || active()) return;
    try {
      if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' }); else root.webkitRequestFullscreen!();
      this.declined = false;
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
    } catch { /* uređaj ne dopušta cijeli zaslon ili zaključavanje smjera */ }
  }
  /** Pri početku igre na dodirnom uređaju. */
  auto() { if (!this.declined && !installed() && matchMedia('(pointer: coarse)').matches) void this.enter(); }
  toggle() { if (active()) void (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.()); else void this.enter(); }
}
