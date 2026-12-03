var NOW = new Date('2026-12-03T12:00:00');
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var TOKEN = 'Kx7Qm2Vb9TzR4nLpW8sYc3HdJf6GaE1uNoXk5ZiBq0t';
var APP = 'https://skills.infinum.com';
var PEOPLE = {
  'Ana Kovač': 'ana.kovac', 'Marko Horvat': 'marko.horvat', 'Ivana Babić': 'ivana.babic', 'Luka Novak': 'luka.novak',
  'Petra Jurić': 'petra.juric', 'Maja Radić': 'maja.radic', 'Tomislav Perić': 'tomislav.peric', 'Sara Marić': 'sara.maric',
  'Filip Knežević': 'filip.knezevic', 'Lea Pavić': 'lea.pavic', 'Dario Vuković': 'dario.vukovic', 'Nina Grgić': 'nina.grgic',
  'Hrvoje Šimić': 'hrvoje.simic', 'Josip Matić': 'josip.matic'
};
function email(name) { return PEOPLE[name] + '@infinum.com'; }
function initials(name) { return name.split(' ').map(function (p) { return p[0]; }).join(''); }
function absDate(iso, withTime) {
  var d = new Date(iso);
  var s = d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  if (withTime) s += ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  return s;
}
function relDate(iso) {
  var mins = Math.round((NOW - new Date(iso)) / 60000);
  if (mins < 60) return mins + ' minutes ago';
  var h = Math.round(mins / 60);
  if (h < 24) return h === 1 ? '1 hour ago' : h + ' hours ago';
  var d = Math.round(h / 24);
  if (d === 1) return 'yesterday';
  if (d < 7) return d + ' days ago';
  var w = Math.round(d / 7);
  if (d < 30) return w === 1 ? 'last week' : w + ' weeks ago';
  var m = Math.round(d / 30);
  return m === 1 ? 'last month' : m + ' months ago';
}
function num(n) { return n.toLocaleString('en-US'); }
function topbar(self, isAdmin) {
  var c = self.state.themeChoice || 'system';
  function pick(v) { return function () { self.setState({ themeChoice: v }); }; }
  return {
    menuOpen: !!self.state.menu,
    menuExpanded: self.state.menu ? 'true' : 'false',
    toggleMenu: function () { self.setState({ menu: !self.state.menu }); },
    isAdmin: !!isAdmin,
    isSystem: c === 'system' ? 'true' : 'false',
    isLight: c === 'light' ? 'true' : 'false',
    isDark: c === 'dark' ? 'true' : 'false',
    pickSystem: pick('system'), pickLight: pick('light'), pickDark: pick('dark')
  };
}
function themeOf(self) {
  var c = self.state.themeChoice || 'system';
  if (c === 'system') return self.props.theme === 'dark' ? 'dark' : 'light';
  return c;
}
