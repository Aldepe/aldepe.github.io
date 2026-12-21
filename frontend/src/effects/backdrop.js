// Falling stars, a moving floor grid and a small sprite walking by.
export function addBackdrop() {
  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.innerHTML = '<div class="stars"></div><div class="floor"></div><div class="sprite robot"></div>';
  document.body.prepend(backdrop);
}
