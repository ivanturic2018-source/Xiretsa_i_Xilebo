export type Button = 'left' | 'right' | 'jump' | 'attack' | 'special' | 'swap' | 'pause';

/** `code` je mjesto tipke, a `label` natpis na igračevoj tipkovnici (važno za QWERTZ). */
export interface Key { code: string; label: string }
export type Keymap = Record<Button, Key[]>;

export const ACTIONS: { id: Button; name: string }[] = [
  { id: 'left', name: 'Lijevo' }, { id: 'right', name: 'Desno' }, { id: 'jump', name: 'Skok' }, { id: 'attack', name: 'Udarac' },
  { id: 'special', name: 'Posebna moć' }, { id: 'swap', name: 'Promjena junaka' }, { id: 'pause', name: 'Pauza' },
];
const k = (code: string, label: string): Key => ({ code, label });
export const defaultKeys = (): Keymap => ({
  left: [k('KeyA', 'A'), k('ArrowLeft', '←')], right: [k('KeyD', 'D'), k('ArrowRight', '→')], jump: [k('Space', 'Razmak'), k('KeyW', 'W')],
  attack: [k('KeyF', 'F'), k('KeyJ', 'J')], special: [k('KeyE', 'E'), k('KeyS', 'S')], swap: [k('KeyQ', 'Q'), k('Tab', 'Tab')], pause: [k('Escape', 'Esc'), k('KeyP', 'P')],
});

const NAMES: Record<string, string> = {
  Space: 'Razmak', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: '⌫',
  ShiftLeft: 'Shift L', ShiftRight: 'Shift D', ControlLeft: 'Ctrl L', ControlRight: 'Ctrl D', AltLeft: 'Alt', AltRight: 'AltGr',
};
/** Tipke koje preglednik ili sustav drže za sebe. */
const RESERVED = /^(F\d+|Meta\w*|OS\w*|ContextMenu|PrintScreen|CapsLock|Delete|Insert|NumLock|ScrollLock|Pause)$/;
export const usable = (code: string) => Boolean(code) && !RESERVED.test(code);
export function keyFrom(code: string, key: string): Key {
  if (NAMES[code]) return { code, label: NAMES[code] };
  if (code.startsWith('Numpad')) return { code, label: `Num ${key.length === 1 ? key : code.slice(6)}` };
  return { code, label: key.length === 1 ? key.toUpperCase() : code.replace(/^(Key|Digit)/, '') };
}

/**
 * Dodjeljuje tipku radnji. Ako je tipku već imala druga radnja, dobiva onu
 * koja se ovdje oslobodila, pa nijedna radnja nikad ne ostane bez tipke.
 */
export function assign(map: Keymap, button: Button, slot: number, key: Key): Keymap {
  const next = Object.fromEntries(Object.entries(map).map(([b, keys]) => [b, [...keys]])) as Keymap;
  const old = next[button][slot];
  for (const keys of Object.values(next)) keys.forEach((other, i) => { if (other.code === key.code) keys[i] = old; });
  next[button][slot] = key;
  return next;
}
export function isKeymap(v: unknown): v is Keymap {
  if (typeof v !== 'object' || v === null) return false;
  const map = v as Record<string, unknown>, used = new Set<string>();
  return ACTIONS.every(({ id }) => {
    const keys = map[id];
    return Array.isArray(keys) && keys.length === 2 && keys.every((key) => {
      if (typeof key?.code !== 'string' || typeof key?.label !== 'string' || key.label.length > 12 || !usable(key.code) || used.has(key.code)) return false;
      used.add(key.code);
      return true;
    });
  });
}
