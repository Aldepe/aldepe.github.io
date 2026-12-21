// Routes live after the # so they work on GitHub Pages: /#/repos
export function currentRoute() {
  return location.hash.replace(/^#\/?/, '');
}

export function onRouteChange(callback) {
  window.addEventListener('hashchange', () => callback(currentRoute()));
  callback(currentRoute());
}

export function goTo(route) {
  location.hash = '#/' + route;
}
