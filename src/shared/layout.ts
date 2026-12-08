import type { TabPosition } from './settings';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const SIDE = 60;
export const TOP = 52;

/** Where the tab bar and the page go inside a window. */
export function layout(width: number, height: number, position: TabPosition, visible: boolean): { bar: Box; page: Box } {
  const rest = (n: number) => Math.max(0, n);
  if (!visible) return { bar: { x: 0, y: 0, width: 0, height: 0 }, page: { x: 0, y: 0, width, height } };
  if (position === 'top') {
    return { bar: { x: 0, y: 0, width, height: TOP }, page: { x: 0, y: TOP, width, height: rest(height - TOP) } };
  }
  const left = position === 'left';
  return {
    bar: { x: left ? 0 : rest(width - SIDE), y: 0, width: SIDE, height },
    page: { x: left ? SIDE : 0, y: 0, width: rest(width - SIDE), height },
  };
}

export type Shortcut =
  | { action: 'select'; index: number }
  | {
      action:
        | 'settings'
        | 'toggle-bar'
        | 'next'
        | 'previous'
        | 'quit'
        | 'close'
        | 'reload'
        | 'devtools'
        | 'zoom-in'
        | 'zoom-out'
        | 'zoom-reset';
    };

const plain: Record<string, Exclude<Shortcut, { action: 'select' }>['action']> = {
  ',': 'settings',
  q: 'quit',
  w: 'close',
  r: 'reload',
  '=': 'zoom-in',
  '+': 'zoom-in',
  '-': 'zoom-out',
  '0': 'zoom-reset',
};

/** Keyboard shortcuts, recognised whichever page has focus. */
export function shortcut(input: {
  type: string;
  key: string;
  control: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
}): Shortcut | null {
  if (input.type !== 'keyDown' || !input.control || input.alt || input.meta) return null;
  const key = input.key.toLowerCase();
  if (key === 'tab') return { action: input.shift ? 'previous' : 'next' };
  if (input.shift && key === 'b') return { action: 'toggle-bar' };
  if (input.shift && key === 'i') return { action: 'devtools' };
  if (input.shift && key !== '+') return null; // "+" needs Shift on many keyboards
  if (/^[1-9]$/.test(key)) return { action: 'select', index: Number(key) - 1 };
  const action = plain[key];
  return action ? { action } : null;
}

/** The count that chat sites put in their page title, such as "(3) WhatsApp". */
export const unreadFrom = (title: string): number => Number(/^\((\d+)\+?\)/.exec(title)?.[1] ?? 0);
