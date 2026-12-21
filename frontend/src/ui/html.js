// Data goes into the page as HTML, so special characters must be escaped first.
export function escape(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function period({ start, end, current }) {
  return `${start} - ${current ? 'now' : end}`;
}

export function shortDate(isoDate) {
  return isoDate.slice(0, 10);
}
