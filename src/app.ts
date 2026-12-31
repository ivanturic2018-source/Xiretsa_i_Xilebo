import type { Audio } from './systems/audio';
import type { FineLayer } from './systems/layer';
import type { Progress } from './systems/save';
import type { InputSystem } from './systems/input';
import type { Ui } from './ui/Ui';

export type Mode = 'title' | 'playing' | 'paused' | 'defeated' | 'won';

/** Zajednički dijelovi koje dijele scena i sučelje. */
export interface App {
  mode: Mode;
  shake: boolean;
  /** Spor uređaj: bez ukrasnih čestica i s rjeđim crtanjem junaka. */
  lite: boolean;
  progress: Progress;
  /** Level koji se upravo igra. */
  level: string;
  input: InputSystem;
  audio: Audio;
  ui: Ui;
  /** Finiji sloj za likove. */
  fine: FineLayer;
  /** Piksela platna po pikselu svijeta. */
  density: number;
}
export const app = { mode: 'title', shake: true, lite: false, density: 1, level: 'probni-level' } as App;
