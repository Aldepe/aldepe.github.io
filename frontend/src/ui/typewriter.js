// Writes the text one letter at a time. Screen readers get the full text from the start.
export function typeInto(element, text, speed = 18) {
  element.setAttribute('aria-label', text);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element.textContent = text;
    return;
  }
  element.classList.add('typing');
  let shown = 0;
  const timer = setInterval(() => {
    // Stop if the screen was left before the text finished.
    if (!element.isConnected) {
      clearInterval(timer);
      return;
    }
    element.textContent = text.slice(0, ++shown);
    if (shown >= text.length) {
      clearInterval(timer);
      element.classList.remove('typing');
    }
  }, speed);
}
