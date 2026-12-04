// Shared by Chinwag's own pages. These are plain scripts, not modules, because
// the pages load them with <script>. Nothing here may use import or export.

type UiState = import('../shared/ui').UiState;
type UiApp = import('../shared/ui').UiApp;
type Outcome = { error?: string };

declare const chinwag: {
  state(): Promise<UiState>;
  act(action: object): Promise<Outcome>;
  preview(template: string, scheme: string): Promise<string>;
  onState(listener: (state: UiState) => void): void;
};

type Child = Node | string | null | false | undefined;

/** Builds an element: properties are set directly, "aria-*", "data-*" and "role" as attributes. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key === 'class') node.className = String(value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value as EventListener);
    else if (key.startsWith('aria-') || key.startsWith('data-') || key === 'role') node.setAttribute(key, String(value));
    else (node as unknown as Record<string, unknown>)[key] = value;
  }
  node.append(...children.filter((c): c is Node | string => c !== null && c !== false && c !== undefined));
  return node;
}

const PATHS: Record<string, string> = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  apps: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m5 17 5-4 4 3 2-2 3 3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  tabs: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M9 5v4"/>',
  windows: '<rect x="3" y="4" width="11" height="9" rx="2"/><rect x="10" y="11" width="11" height="9" rx="2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/>',
  moon2: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.1"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
};

function icon(name: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'i');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = PATHS[name] ?? '';
  return svg;
}

/** An app's icon on its plate. An empty source shows a quiet placeholder while it is fetched. */
function appIcon(source: string, size = 40, waiting = false): HTMLElement {
  const holder = el('span', { class: 'app-icon', style: `--s:${size}px` });
  setAppIcon(holder, source, waiting);
  return holder;
}
function setAppIcon(holder: HTMLElement, source: string, waiting = false): void {
  holder.classList.toggle('empty', !source && waiting);
  let image = holder.querySelector('img');
  if (!source) {
    image?.remove();
    return;
  }
  image ??= holder.appendChild(el('img', { alt: '', draggable: false }));
  if (image.getAttribute('src') !== source) image.src = source;
}

/** Keeps the keyed children of a parent in step with a list, reusing elements so transitions play. */
function sync<T>(
  parent: HTMLElement,
  items: readonly T[],
  key: (item: T) => string,
  make: (item: T) => HTMLElement,
  update: (node: HTMLElement, item: T) => void,
): void {
  const keyed = () => [...parent.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.dataset.key !== undefined);
  const existing = new Map(keyed().map((c) => [c.dataset.key as string, c]));
  const animate = parent.dataset.ready === 'true';
  items.forEach((item, index) => {
    const k = key(item);
    let node = existing.get(k);
    if (node) {
      existing.delete(k);
    } else {
      node = make(item);
      node.dataset.key = k;
      if (animate) {
        node.classList.add('enter');
        node.addEventListener('animationend', () => (node as HTMLElement).classList.remove('enter'), { once: true });
      }
    }
    update(node, item);
    const at = keyed()[index];
    if (at !== node) parent.insertBefore(node, at ?? null);
  });
  for (const node of existing.values()) node.remove();
  parent.dataset.ready = 'true';
}

// ---------- Components ----------

interface SwitchControl {
  el: HTMLButtonElement;
  set(on: boolean, disabled?: boolean): void;
}
function makeSwitch(label: string, change: (on: boolean) => void): SwitchControl {
  const button = el('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': 'false', 'aria-label': label });
  button.addEventListener('click', () => change(button.getAttribute('aria-checked') !== 'true'));
  return {
    el: button,
    set: (on, disabled = false) => {
      button.setAttribute('aria-checked', String(on));
      button.disabled = disabled;
    },
  };
}

