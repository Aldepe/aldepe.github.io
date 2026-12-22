// Routes live after the # so they work on GitHub Pages: /#/projects
export function currentRoute() {
  return location.hash.replace(/^#\/?/, '');
}

export function onRouteChange(callback) {
  window.addEventListener('hashchange', () => callback(currentRoute()));
  callback(currentRoute());
}
