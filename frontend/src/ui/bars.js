// A bar made of small blocks that light up one after another.
export function segmentBar(filled, total, delay = 0) {
  const blocks = Array.from({ length: total }, (_, i) => {
    const on = i < filled ? ' on' : '';
    return `<span class="block${on}" style="animation-delay:${(delay + i * 0.04).toFixed(2)}s"></span>`;
  });
  return `<span class="bar" aria-hidden="true">${blocks.join('')}</span>`;
}