interface SegmentedControl {
  el: HTMLElement;
  set(value: string): void;
}
function makeSegmented(label: string, options: [string, string, string?][], change: (value: string) => void): SegmentedControl {
  const root = el('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label });
  root.style.setProperty('--n', String(options.length));
  const buttons = options.map(([value, text, glyph]) => {
    const button = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false' }, glyph ? icon(glyph) : null, text);
    button.dataset.value = value;
    button.addEventListener('click', () => change(value));
    root.append(button);
    return button;
  });
  return {
    el: root,
    set: (value) => {
      buttons.forEach((b, i) => {
        const on = b.dataset.value === value;
        b.setAttribute('aria-checked', String(on));
        if (on) root.style.setProperty('--at', String(i));
      });
    },
  };
}

interface SelectOption {
  value: string;
  label: string;
  icon?: string;
}
interface SelectControl {
  el: HTMLElement;
  set(options: SelectOption[], value: string): void;
}
/** A dropdown in the page's own style. The list is a popover, so it clears dialogs and scroll areas. */
function makeSelect(label: string, change: (value: string) => void): SelectControl {
  const text = el('span', { class: 'label' });
  const button = el(
    'button',
    { type: 'button', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': label },
    text,
    el('span', { class: 'chev' }, icon('chevron')),
  );
  const menu = el('div', { class: 'menu', role: 'listbox', popover: 'auto', 'aria-label': label });
  const root = el('div', { class: 'select' }, button, menu);
  let options: SelectOption[] = [];
  let value = '';
  let active = 0;
  const mark = () =>
    [...menu.children].forEach((o, i) => {
      o.setAttribute('data-active', String(i === active));
    });
  const pick = (index: number) => {
    const chosen = options[index];
    menu.hidePopover();
    if (chosen && chosen.value !== value) change(chosen.value);
  };
  const place = () => {
    const box = button.getBoundingClientRect();
    menu.style.minWidth = `${box.width}px`;
    const below = window.innerHeight - box.bottom;
    const tall = Math.min(menu.scrollHeight, 280);
    const up = below < tall + 12 && box.top > below;
    menu.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = up ? `${box.top - tall - 6}px` : `${box.bottom + 6}px`;
    menu.style.transformOrigin = up ? 'bottom' : 'top';
  };
  button.addEventListener('click', () => {
    if (menu.matches(':popover-open')) {
      menu.hidePopover();
      return;
    }
    menu.showPopover();
    active = Math.max(
      0,
      options.findIndex((o) => o.value === value),
    );
    place();
    mark();
    menu.focus();
  });
  menu.tabIndex = -1;
  menu.addEventListener('toggle', (event) => {
    const open = (event as ToggleEvent).newState === 'open';
    button.setAttribute('aria-expanded', String(open));
    if (!open && menu.contains(document.activeElement)) button.focus();
  });
  const keys = (event: KeyboardEvent) => {
    const open = menu.matches(':popover-open');
    if (!open && ['ArrowDown', 'ArrowUp'].includes(event.key) && event.target === button) {
      event.preventDefault();
      return button.click();
    }
    if (!open) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      mark();
      menu.children[active]?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pick(active);
    } else if (event.key.length === 1) {
      const found = options.findIndex((o) => o.label.toLowerCase().startsWith(event.key.toLowerCase()));
      if (found >= 0) {
        active = found;
        mark();
        menu.children[found]?.scrollIntoView({ block: 'nearest' });
      }
    }
  };
  button.addEventListener('keydown', keys);
  menu.addEventListener('keydown', keys);
  return {
    el: root,
    set: (next, current) => {
      options = next;
      value = current;
      const chosen = next.find((o) => o.value === current) ?? next[0];
      text.textContent = chosen?.label ?? '';
      menu.replaceChildren(
        ...next.map((o, i) => {
          const item = el(
            'button',
            { type: 'button', class: 'option', role: 'option', tabIndex: -1, 'aria-selected': String(o.value === current) },
            o.icon ? appIcon(o.icon, 22) : null,
            el('span', {}, o.label),
            el('span', { class: 'check' }, icon('check')),
          );
          item.addEventListener('click', () => pick(i));
          item.addEventListener('mousemove', () => {
            active = i;
            mark();
          });
          return item;
        }),
      );
    },
  };
}

let toastTimer = 0;
function toast(text: string, bad = false): void {
  const node =
    document.getElementById('toast') ?? document.body.appendChild(el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }));
  node.textContent = text;
  node.classList.toggle('bad', bad);
  void node.offsetWidth; // lets the transition start from the hidden state
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.classList.remove('show'), bad ? 5000 : 3500);
}

/** Sends an action and shows the reason if it could not be done. */
async function act(action: object): Promise<Outcome> {
  const outcome = await chinwag.act(action);
  if (outcome.error) toast(outcome.error, true);
  return outcome;
}

const hostOf = (address: string): string => {
  try {
    return new URL(address).hostname;
  } catch {
    return address;
  }
};
