/* 「已修好」通知（派工單 2026-12-31 程式 B）：已確認／重複的回報，老師看過預覽、按下才寄一封給本人。沒有獎勵、沒有批次自動寄。
   固定編號 bugfix_<回報id>：寄過就不重寄。flag 的 fixedAt 只是讓卡片知道要畫「已寄」（信箱清單只讀最近 300 封，不能靠它）。 */
import { fb, db } from './fb.js';
import * as P from '../svc/paths.js';
import { MAIL_BUG_TITLE } from './migrate.js';
import { $, esc, log, modal, previewMail, toast } from './util.js';

export const FIXED_TEXT = '謝謝你回報！你說的問題修好了，重新整理遊戲看看。';
const clipS = (s, n) => [...String(s || '')].slice(0, n).join('');

export const fixedButton = f => (f.status === 'approved' || f.status === 'dup') && f.docId
  ? (f.fixedAt ? `<button class="px-btn sm" data-fixed="${esc(f.id)}" disabled>✓ 已寄「修好了」</button>` : `<button class="px-btn sm gold" data-fixed="${esc(f.id)}">通知已修好</button>`) : '';

/* 確認／標重複時的「不另外寄」：老師想把好幾件事併成一封「通知已修好」時用。預設不勾（照舊寄）；有獎勵的信不能省，省掉獎勵就沒發 */
export const noMailBox = locked => `<label class="chk" style="display:block;margin-top:8px"><input type="checkbox" data-nomail ${locked ? 'disabled' : ''}> 不另外寄感謝信（之後按「通知已修好」寄一封就好；回覆他在「我的回報」看得到）</label>`;
export const noMailOf = box => !!$('[data-nomail]:checked', box);

/** @returns {Promise<boolean>} 畫面要不要重讀 */
export async function sendFixed(f, quote, who) {
  const id = 'bugfix_' + f.id, path = P.mail(id), room = 200 - [...quote].length;
  const sent = async () => (await fb.get(db, path)).exists();
  const mark = async (b, t) => { b.set(P.nwFlag(f.id), { fixedAt: t }, { merge: true }); };
  if (await sent()) { const b = fb.batch(db); await mark(b, Date.now()); await b.commit(); toast('這則已經寄過了'); return true; }
  let text = FIXED_TEXT;
  for (;;) {
    let box;
    const r = await modal({ title: `通知已修好（${who}）`, sticky: true, buttons: [{ id: 'no', label: '取消' }, { id: 'ok', label: '看預覽', cls: 'gold' }], onOpen: b => { box = b; },
      html: `<div class="note">信的開頭會引用他寫的：${esc(quote)}</div><textarea class="inp" data-fixtext rows="4" maxlength="${room}" style="width:100%">${esc(text)}</textarea><div class="dim">沒有附獎勵。</div>` });
    if (r !== 'ok') return false;
    text = $('[data-fixtext]', box).value.trim();
    if (!text) { toast('內容不能空白', true); continue; }
    const now = Date.now(), m = { aud: ['id:' + f.docId], title: MAIL_BUG_TITLE, body: quote + clipS(text, room), items: [], from: '老師', sendAt: now, expireAt: 0, t: now, src: 'bug' };
    if (!await previewMail(m, `寄給 ${who}，只寄這一封，寄出不能收回。`)) continue;
    if (await sent()) { toast('這則已經寄過了'); return true; }   // 預覽開著的時候別的分頁寄掉了
    const b = fb.batch(db);
    b.set(path, m); await mark(b, now);
    await log('通知已修好', f.id, `${who}：${text}`, b);
    await b.commit();
    toast('寄出了'); return true;
  }
}
