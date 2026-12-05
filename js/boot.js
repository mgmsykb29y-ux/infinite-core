/* いちばん先に読む：遊ぶ保存枠（本編／デバッグ用）を決め、起きたエラーを控えておく */
(function () {
const MODEKEY = 'mukyu-core-mode', ERRKEY = 'mukyu-core-errors';
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
if (/[?&]debug\b/.test(location.search)) { set(MODEKEY, 'debug'); try { history.replaceState(null, '', location.pathname); } catch (e) {} }
let debug = get(MODEKEY) === 'debug' || /[?&]debug\b/.test(location.search);
let list = []; try { list = JSON.parse(get(ERRKEY)) || []; } catch (e) {}
if (!Array.isArray(list)) list = [];
function note(text) {
  text = String(text).slice(0, 600); const last = list[list.length - 1];
  if (last && last.text === text) last.n++; else list.push({ at: new Date().toISOString(), v: (window.DATA && window.DATA.VERSION) || '?', mode: debug ? 'debug' : '本編', text, n: 1 });
  list = list.slice(-15); set(ERRKEY, JSON.stringify(list));
}
window.addEventListener('error', (e) => note(`${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}${e.error && e.error.stack ? '\n' + e.error.stack.split('\n').slice(0, 4).join('\n') : ''}`));
window.addEventListener('unhandledrejection', (e) => note('promise: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
window.MODE = {
  debug, errors: () => list.slice(), note, clearErrors() { list = []; set(ERRKEY, '[]'); },
  switchTo(d) { set(MODEKEY, d ? 'debug' : ''); },
};
})();
