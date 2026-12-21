const cache = new Map();

// Reads one of the exported files, like api/v1/resume.json. Each file is fetched once.
export function load(name) {
  if (!cache.has(name)) {
    const request = fetch(`api/v1/${name}.json`).then((response) => {
      if (!response.ok) {
        throw new Error(`${name}: ${response.status}`);
      }
      return response.json();
    });
    request.catch(() => cache.delete(name));
    cache.set(name, request);
  }
  return cache.get(name);
}
