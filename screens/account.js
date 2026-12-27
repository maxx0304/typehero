// 密碼相關的畫面（docs/SPEC-ACCOUNT.md §13）：一張疊在最上層的像素卡片，內容由 app/account.js 決定。
// 為什麼獨立一檔：設定、登入、忘記、登出是同一種「幾個欄位＋幾顆按鈕」的卡片，寫在 login.js 會讓它長出四套表單。
// 故意不用 <form>：共用電腦上不要讓瀏覽器跳「要儲存密碼嗎」。
import { injectUi } from '../art/ui.js';

const CSS = `
.ac-wrap{position:fixed;inset:0;z-index:125;display:flex;overflow-y:auto;padding:16px;box-sizing:border-box;background:rgba(11,8,24,.82)}
.ac-card{margin:auto;width:min(440px,100%);box-sizing:border-box;padding:16px 18px;text-align:left}
.ac-card h3{margin:0 0 8px;font-size:22px;color:#ffd98a}
.ac-card p{margin:0 0 8px;font-size:15px;line-height:1.55;color:#d9ccff}
.ac-card label{display:block;margin:8px 0 3px;font-size:14px;font-weight:900;color:#d9ccff}
.ac-in{display:block;width:100%;box-sizing:border-box;height:42px;padding:0 10px;font-family:inherit;font-size:18px;font-weight:800;color:#fff;background:#0e0a1e;border:3px solid #0a0714;border-radius:0;box-shadow:inset 0 0 0 2px #3a3070}
select.ac-in{font-size:15px}
.ac-in:focus-visible,.ac-card .px-btn:focus-visible{outline:3px solid #ffd98a;outline-offset:2px}
.ac-in:disabled{opacity:.55}
.ac-err{margin:10px 0 0;padding:6px 10px;font-size:15px;font-weight:800;color:#ffd0c8;background:#3a1218;border:2px solid #d83a3a}
.ac-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.ac-btns .gold{flex:1 0 100%;font-size:20px;padding:10px}
.ac-btns .px-btn:not(.gold){flex:1;font-size:15px}
.ac-out{position:fixed;left:10px;bottom:42px;z-index:61;font-size:14px;padding:4px 14px 6px}
body:has(#nwb-in) .ac-out,body:has(#screen-game:not(.hidden)) .ac-out{display:none}
@media (max-width:819px){.ac-out{bottom:78px}}
`;
let styled = false;
function style() {
  if (styled) return; styled = true;
  injectUi();
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/**
 * @param {{ title: string, lines?: string[],
 *   fields?: { id: string, label: string, type?: 'password'|'text'|'select', options?: [string, string][], value?: string, disabled?: boolean, max?: number }[],
 *   buttons: { id: string, label: string, gold?: boolean, hidden?: boolean }[] }} spec
 * @returns {{ next: () => Promise<{ id: string, values: Record<string, string> }>, error: (t: string) => void,
 *   busy: (on: boolean) => void, countdown: (until: number, text: (s: number) => string, lockIds: string[]) => void,
 *   unhide: (id: string) => void, close: () => void }}
 */
export function accountCard(spec) {
  style();
  const wrap = el('div', 'ac-wrap'), card = el('div', 'px-panel ac-card');
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', spec.title);
  card.append(el('h3', 'px-title', spec.title));
  (spec.lines || []).forEach(t => card.append(el('p', '', t)));
  const inputs = {};
  (spec.fields || []).forEach(f => {
    const lab = el('label', '', f.label), id = 'ac-' + f.id;
    lab.htmlFor = id;
    const inp = document.createElement(f.type === 'select' ? 'select' : 'input');
    inp.id = id; inp.className = 'ac-in'; inp.disabled = !!f.disabled;
    if (f.type === 'select') (f.options || []).forEach(([v, t]) => { const o = el('option', '', t); o.value = v; inp.append(o); });
    else { inp.type = f.type || 'text'; inp.autocomplete = f.type === 'password' ? 'new-password' : 'off'; inp.maxLength = f.max || 30; }
    if (f.value != null) inp.value = f.value;
    inputs[f.id] = inp; card.append(lab, inp);
  });
  const err = el('div', 'ac-err'); err.setAttribute('role', 'alert'); err.hidden = true;
  const row = el('div', 'ac-btns'), btns = {};
  card.append(err, row);
  let pending = null, timer = 0, locked = [], isBusy = false;
  const values = () => Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value]));
  const paint = () => Object.entries(btns).forEach(([k, b]) => { b.disabled = isBusy || locked.includes(k); });
  const press = id => { if (!pending || isBusy || locked.includes(id)) return; const r = pending; pending = null; err.hidden = true; r({ id, values: values() }); };
  spec.buttons.forEach(b => {
    const x = el('button', 'px-btn' + (b.gold ? ' gold' : ''), b.label);
    x.type = 'button'; x.dataset.ac = b.id; x.hidden = !!b.hidden;
    x.addEventListener('click', () => press(b.id));
    btns[b.id] = x; row.append(x);
  });
  const main = spec.buttons.find(b => b.gold);
  card.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.tagName !== 'BUTTON' && main) { e.preventDefault(); press(main.id); } });
  wrap.append(card); document.body.append(wrap);
  const first = Object.values(inputs).find(i => !i.disabled) || (main && btns[main.id]);
  if (first) first.focus();
  return {
    next: () => new Promise(res => { pending = res; }),
    error(t) { err.textContent = t; err.hidden = !t; },
    busy(on) { isBusy = on; paint(); },
    countdown(until, text, lockIds) {
      clearInterval(timer);
      const tick = () => {
        const s = Math.ceil((until - Date.now()) / 1000);
        if (s > 0) { locked = lockIds; this.error(text(s)); } else { locked = []; clearInterval(timer); this.error(''); }
        paint();
      };
      timer = setInterval(tick, 500); tick();
    },
    unhide(id) { if (btns[id]) btns[id].hidden = false; },
    close() { clearInterval(timer); wrap.remove(); }
  };
}

/** 畫面角落的「登出」：舊世界、新世界、登入頁都看得到 */
export function logoutButton(onClick) {
  style();
  let b = document.getElementById('ac-logout');
  if (b) return b;
  b = el('button', 'px-btn ac-out', '登出'); b.id = 'ac-logout'; b.type = 'button';
  b.addEventListener('click', onClick);
  document.body.append(b);
  return b;
}
