// Small things the visitor chose, like the language. Some browsers block the storage:
// then nothing is remembered, but the site still works.
export function readSaved(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not remembered this time.
  }
}
