// The tab bar.
(() => {
  const tabs = document.getElementById('tabs') as HTMLElement;
  const marker = document.getElementById('marker') as HTMLElement;
  const settings = document.getElementById('settings') as HTMLElement;
  const add = document.getElementById('add') as HTMLElement;
  settings.append(icon('sliders'));
  add.append(icon('plus'));
  add.addEventListener('click', () => void chinwag.act({ do: 'settings', add: true }));
  settings.addEventListener('click', () => void chinwag.act({ do: 'settings' }));

  let current: UiState | undefined;
  const place = () => {
    const open = tabs.querySelector<HTMLElement>('.tab[aria-selected="true"]');
    marker.classList.toggle('on', !!open);
    if (!open) return;
    const top = document.body.dataset.position === 'top';
    const box = open.getBoundingClientRect();
    const parent = tabs.getBoundingClientRect();
    const x = top ? box.left - parent.left + (box.width - 20) / 2 : 0;
    const y = top ? 0 : box.top - parent.top + tabs.scrollTop + (box.height - 20) / 2;
    marker.style.setProperty('--x', `${x}px`);
    marker.style.setProperty('--y', `${y}px`);
  };

  function render(state: UiState): void {
    current = state;
    document.body.dataset.position = state.settings.tabPosition;
    tabs.setAttribute('aria-orientation', state.settings.tabPosition === 'top' ? 'horizontal' : 'vertical');
    const shown = state.apps.filter((a) => a.enabled && !a.hidden);
    sync(
      tabs,
      shown,
      (a) => a.id,
      (a) => {
        const tab = el('button', { class: 'tab', type: 'button', role: 'tab' }, appIcon('', 30));
        tab.addEventListener('click', () => void chinwag.act({ do: 'open', id: a.id }));
        return tab;
      },
      (tab, a) => {
        const label = a.unread ? `${a.name}, ${a.unread} unread` : a.asleep ? `${a.name} (asleep)` : a.name;
        tab.title = label;
        tab.setAttribute('aria-label', label);
        tab.setAttribute('aria-selected', String(a.id === state.active));
        tab.classList.toggle('asleep', a.asleep);
        setAppIcon(tab.querySelector<HTMLElement>('.app-icon') as HTMLElement, a.icon);
        let badge = tab.querySelector<HTMLElement>('.badge');
        if (!a.unread) badge?.remove();
        else {
          badge ??= tab.appendChild(el('span', { class: 'badge' }));
          const text = a.unread > 99 ? '99+' : String(a.unread);
          if (badge.textContent !== text) badge.textContent = text;
        }
      },
    );
    settings.setAttribute('aria-current', String(state.active === 'settings'));
    requestAnimationFrame(place);
  }

  window.addEventListener('resize', () => requestAnimationFrame(place));
  tabs.addEventListener('scroll', place);
  chinwag.onState(render);
  void chinwag.state().then(render);
  void current;
})();
