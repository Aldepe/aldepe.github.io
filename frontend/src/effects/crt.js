const STORAGE_KEY = 'crt';

// Screen lines and flicker. Some people find the flicker tiring, so it can be turned off.
export function addCrt() {
  const screen = document.createElement('div');
  screen.className = 'crt';
  screen.setAttribute('aria-hidden', 'true');
  document.body.append(screen);

  const button = document.createElement('button');
  button.className = 'crt-switch';
  button.type = 'button';
  document.body.append(button);

  const apply = (on) => {
    document.body.classList.toggle('crt-off', !on);
    button.textContent = on ? 'CRT on' : 'CRT off';
    button.setAttribute('aria-pressed', String(on));
  };

  apply(localStorage.getItem(STORAGE_KEY) !== 'off');
  button.addEventListener('click', () => {
    const on = document.body.classList.contains('crt-off');
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
    apply(on);
  });
}
