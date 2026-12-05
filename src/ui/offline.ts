(() => {
  const bridge = (window as unknown as { offline: { retry(): Promise<boolean> } }).offline;
  const button = document.getElementById('retry') as HTMLButtonElement;
  button.addEventListener('click', () => {
    button.disabled = true;
    button.textContent = 'Checking…';
    void bridge.retry().then((online) => {
      button.textContent = online ? 'Reloading…' : 'Still offline';
      setTimeout(() => {
        button.disabled = false;
        button.textContent = 'Retry now';
      }, 1800);
    });
  });
})();
