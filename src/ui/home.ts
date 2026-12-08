// Chinwag's settings page.
(() => {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  let state: UiState | undefined;
  let page = 'apps';
  let detail = '';
  let seenNotice = 0;
  let seenAdd = 0;
  let afterWelcome = false;
  const app = (id: string) => state?.apps.find((a) => a.id === id);
  const tabs = () => state?.settings.mode === 'tabs';

  // ---------- Navigation ----------

  const pages: [string, string, string][] = [
    ['apps', 'Apps', 'apps'],
    ['links', 'Links', 'link'],
    ['prefs', 'Preferences', 'sliders'],
  ];
  const nav = $('nav');
  for (const [id, label, glyph] of pages) {
    const button = el('button', { type: 'button' }, icon(glyph), label);
    button.dataset.page = id;
    button.addEventListener('click', () => show(id));
    nav.append(button);
  }
  function show(next: string): void {
    const changed = next !== page;
    page = next;
    for (const [id] of pages) {
      const section = $(`page-${id}`);
      const on = id === page;
      if (on && section.hidden && changed) {
        section.hidden = false;
        section.style.animation = 'none';
        void section.offsetWidth;
        section.style.animation = '';
      }
      section.hidden = !on;
    }
    nav.querySelectorAll('button').forEach((b) => {
      if (b.dataset.page === page) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    if (page === 'links') void chinwag.act({ do: 'refresh-links' });
  }

  // ---------- Apps ----------

  $('add-btn').append(icon('plus'), 'Add app');
  const reorder = $('reorder-btn');
  const setReorder = (on: boolean) => {
    $('list').classList.toggle('reorder', on);
    reorder.replaceChildren(on ? icon('check') : icon('grip'), on ? 'Done' : 'Reorder');
    reorder.classList.toggle('primary', false);
  };
  setReorder(false);
  reorder.addEventListener('click', () => setReorder(!$('list').classList.contains('reorder')));

  // Dragging a row by its handle. The other rows slide out of the way.
  let dragging: HTMLElement | null = null;
  function beginDrag(row: HTMLElement, event: PointerEvent): void {
    event.preventDefault();
    const list = $('list');
    dragging = row;
    row.classList.add('dragging');
    // The list holds the capture: moving the row itself in the page would drop it.
    list.setPointerCapture(event.pointerId);
    const others = () => [...list.children].filter((c): c is HTMLElement => c !== row && c instanceof HTMLElement);
    const move = (ev: PointerEvent) => {
      const before =
        others().find((r) => {
          const b = r.getBoundingClientRect();
          return ev.clientY < b.top + b.height / 2;
        }) ?? null;
      if (row.nextElementSibling === before) return;
      const first = new Map(others().map((r) => [r, r.getBoundingClientRect().top]));
      list.insertBefore(row, before);
      for (const [r, top] of first) {
        const delta = top - r.getBoundingClientRect().top;
        if (delta)
          r.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
            duration: 200,
            easing: 'cubic-bezier(.2,.7,.2,1)',
          });
      }
    };
    const end = () => {
      list.removeEventListener('pointermove', move);
      list.removeEventListener('pointerup', end);
      list.removeEventListener('pointercancel', end);
      row.classList.remove('dragging');
      dragging = null;
      void act({ do: 'order', ids: [...list.children].map((c) => (c as HTMLElement).dataset.key ?? '') });
    };
    list.addEventListener('pointermove', move);
    list.addEventListener('pointerup', end);
    list.addEventListener('pointercancel', end);
  }
  $('add-row').append(icon('plus'), 'Add another app');
  for (const id of ['add-btn', 'add-row']) $(id).addEventListener('click', () => openAdd());

  function status(a: UiApp): string {
    if (!a.enabled) return 'Turned off';
    if (a.hidden) return tabs() ? 'Hidden from the tab bar' : 'Hidden from the launcher';
    if (a.asleep) return 'Asleep · opens when you select it';
    return hostOf(a.address);
  }

  function makeRow(a: UiApp): HTMLElement {
    const main = el('button', { class: 'main', type: 'button' }, appIcon('', 44), el('span', { class: 'text' }, el('b'), el('small')));
    main.addEventListener('click', () => openDetail(a.id));
    const open = el('button', { class: 'btn small', type: 'button' }, 'Open');
    open.addEventListener('click', () => void act({ do: 'open', id: a.id }));
    const power = makeSwitch(`${a.name} on`, (on) => void act({ do: 'update', id: a.id, change: { enabled: on } }));
    const trash = el(
      'button',
      { class: 'btn quiet icon small', type: 'button', title: 'Remove', 'aria-label': `Remove ${a.name}` },
      icon('trash'),
    );
    trash.addEventListener('click', () => askRemove(a.id));
    const grip = el(
      'button',
      { class: 'grip', type: 'button', title: 'Drag to reorder', 'aria-label': `Move ${a.name}. Drag, or use the arrow keys.` },
      icon('grip'),
    );
    grip.addEventListener('pointerdown', (event) => beginDrag(row, event));
    grip.addEventListener('keydown', (event) => {
      const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      if (!by) return;
      event.preventDefault();
      const ids = (state?.apps ?? []).map((x) => x.id);
      const at = ids.indexOf(a.id);
      if (at + by < 0 || at + by >= ids.length) return;
      ids.splice(at + by, 0, ids.splice(at, 1)[0] as string);
      void act({ do: 'order', ids }).then(() => grip.focus());
    });
    const row = el('div', { class: 'row' }, grip, main, el('span', { class: 'unread', hidden: true }), open, trash, power.el);
    (row as unknown as { power: SwitchControl }).power = power;
    return row;
  }
  function updateRow(row: HTMLElement, a: UiApp): void {
    row.classList.toggle('off', !a.enabled);
    setAppIcon(row.querySelector<HTMLElement>('.app-icon') as HTMLElement, a.icon);
    const [name, sub] = row.querySelectorAll<HTMLElement>('.text b, .text small');
    (name as HTMLElement).textContent = a.name;
    (sub as HTMLElement).textContent = status(a);
    const unread = row.querySelector<HTMLElement>('.unread') as HTMLElement;
    unread.hidden = !a.unread;
    unread.textContent = a.unread > 99 ? '99+' : String(a.unread);
    (row.querySelector('.btn') as HTMLElement).toggleAttribute('hidden', !a.enabled);
    (row as unknown as { power: SwitchControl }).power.set(a.enabled);
  }

  function renderApps(s: UiState): void {
    if (dragging) return;
    sync($('list'), s.apps, (a) => a.id, makeRow, updateRow);
    const none = s.apps.length === 0;
    $('add-row').hidden = none;
    const empty = $('empty');
    empty.hidden = !none;
    if (none && !empty.firstChild) {
      const button = el('button', { class: 'btn primary', type: 'button' }, icon('plus'), 'Add your first app');
      button.addEventListener('click', () => openAdd());
      empty.append(el('h2', {}, 'No apps yet'), el('p', {}, 'Pick WhatsApp, Telegram, Slack and more, or add any website.'), button);
    }
  }

  // ---------- Rule editor ----------

  interface RuleEditor {
    el: HTMLElement;
    get(): { scheme: string; template: string }[];
    set(rules: { scheme: string; template: string }[]): void;
    first(): void;
  }
  function ruleEditor(single = false): RuleEditor {
    const root = el('div', { class: 'rules' });
    const rows = el('div', { class: 'rules' });
    const preview = (row: HTMLElement) => {
      const scheme = (row.querySelector<HTMLInputElement>('.scheme') as HTMLInputElement).value.trim().replace(/:\/*$/, '') || 'scheme';
      const template = (row.querySelector<HTMLInputElement>('.template') as HTMLInputElement).value.trim();
      const out = row.querySelector<HTMLElement>('.preview') as HTMLElement;
      if (!template) {
        out.textContent = '';
        return;
      }
      void chinwag.preview(template, scheme).then((address) => {
        out.textContent = `${scheme}:sample/path?id=42 opens ${address}`;
      });
    };
    const add = (scheme = '', template = '') => {
      const row = el(
        'div',
        { class: 'rule' },
        el('input', {
          class: 'input scheme mono',
          placeholder: 'reddit',
          'aria-label': 'Scheme',
          autocomplete: 'off',
          spellcheck: false,
          value: scheme,
        }),
        el('input', {
          class: 'input template mono',
          placeholder: 'https://www.reddit.com/{path}',
          'aria-label': 'Address to open',
          autocomplete: 'off',
          spellcheck: false,
          value: template,
        }),
        single
          ? null
          : el(
              'button',
              { class: 'btn quiet icon', type: 'button', 'aria-label': 'Remove this link type', onclick: () => row.remove() },
              icon('x'),
            ),
        el('div', { class: 'preview' }),
      );
      row.addEventListener('input', () => preview(row));
      rows.append(row);
      preview(row);
    };
    root.append(rows);
    if (!single) root.append(el('button', { class: 'btn small', type: 'button', onclick: () => add() }, icon('plus'), 'Add a link type'));
    return {
      el: root,
      get: () =>
        [...rows.children].map((r) => ({
          scheme: (r.querySelector<HTMLInputElement>('.scheme') as HTMLInputElement).value,
          template: (r.querySelector<HTMLInputElement>('.template') as HTMLInputElement).value,
        })),
      set: (rules) => {
        rows.replaceChildren();
        (rules.length ? rules : single ? [{ scheme: '', template: '' }] : []).forEach((r) => {
          add(r.scheme, r.template);
        });
      },
      first: () => rows.querySelector<HTMLInputElement>('input')?.focus(),
    };
  }
  const helpLink = (text: string, topic = 'links') =>
    el('button', { class: 'link-btn', type: 'button', onclick: () => void chinwag.act({ do: 'help', topic }) }, text);
  const syntax = () =>
    el(
      'details',
      {},
      el('summary', { class: 'muted' }, 'How addresses are written'),
      el(
        'p',
        { class: 'hint' },
        "Write the web address the app should open. {url} is the whole link, {path} what follows scheme://, {query} the part after ?, and {param:name} one value from the query. The address must be on the app's own domain. ",
        helpLink('Read the guide'),
      ),
    );

  // ---------- Dialogs ----------

  const dialogs: HTMLDialogElement[] = [];
  function dialog(): HTMLDialogElement {
    const d = el('dialog');
    d.addEventListener('click', (event) => {
      if (event.target === d) d.close();
    });
    document.body.append(d);
    dialogs.push(d);
    return d;
  }
  const closeButton = (d: HTMLDialogElement) =>
    el('button', { class: 'btn quiet icon', type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, icon('x'));

  // Add an app
  const addDialog = dialog();
  const addTitle = el('h2');
  const addSub = el('p');
  const addBack = el(
    'button',
    { class: 'btn quiet icon', type: 'button', 'aria-label': 'Back', hidden: true, onclick: () => addView('pick') },
    icon('back'),
  );
  addDialog.append(el('div', { class: 'dialog-head' }, addBack, el('div', { class: 'grow' }, addTitle, addSub), closeButton(addDialog)));
  const pickView = el('div', { class: 'view' });
  const grid = el('div', { class: 'grid' });
  pickView.append(
    grid,
    el(
      'p',
      { class: 'hint', style: 'margin:0' },
      'Add the same service twice to use a second account. Icons are fetched from each service when you open this.',
    ),
  );
  const customForm = el('form', { class: 'view', autocomplete: 'off' });
  const nameInput = el('input', { class: 'input', name: 'name', required: true, maxLength: 40, placeholder: 'Fastmail' });
  const urlInput = el('input', { class: 'input', name: 'url', required: true, placeholder: 'https://app.fastmail.com', spellcheck: false });
  const domainsInput = el('input', { class: 'input', name: 'domains', placeholder: 'login.example.com', spellcheck: false });
  const customRules = ruleEditor();
  const customProblem = el('p', { class: 'problem', role: 'alert' });
  const field = (label: string, input: HTMLElement, note = '') =>
    el('label', { class: 'field' }, el('span', {}, label), input, note ? el('small', {}, note) : null);
  customForm.append(
    field('Name', nameInput),
    field('Web address', urlInput),
    field('Other domains it signs in through', domainsInput, 'Optional, separated by spaces.'),
    el(
      'div',
      { class: 'field' },
      el('span', {}, 'Links it opens'),
      el('small', {}, 'Optional. Choose a scheme, such as "fastmail", and the address that should open when a link with it is clicked.'),
      customRules.el,
      syntax(),
      el('div', {}, helpLink('What is a scheme?')),
    ),
    customProblem,
    el(
      'div',
      { class: 'dialog-foot', style: 'margin:0 -20px -18px' },
      el('span', { class: 'grow' }),
      el('button', { class: 'btn', type: 'button', onclick: () => addView('pick') }, 'Back'),
      el('button', { class: 'btn primary', type: 'submit' }, 'Add app'),
    ),
  );
  const addBody = el('div', { class: 'dialog-body' }, pickView, customForm);
  addDialog.append(addBody);
  function addView(view: 'pick' | 'custom'): void {
    const custom = view === 'custom';
    pickView.hidden = custom;
    customForm.hidden = !custom;
    addBack.hidden = !custom;
    addTitle.textContent = custom ? 'Add a website' : 'Add an app';
    addSub.textContent = custom ? 'Any site that works in a browser.' : 'Pick a service, or add any website.';
    (custom ? customForm : pickView).classList.remove('enter');
    void (custom ? customForm : pickView).offsetWidth;
    (custom ? customForm : pickView).classList.add('enter');
    if (custom) nameInput.focus();
  }
  function openAdd(): void {
    if (state?.settings.mode === null) return;
    customForm.reset();
    customRules.set([]);
    customProblem.textContent = '';
    addView('pick');
    if (!addDialog.open) addDialog.showModal();
    void chinwag.act({ do: 'catalog-icons' });
  }
  customForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const outcome = await chinwag.act({
      do: 'add',
      request: {
        type: 'custom',
        name: nameInput.value,
        url: urlInput.value,
        domains: domainsInput.value,
        links: customRules.get(),
      },
    });
    if (outcome.error) customProblem.textContent = outcome.error;
    else addDialog.close();
  });
  function renderCatalog(s: UiState): void {
    const items = [
      ...s.catalog.map((c) => ({ ...c, site: false })),
      { type: 'custom', name: 'Any website', icon: '', colour: '', loading: false, site: true },
    ];
    sync(
      grid,
      items,
      (c) => c.type,
      (c) => {
        const holder = c.site ? el('span', { class: 'app-icon' }, icon('globe')) : appIcon('', 46, true);
        const tile = el('button', { class: c.site ? 'tile site' : 'tile', type: 'button' }, holder, el('span', {}, c.name));
        tile.addEventListener('click', async () => {
          if (c.site) return addView('custom');
          const outcome = await act({ do: 'add', request: { type: c.type } });
          if (!outcome.error) addDialog.close();
        });
        return tile;
      },
      (tile, c) => {
        if (!c.site) setAppIcon(tile.querySelector<HTMLElement>('.app-icon') as HTMLElement, c.icon, c.loading);
      },
    );
  }

  // Link type
  const linkDialog = dialog();
  let linkAppId = '';
  let linkOld = '';
  const linkApp = makeSelect('App', (id) => {
    linkAppId = id;
    linkApp.set(appChoices(), id);
  });
  const linkRule = ruleEditor(true);
  const linkProblem = el('p', { class: 'problem', role: 'alert' });
  const linkTitle = el('h2');
  linkDialog.append(
    el(
      'div',
      { class: 'dialog-head' },
      el('div', { class: 'grow' }, linkTitle, el('p', {}, 'Open a kind of link in one of your apps.')),
      closeButton(linkDialog),
    ),
    el(
      'div',
      { class: 'dialog-body' },
      el('div', { class: 'field' }, el('span', {}, 'Opens in'), linkApp.el),
      el(
        'div',
        { class: 'field' },
        el('span', {}, 'Scheme and address'),
        linkRule.el,
        el(
          'small',
          {},
          'Left box: the scheme, typed without "://". It is what comes before the colon in a link, like "mailto" in mailto:someone. Right box: the https address to open. Example: reddit and https://www.reddit.com/{path} makes reddit:r/linux open reddit.com/r/linux.',
        ),
      ),
      syntax(),
      el('div', {}, helpLink('What is a scheme?')),
      linkProblem,
    ),
    el(
      'div',
      { class: 'dialog-foot' },
      el('span', { class: 'grow' }),
      el('button', { class: 'btn', type: 'button', onclick: () => linkDialog.close() }, 'Cancel'),
      el('button', { class: 'btn primary', type: 'button', onclick: () => void saveRule() }, 'Save'),
    ),
  );
  function appChoices(): SelectOption[] {
    return (state?.apps ?? []).map((a) => ({ value: a.id, label: a.name, icon: a.icon }));
  }
  function openRule(id: string, rule?: { scheme: string; template: string }): void {
    if (!state?.apps.length) {
      toast('Add an app first.');
      return;
    }
    linkAppId = id || (state.apps.find((a) => a.type === 'custom') ?? (state.apps[0] as UiApp)).id;
    linkOld = rule?.scheme ?? '';
    linkTitle.textContent = rule ? 'Edit link type' : 'Add a link type';
    linkApp.set(appChoices(), linkAppId);
    linkRule.set(rule ? [rule] : []);
    linkProblem.textContent = '';
    if (!linkDialog.open) linkDialog.showModal();
    linkRule.first();
  }
  async function saveRule(): Promise<void> {
    const target = app(linkAppId);
    if (!target) return;
    const [rule] = linkRule.get();
    const kept = target.links.filter((r) => r.scheme !== linkOld);
    const outcome = await chinwag.act({ do: 'update', id: target.id, change: { links: [...kept, rule] } });
    if (outcome.error) linkProblem.textContent = outcome.error;
    else {
      linkDialog.close();
      toast('Link type saved.');
    }
  }

  // Removing an app or signing out, after asking
  const confirmDialog = dialog();
  const confirmTitle = el('h2');
  const confirmText = el('p', { class: 'muted' });
  const confirmCancel = el('button', { class: 'btn', type: 'button', onclick: () => confirmDialog.close() });
  const confirmButton = el('button', { class: 'btn solid-danger', type: 'button' });
  let confirmId = '';
  let confirmKind: 'remove' | 'sign-out' = 'remove';
  confirmDialog.style.width = 'min(440px, calc(100vw - 32px))';
  confirmDialog.append(
    el('div', { class: 'dialog-head' }, el('div', { class: 'grow' }, confirmTitle)),
    el('div', { class: 'dialog-body' }, confirmText),
    el('div', { class: 'dialog-foot' }, el('span', { class: 'grow' }), confirmCancel, confirmButton),
  );
  confirmButton.addEventListener('click', async () => {
    const id = confirmId;
    const kind = confirmKind;
    confirmDialog.close();
    const out = kind === 'remove' ? await act({ do: 'remove', id }) : await act({ do: 'sign-out', id });
    if (out.error) return;
    toast(kind === 'remove' ? 'App removed.' : 'Signed out.');
    if (kind === 'remove' && detail === id) appDialog.close();
  });
  function askRemove(id: string): void {
    const a = app(id);
    if (!a) return;
    confirmId = id;
    confirmKind = 'remove';
    confirmTitle.textContent = `Remove ${a.name}?`;
    confirmText.textContent =
      'Its sign-in and data on this computer are deleted, and any launcher entry goes with it. This cannot be undone.';
    confirmCancel.textContent = 'Keep it';
    confirmButton.textContent = 'Remove app';
    confirmDialog.showModal();
  }
  function askSignOut(id: string): void {
    const a = app(id);
    if (!a) return;
    confirmId = id;
    confirmKind = 'sign-out';
    confirmTitle.textContent = `Sign out of ${a.name}?`;
    confirmText.textContent =
      'Its sign-in and data on this computer are deleted. The app stays in your list, and you can sign in again next time.';
    confirmCancel.textContent = 'Cancel';
    confirmButton.textContent = 'Sign out';
    confirmDialog.showModal();
  }

  // One app
  const appDialog = dialog();
  const detailIcon = appIcon('', 52);
  const detailName = el('input', { class: 'input name-input', maxLength: 40, spellcheck: false, 'aria-label': 'App name' });
  const detailSub = el('p');
  detailName.addEventListener('change', () => void act({ do: 'update', id: detail, change: { name: detailName.value } }));
  detailName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') detailName.blur();
  });
  const toggles: [string, string, string, (a: UiApp) => boolean, (on: boolean) => object][] = [
    ['enabled', 'Turned on', 'Off keeps your sign-in but does not load the app.', (a) => a.enabled, (on) => ({ enabled: on })],
    ['hidden', 'Show it', '', (a) => !a.hidden, (on) => ({ hidden: !on })],
    ['notifications', 'Notifications', "Show this app's notifications.", (a) => a.notifications, (on) => ({ notifications: on })],
    [
      'sleep',
      'Sleep when idle',
      'Unloads after ten idle minutes. A sleeping app cannot notify you.',
      (a) => a.sleep,
      (on) => ({ sleep: on }),
    ],
    [
      'webLinks',
      'Open its web links here',
      'Links to this service, clicked in other apps, open in this one.',
      (a) => a.webLinks,
      (on) => ({ webLinks: on }),
    ],
  ];
  type ToggleControl = { sw: SwitchControl; title: HTMLElement; note: HTMLElement };
  const toggleControls = new Map<string, ToggleControl>();
  const control = (key: string) => toggleControls.get(key) as ToggleControl;
  const toggleGroup = el('div', { class: 'group' });
  for (const [key, title, note, , change] of toggles) {
    const sw = makeSwitch(title, (on) => void act({ do: 'update', id: detail, change: change(on) }));
    const t = el('b', {}, title);
    const n = el('small', {}, note);
    toggleControls.set(key, { sw, title: t, note: n });
    toggleGroup.append(el('div', { class: 'line' }, el('div', { class: 'text' }, t, n), sw.el));
  }
  const builtIn = el('div', { class: 'chips' });
  const ruleList = el('div', { class: 'group' });
  const iconRow = el(
    'div',
    { class: 'line' },
    el('div', { class: 'text' }, el('b', {}, 'Icon'), el('small', {}, 'Taken from the site. Use your own picture if it looks wrong.')),
    el(
      'div',
      { class: 'after' },
      el(
        'button',
        { class: 'btn small', type: 'button', onclick: () => void act({ do: 'icon', id: detail, choose: true }) },
        icon('image'),
        'Choose image',
      ),
      el(
        'button',
        { class: 'btn small', type: 'button', onclick: () => void act({ do: 'icon', id: detail, choose: false }) },
        icon('refresh'),
        'Fetch again',
      ),
    ),
  );
  const dataRow = el(
    'div',
    { class: 'line' },
    el(
      'div',
      { class: 'text' },
      el('b', {}, 'Data'),
      el('small', {}, 'Clear the cache if the app will not load. Signing out deletes its sign-in on this computer.'),
    ),
    el(
      'div',
      { class: 'after' },
      el(
        'button',
        {
          class: 'btn small',
          type: 'button',
          onclick: async () => {
            const out = await act({ do: 'clear-cache', id: detail });
            if (!out.error) toast('Cache cleared.');
          },
        },
        icon('refresh'),
        'Clear cache',
      ),
      el('button', { class: 'btn small danger', type: 'button', onclick: () => askSignOut(detail) }, 'Sign out'),
    ),
  );
  const moveUp = el(
    'button',
    { class: 'btn icon', type: 'button', 'aria-label': 'Move up', onclick: () => void act({ do: 'move', id: detail, by: -1 }) },
    icon('up'),
  );
  const moveDown = el(
    'button',
    { class: 'btn icon', type: 'button', 'aria-label': 'Move down', onclick: () => void act({ do: 'move', id: detail, by: 1 }) },
    icon('down'),
  );
  const remove = el('button', { class: 'btn danger', type: 'button', onclick: () => askRemove(detail) }, icon('trash'), 'Remove');
  appDialog.append(
    el('div', { class: 'dialog-head' }, detailIcon, el('div', { class: 'grow' }, detailName, detailSub), closeButton(appDialog)),
    el(
      'div',
      { class: 'dialog-body' },
      toggleGroup,
      iconRow,
      dataRow,
      el(
        'div',
        { class: 'field' },
        el('span', {}, 'Links it opens'),
        builtIn,
        ruleList,
        el(
          'div',
          {},
          el('button', { class: 'btn small', type: 'button', onclick: () => openRule(detail) }, icon('plus'), 'Add a link type'),
        ),
      ),
    ),
    el(
      'div',
      { class: 'dialog-foot' },
      moveUp,
      moveDown,
      el('span', { class: 'grow' }),
      remove,
      el('button', { class: 'btn primary', type: 'button', onclick: () => appDialog.close() }, 'Done'),
    ),
  );
  function openDetail(id: string): void {
    detail = id;
    fillDetail();
    if (!appDialog.open) appDialog.showModal();
  }
  appDialog.addEventListener('close', () => {
    detail = '';
  });
  function fillDetail(): void {
    const a = app(detail);
    if (!a) return void (appDialog.open && appDialog.close());
    setAppIcon(detailIcon, a.icon);
    if (document.activeElement !== detailName) detailName.value = a.name;
    detailSub.textContent = hostOf(a.address);
    for (const [key, , , get] of toggles) control(key).sw.set(get(a));
    control('hidden').title.textContent = tabs() ? 'In the tab bar' : 'In the launcher';
    control('hidden').note.textContent = tabs() ? 'Ctrl+1 to 9 picks a tab.' : 'Hidden apps keep running but have no launcher entry.';
    const idx = (state as UiState).apps.findIndex((x) => x.id === a.id);
    moveUp.disabled = idx === 0;
    moveDown.disabled = idx === (state as UiState).apps.length - 1;
    builtIn.replaceChildren(...a.builtIn.map((s) => el('span', { class: 'chip mono' }, `${s}://`)));
    builtIn.hidden = !a.builtIn.length;
    ruleList.hidden = !a.links.length;
    ruleList.replaceChildren(
      ...a.links.map((r) =>
        el(
          'div',
          { class: 'rule-row' },
          el('span', { class: 'chip mono' }, `${r.scheme}://`),
          el('span', { class: 'text mono muted' }, r.template),
          el('button', { class: 'btn quiet small', type: 'button', onclick: () => openRule(a.id, r) }, 'Edit'),
          el(
            'button',
            {
              class: 'btn quiet icon small',
              type: 'button',
              'aria-label': `Remove ${r.scheme}`,
              onclick: () => void act({ do: 'update', id: a.id, change: { links: a.links.filter((x) => x.scheme !== r.scheme) } }),
            },
            icon('x'),
          ),
        ),
      ),
    );
  }

  // ---------- Links ----------

  function renderLinks(s: UiState): void {
    $('rule-btn').replaceChildren(icon('plus'), 'Add link type');
    $('schemes-empty').hidden = s.schemes.length > 0;
    sync(
      $('schemes'),
      s.schemes,
      (x) => x.scheme,
      (x) => {
        const sw = makeSwitch(`Open ${x.scheme} links in Chinwag`, (on) => void act({ do: 'claim', scheme: x.scheme, on }));
        const row = el(
          'div',
          { class: 'line' },
          el('span', { class: 'chip mono' }, `${x.scheme}://`),
          el('div', { class: 'text' }, el('b'), el('small')),
          el('span', { class: 'stack' }),
          sw.el,
        );
        (row as unknown as { sw: SwitchControl }).sw = sw;
        return row;
      },
      (row, x) => {
        const [title, note] = row.querySelectorAll<HTMLElement>('.text b, .text small');
        (title as HTMLElement).textContent = x.apps.length
          ? `Opens in ${x.apps.map((a) => a.name).join(' or ')}`
          : 'No app turned on for this';
        const ours = x.handler?.ours === true;
        (note as HTMLElement).replaceChildren(
          el('span', { class: ours ? 'dot ok' : 'dot' }),
          x.handler === null
            ? 'Nothing on this computer opens these yet.'
            : ours
              ? 'Chinwag opens these.'
              : `Currently opened by ${x.handler.name}.`,
        );
        const stack = row.querySelector<HTMLElement>('.stack') as HTMLElement;
        stack.replaceChildren(...x.apps.slice(0, 3).map((a) => appIcon(a.icon, 28)));
        (row as unknown as { sw: SwitchControl }).sw.set(ours, x.apps.length === 0);
      },
    );
    $('choice-block').hidden = s.choices.length === 0;
    sync(
      $('choices'),
      s.choices,
      (c) => c.key,
      (c) => {
        const select = makeSelect(`App for ${c.label}`, (id) => void act({ do: 'target', key: c.key, id }));
        const row = el(
          'div',
          { class: 'line' },
          el('div', { class: 'text' }, el('b'), el('small', {}, 'Several apps could open it.')),
          select.el,
        );
        (row as unknown as { select: SelectControl }).select = select;
        return row;
      },
      (row, c) => {
        (row.querySelector('b') as HTMLElement).textContent = c.label.endsWith(':') ? `${c.label.slice(0, -1)} links` : `${c.label} links`;
        (row as unknown as { select: SelectControl }).select.set(
          [{ value: '', label: 'Ask each time' }, ...c.apps.map((a) => ({ value: a.id, label: a.name, icon: a.icon }))],
          c.target,
        );
      },
    );
  }
  $('rule-btn').addEventListener('click', () => openRule(''));
  $('help-links').append(helpLink('What is a scheme?'));
  const linkInput = el('input', {
    class: 'input mono',
    name: 'link',
    placeholder: 'https://x.com/someone/status/123 or tg://resolve?domain=durov',
    spellcheck: false,
    'aria-label': 'A link to open',
  });
  $('open-link').append(linkInput, el('button', { class: 'btn primary', type: 'submit' }, 'Open'));
  $('open-link').addEventListener('submit', async (event) => {
    event.preventDefault();
    const out = await act({ do: 'open-link', url: linkInput.value });
    if (!out.error && linkInput.value.trim()) linkInput.value = '';
  });

  // ---------- Preferences ----------

  const prefs = $('prefs');
  const prefControls: Record<string, { set(value: string | boolean): void }> = {};
  function prefRow(title: string, note: string, control: HTMLElement, only?: 'tabs'): HTMLElement {
    const row = el(
      'div',
      { class: 'line' },
      el('div', { class: 'text' }, el('b', {}, title), note ? el('small', {}, note) : null),
      control,
    );
    if (only) row.dataset.only = only;
    return row;
  }
  function pref(
    key: string,
    title: string,
    note: string,
    build: () => { el: HTMLElement; set(v: never): void },
    only?: 'tabs',
  ): HTMLElement {
    const control = build();
    prefControls[key] = control as unknown as { set(value: string | boolean): void };
    return prefRow(title, note, control.el, only);
  }
  const setPref = (key: string, value: string | boolean) => void act({ do: 'set', preference: { key, value } });
  const startupNote = el(
    'p',
    { class: 'hint', hidden: true },
    "Your desktop may not start programs at login by itself (Hyprland, sway, i3 and similar). If Chinwag does not start, add it to your window manager's startup instead. ",
    helpLink('How', 'startup'),
  );
  const restartBanner = el(
    'div',
    { class: 'banner', hidden: true },
    el('span', {}, 'Restart to use the new display system.'),
    el('button', { class: 'btn primary small', type: 'button', onclick: () => void act({ do: 'restart' }) }, 'Restart now'),
  );
  const displaySelect = makeSelect('Display system', (v) => setPref('display', v));
  prefControls.display = {
    set: (v) =>
      displaySelect.set(
        [
          { value: 'auto', label: 'Automatic' },
          { value: 'wayland', label: 'Wayland' },
          { value: 'x11', label: 'X11' },
        ],
        String(v),
      ),
  };
  const modeSeg = makeSegmented(
    'Layout',
    [
      ['tabs', 'Tabs', 'tabs'],
      ['separate', 'Separate', 'windows'],
    ],
    (v) => void act({ do: 'mode', mode: v }),
  );
  prefControls.mode = { set: (v) => modeSeg.set(String(v)) };
  prefs.append(
    el('h2', { class: 'group-title' }, 'Appearance'),
    el(
      'div',
      { class: 'card list-card' },
      pref('theme', 'Theme', 'Follows your system by default.', () => {
        const c = makeSegmented(
          'Theme',
          [
            ['system', 'System', 'monitor'],
            ['light', 'Light', 'sun'],
            ['dark', 'Dark', 'moon'],
          ],
          (v) => setPref('theme', v),
        );
        return c;
      }),
    ),
    el('h2', { class: 'group-title' }, 'Windows'),
    el(
      'div',
      { class: 'card list-card' },
      prefRow('Layout', 'Changing this restarts Chinwag. Your sign-ins stay.', modeSeg.el),
      pref(
        'tabPosition',
        'Tab bar position',
        '',
        () =>
          makeSegmented(
            'Tab bar position',
            [
              ['left', 'Left'],
              ['top', 'Top'],
              ['right', 'Right'],
            ],
            (v) => setPref('tabPosition', v),
          ),
        'tabs',
      ),
      pref(
        'tabBar',
        'Show the tab bar',
        'Ctrl+Shift+B shows or hides it.',
        () => makeSwitch('Show the tab bar', (v) => setPref('tabBar', v)),
        'tabs',
      ),
    ),
    el('h2', { class: 'group-title' }, 'Tray and startup'),
    el(
      'div',
      { class: 'card list-card' },
      pref('tray', 'Show a tray icon', 'Reach Chinwag from your panel and see unread messages. Needs a tray in your panel.', () =>
        makeSwitch('Show a tray icon', (v) => setPref('tray', v)),
      ),
      pref(
        'closeToTray',
        'Keep running when the window is closed',
        'Off: closing the window quits. On: it stays in the tray and keeps notifying you.',
        () => makeSwitch('Keep running when the window is closed', (v) => setPref('closeToTray', v)),
      ),
      pref('autostart', 'Start when I log in', 'Starts quietly in the background.', () =>
        makeSwitch('Start when I log in', (v) => setPref('autostart', v)),
      ),
    ),
    startupNote,
    el('h2', { class: 'group-title' }, 'Display'),
    el(
      'div',
      { class: 'card list-card' },
      prefRow(
        'Display system',
        'Automatic picks Wayland or X11 for your desktop. Switch here if scrolling, typing or loading lags.',
        displaySelect.el,
      ),
    ),
    restartBanner,
    el('h2', { class: 'group-title' }, 'Help'),
    el(
      'div',
      { class: 'card list-card' },
      prefRow(
        'Diagnostic report',
        'How recent launches started and used graphics. No messages or sign-ins.',
        el('button', { class: 'btn', type: 'button', onclick: () => void act({ do: 'report' }) }, icon('copy'), 'Copy report'),
      ),
      prefRow('Shortcuts', 'Ctrl+1 to 9 picks a tab, Ctrl+Tab moves between them, Ctrl+, opens settings.', el('span'), 'tabs'),
    ),
  );
  function renderPrefs(s: UiState): void {
    const v = s.settings;
    prefControls.theme?.set(v.theme);
    prefControls.mode?.set(v.mode ?? 'tabs');
    prefControls.tabPosition?.set(v.tabPosition);
    prefControls.tabBar?.set(v.tabBar);
    prefControls.tray?.set(v.tray);
    (prefControls.closeToTray as unknown as SwitchControl).set(v.closeToTray && v.tray, !v.tray);
    prefControls.autostart?.set(v.autostart);
    prefControls.display?.set(v.display ?? 'auto');
    startupNote.hidden = !(s.startupHint && v.autostart);
    restartBanner.hidden = !s.restartNeeded;
    prefs.querySelectorAll<HTMLElement>('[data-only="tabs"]').forEach((r) => {
      r.hidden = v.mode !== 'tabs';
    });
  }

  // ---------- Welcome ----------

  const welcome = $('welcome');
  function renderWelcome(): void {
    if (welcome.firstChild) return;
    const sketch = (kind: 'tabs' | 'windows') =>
      el(
        'div',
        { class: 'sketch' },
        ...(kind === 'tabs'
          ? [el('i', { style: 'left:8px;top:8px;width:16px;bottom:8px' }), el('i', { style: 'left:30px;top:8px;right:8px;bottom:8px' })]
          : [
              el('i', { style: 'left:10px;top:10px;width:70px;height:48px' }),
              el('i', { style: 'right:10px;bottom:10px;width:70px;height:48px' }),
            ]),
      );
    const choice = (mode: 'tabs' | 'separate', title: string, text: string) => {
      const button = el(
        'button',
        { class: 'choice', type: 'button' },
        sketch(mode === 'tabs' ? 'tabs' : 'windows'),
        el('b', {}, title),
        el('small', {}, text),
      );
      button.addEventListener('click', () => {
        afterWelcome = true;
        void act({ do: 'mode', mode });
      });
      return button;
    };
    welcome.append(
      el('img', { src: '../icons/128x128.png', alt: '', width: 56, height: 56 }),
      el('div', {}, el('h1', {}, 'How should your apps open?'), el('p', {}, 'You can change this later. Your sign-ins stay either way.')),
      el(
        'div',
        { class: 'choices' },
        choice('tabs', 'One window with tabs', 'Everything together. Uses less memory.'),
        choice('separate', 'Separate apps', 'Each app has its own window and launcher entry.'),
      ),
    );
  }

  // ---------- Putting it together ----------

  function render(s: UiState): void {
    state = s;
    const first = s.settings.mode === null;
    $('welcome').hidden = !first;
    $('shell').hidden = first;
    if (first) renderWelcome();
    $('version').textContent = `Version ${s.version}`;
    renderApps(s);
    renderCatalog(s);
    renderLinks(s);
    renderPrefs(s);
    if (detail) fillDetail();
    if (s.notice.n !== seenNotice) {
      seenNotice = s.notice.n;
      if (s.notice.text) toast(s.notice.text);
    }
    if (s.addRequest !== seenAdd) {
      seenAdd = s.addRequest;
      show('apps');
      openAdd();
    } else if (afterWelcome && !first) {
      afterWelcome = false;
      show('apps');
      openAdd();
    }
  }

  show('apps');
  chinwag.onState(render);
  void chinwag.state().then(render);
})();
