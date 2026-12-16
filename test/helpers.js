// Loads www scripts into a sandbox with a stubbed DOM so pure logic can be tested in Node.
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
function sandbox(files = ['core.js', 'reminders.js', 'icons.js', 'daycard.js', 'money.js', 'timer.js'], seed = {}) {
  const el = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : el), set: () => true, apply: () => el });
  const store = { ...seed }, toasts = [];
  const ctx = vm.createContext({
    console, Date, Math, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    document: { querySelector: () => el, querySelectorAll: () => [], addEventListener() {}, body: el, documentElement: el },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v) } },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    alert: m => toasts.push(m), confirm: () => true, toast: m => toasts.push(m), render() {}, MutationObserver: class { observe() {} }, Event: class {},
  });
  ctx.globalThis = ctx; ctx.window = ctx; ctx.__store = store; ctx.__toasts = toasts;
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'www', f), 'utf8'), ctx, { filename: f });
  return { run: code => vm.runInContext(code, ctx), ctx, store, toasts };
}
module.exports = { sandbox };
