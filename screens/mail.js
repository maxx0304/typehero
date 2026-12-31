/* 信箱：讀 mg_mail、領取（含多分頁防重領）、信箱視窗、背包與村莊的小紅點。 */
import { boxIconHtml } from './box-icon.js'; import { GEAR_MAX } from '../data/gear.js'; import { hold } from '../svc/hold.js';
import { checkWords } from '../core/progress/words.js';
import * as P from '../svc/paths.js'; import { MANUAL_MAIL_ID } from '../data/gear-manual.js'; import { lootOn } from '../core/gear/formula.js'; import './gear-manual.js'; import { stashCard, takeStash } from './mail-stash.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installMail(X) {
  const { C, toast, escHtml, ME } = X;
  let mailBusy = false;

  /* ── 信箱（SPEC §3）：老師寄的信放 mg_mail，學生只讀；已領紀錄在自己存檔的 NW.mail ── */
  const MAIL_KEEP_MS = 30 * 24 * 3600 * 1000;
  const toMs = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : (v.seconds ? v.seconds * 1000 : 0);
  const mailItems = m => Array.isArray(m.items) ? m.items : [];   const mailBlock = () => !C.online() ? 'offline' : '';
  /* 已領超過 30 天的收起來；沒領的不管多久都留著（過期由 expireAt 決定） */
  const mailVisible = () => X.mailList.filter(m => !X.nw.mail[m.id] || X.now() - toMs(X.nw.mail[m.id]) <= MAIL_KEEP_MS)
    .sort((a, b) => (X.nw.mail[a.id] ? 1 : 0) - (X.nw.mail[b.id] ? 1 : 0) || (b.t || b._sendAt) - (a.t || a._sendAt));
  const countUnread = () => mailVisible().filter(m => !X.nw.mail[m.id]).length + (waiting().length ? 1 : 0), waiting = () => (X.nw && X.nw.stash) || [];   // 背包滿了收著的裝備算一封

  function paintMailBadge() {
    document.querySelectorAll('[data-bagdot]').forEach(el => { el.style.display = X.mailCount > 0 ? 'block' : 'none'; });
  }
  /* 查詢只用 array-contains-any 一個條件（全部／我的班／我），時間在這裡用「伺服器時間」過濾，不用建索引 */
  async function fetchMail(force) {
    if (mailBlock()) { X.mailList = []; X.mailCount = countUnread(); paintMailBadge(); return mailBlock(); }
    X.mailCount = countUnread(); paintMailBadge(); if (!force && X.mailAt && Date.now() - X.mailAt < 60000) return '';
    const who = ME.docId; let snap;
    try {
      snap = await C.withTimeout(C.fb.list(C.db, P.mailCol(), C.fb.where('aud', 'array-contains-any', ['all', 'cls:' + ME.className, 'id:' + ME.docId])), 6000, 'nw-mail');
    } catch (e) { console.warn('讀信箱失敗', e); return 'fail'; }
    if (who !== ME.docId) return ''; const t = X.now(), list = [];   // 讀的時候換人了：信不能記到下一位名下
    snap.forEach(d => {
      const m = d.data() || {}, sendAt = toMs(m.sendAt), exp = toMs(m.expireAt);
      if (sendAt > t || (exp && exp <= t)) return;
      list.push(Object.assign({}, m, { id: d.id, _sendAt: sendAt }));
    });
    X.mailList = list; X.mailAt = Date.now(); X.mailCount = countUnread(); paintMailBadge();
    return '';
  }
  const refreshMail = force => fetchMail(force).catch(() => {});

  const itemLabel = it => { const d = X.rewardOf(it); return !it ? '' : d ? d.label(it) : '❓ 新東西'; };

  async function claimMail(ids) {
    if (mailBusy) return;
    mailBusy = true;
    try {
      /* 另一個分頁可能已經領過：先讀雲端存檔，把它的已領紀錄併進來 */
      const still = hold(X); try {
        const cn = await X.save.readCloud(5000, 'nw-mail-read');
        const cm = cn && cn.mail;
        if (cm && typeof cm === 'object' && !Array.isArray(cm)) for (const k in cm) if (!X.nw.mail[k]) X.nw.mail[k] = cm[k];
      } catch (e) { if (still()) toast('現在連不上網路，等一下再來領', 3000); return; } if (!still()) return;
      const gifts = []; let did = 0, unknown = 0, full = 0;
      X.stateGifted = false;
      for (const id of ids) {
        const m = X.mailList.find(x => x.id === id);
        if (!m || X.nw.mail[id]) continue;
        const items = mailItems(m);
        if (!items.every(X.itemKnown)) { unknown++; continue; }
        if (X.nw.gear.length + items.filter(x => x.type === 'gear' || x.type === 'gearbox').length > GEAR_MAX) { full++; continue; }
        items.forEach(it => { const g = X.applyReward(it); if (g) gifts.push(g); });
        if (!items.length) gifts.push({ icon: '✉', title: m.title || '一封信', note: m.body || '' });
        X.nw.mail[id] = X.now(); did++;
      }
      /* 補發的獵人等級、區域、圖鑑、教學課會讓任務往前：先算任務（任務完成可能解鎖詞條），再算詞條 */
      const qs = X.stateGifted ? X.checkQuests() : [];
      const ws = checkWords(X.nw);
      qs.forEach(q => gifts.push({ icon: '📌', title: `任務完成：${q.t}`, note: `獎勵：${q.rewardText}。` }));
      if (ws.length) gifts.push({ icon: '🏅', title: '新的稱號詞條', note: ws.join('、') + '。到背包點名字下面的稱號，自己拚拚看。' });
      if (did) await X.saveNwNow();
      X.mailCount = countUnread(); paintMailBadge();
      paintMail();
      for (const g of gifts) if (still()) await X.showGift(g); if (!still()) return;
      if (X.stateGifted) { X.stateGifted = false; await X.awardMissions(); }
      if (unknown) toast('有信裡的東西這個版本還不認得，請按 F5 重新整理再來領', 4200);
      if (full) toast(`裝備滿了（最多 ${GEAR_MAX} 件），這封信先留著，之後開放「分解」整理好再來領`, 4200);
      if (did && X.view === 'hub') X.viewHub();
    } finally { mailBusy = false; }
  }

  function paintMail() {
    const sheet = document.getElementById('nw-mail'); if (!sheet) return;
    const box = sheet.querySelector('[data-mailbox]'), blk = mailBlock();
    const msg = t => { box.innerHTML = `<div class="px-panel in px-text text-center" data-msg style="padding:18px">${t}</div>`; sheet.querySelector('[data-all]').disabled = true; };
    if (blk === 'lock') { msg('名字跟上次不一樣，信箱先鎖起來了；請找老師。'); return; }
    if (blk === 'offline') { msg('現在連不上網路，信箱打不開。'); return; }
    const list = mailVisible(), un = list.filter(m => !X.nw.mail[m.id] && mailItems(m).every(X.itemKnown));
    const allBtn = sheet.querySelector('[data-all]'); const n = un.length + (waiting().length && X.nw.gear.length < GEAR_MAX ? 1 : 0); allBtn.disabled = !n; allBtn.textContent = n ? `全部領取（${n}）` : '全部領取';
    const held = stashCard(X); if (!list.length && !held) { box.innerHTML = '<div class="px-panel in px-text text-center" data-msg style="padding:18px">信箱是空的。老師寄信來，郵筒就會冒出 ✉。</div>'; return; }
    box.innerHTML = held + list.map(m => {
      const got = X.nw.mail[m.id], known = mailItems(m).every(X.itemKnown), items = mailItems(m);
      return `<div class="px-panel in" data-mail="${escHtml(m.id)}" style="padding:10px 12px;${got ? 'opacity:.7' : ''}">
        <div class="flex items-start gap-2"><span style="font-size:26px">${got ? '📭' : '✉'}</span>
          <div class="flex-1"><b class="px-text" style="color:#ffd98a;font-size:1.05em">${escHtml(m.title || '（沒有標題）')}</b>
            <div class="text-xs" style="color:#aab0d8">${escHtml(m.from || '老師')}${m._sendAt ? '・' + new Date(m._sendAt).toLocaleDateString('zh-TW') : ''}</div></div>
          ${got ? '<span class="px-chip" style="color:#8ec96b">✓ 已領</span>'
            : known ? `<button class="px-btn gold" data-claim="${escHtml(m.id)}">領取</button>` : '<span class="px-chip" style="color:#e5705f">還不能領</span>'}</div>
        ${m.body ? `<p class="px-text mt-1" style="font-size:.98em;line-height:1.6;white-space:pre-wrap">${escHtml(m.body)}</p>` : ''}
        ${items.length ? `<div class="flex gap-2 flex-wrap mt-1">${items.map(it => `<span class="px-chip">${it && it.type === 'gearbox' ? boxIconHtml(it.key, 32) + ' ' + escHtml(itemLabel(it)) : escHtml(itemLabel(it))}</span>`).join('')}</div>` : ''}
        ${m.id === MANUAL_MAIL_ID && lootOn() ? '<button class="px-btn gold mt-2" data-open-manual>📖 打開手冊</button>' : ''}${!known && !got ? '<p class="text-sm mt-1" style="color:#e5705f">這封信裡有這個版本還不認得的東西，請按 F5 重新整理再來領。</p>' : ''}</div>`;
    }).join('');
  }

  const claimStash = async () => { if (mailBusy || !waiting().length) return; mailBusy = true; try { if (await takeStash(X)) { X.mailCount = countUnread(); paintMailBadge(); paintMail(); } } finally { mailBusy = false; } };
  async function openMail() {
    await X.introOnce('mail');
    const old = document.getElementById('nw-mail'); if (old) old.remove();
    const sheet = document.createElement('div');
    sheet.id = 'nw-mail'; sheet.className = 'nw-sheet fixed inset-0 overflow-y-auto p-3'; sheet.style.zIndex = 92; sheet.style.background = 'rgba(9,8,18,.92)';
    sheet.innerHTML = `<div class="px-panel nw-big">
      <div class="flex items-center justify-between gap-2"><div class="px-title" style="font-size:1.5em">✉ 信箱</div>
        <div class="flex gap-2"><button class="px-btn gold" data-all disabled>全部領取</button><button class="px-btn" data-close>關閉</button></div></div>
      <div class="flex flex-col gap-2 mt-3" data-mailbox><div class="px-panel in px-text text-center" data-msg style="padding:18px">讀信中…</div></div>
      <p class="text-xs mt-3" style="color:#aab0d8">領過的信會留著可以再看，30 天後收起來。</p></div>`;
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('[data-close]')) { sheet.remove(); return; }
      const one = e.target.closest('[data-claim]');
      if (one) { claimMail([one.dataset.claim]); return; }
      if (e.target.closest('[data-stash]')) claimStash(); else if (e.target.closest('[data-all]')) claimMail(mailVisible().filter(m => !X.nw.mail[m.id]).map(m => m.id)).then(claimStash);
    });
    document.body.appendChild(sheet);
    if (mailBlock()) { paintMail(); return; }
    const r = await fetchMail(true);
    if (r === 'fail') { const b = sheet.querySelector('[data-mailbox]'); if (b) b.innerHTML = '<div class="px-panel in px-text text-center" data-msg style="padding:18px">信箱讀不到，等一下再試試看。</div>'; return; }
    paintMail();
  }

  Object.assign(X, { refreshMail, itemLabel, openMail });
}
