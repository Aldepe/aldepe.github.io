const STORAGE_KEY = 'booted';

// Fake BIOS screen the first time someone opens the site. Any key or click skips it.
export async function boot() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (localStorage.getItem(STORAGE_KEY) || reducedMotion) {
    return;
  }
  localStorage.setItem(STORAGE_KEY, 'yes');

  const screen = document.createElement('div');
  screen.className = 'boot';
  screen.setAttribute('aria-hidden', 'true');
  document.body.append(screen);

  let skipped = false;
  const skip = () => (skipped = true);
  window.addEventListener('keydown', skip, { once: true });
  screen.addEventListener('click', skip, { once: true });

  const lines = [
    'ALDEPE BIOS v1.0',
    'Memory test ........ 640K OK',
    'Loading resume ..... OK',
    `Data from .......... ${await dataDate()}`,
    'Starting game...',
  ];
  for (const line of lines) {
    if (skipped) break;
    screen.textContent += line + '\n';
    await wait(260);
  }

  screen.remove();
  wipe();
}

async function dataDate() {
  try {
    const meta = await fetch('api/meta.json').then((r) => r.json());
    return meta.generatedAt.slice(0, 10);
  } catch {
    return 'local';
  }
}

// Blocks of colour that vanish at random, like an old game changing screen.
function wipe() {
  const grid = document.createElement('div');
  grid.className = 'wipe';
  grid.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 160; i++) {
    const block = document.createElement('span');
    block.style.animationDelay = `${Math.random() * 0.4}s`;
    grid.append(block);
  }
  document.body.append(grid);
  setTimeout(() => grid.remove(), 1000);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
