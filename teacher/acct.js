// 教師頁的學生密碼（docs/SPEC-ACCOUNT.md §8）：學生分頁的「密碼」欄與「重設密碼」。
// 為什麼獨立一檔：旗標關著時學生分頁要跟原本一模一樣，判斷收在這裡；老師看不到任何人的密碼與答案。
import { db } from './fb.js';
import * as P from '../svc/paths.js';
import * as FLAGS from '../config/flags.js';
import * as A from '../svc/account.js';
import { clsShort } from './nw.js';
import { esc, fmtT, log, ask, modal, toast, errText } from './util.js';

/* 舊快取的 svc/paths.js 沒有帳號的集合名（快取規則 R6）：當成沒開，不要讓分頁壞在呼叫不存在的函式 */
export const acctOn = () => typeof P.accountsCol === 'function' && FLAGS.flag('__NW_ACCOUNT__', !!FLAGS.ACCOUNT_ON);
const stateText = a => (!a ? '未設' : a.rt ? `重設過（${fmtT(typeof a.rt.toMillis === 'function' ? a.rt.toMillis() : 0)}）` : '已設');

async function reset(id, label) {
  const pw = A.defaultForId(id);
  if (!await ask('重設密碼？', `<p><b>${esc(label)}</b></p><p>他的密碼會變回 <b>${esc(pw)}</b>，遊戲進度不會不見。</p>`, '重設')) return '';
  await A.resetAccount(db, id, b => log('重設密碼', id, label, b));
  await modal({ title: '已經重設', html: `<p>${esc(label)}</p><p class="dim">念給他聽：</p><p style="font-size:24px;font-weight:900;line-height:1.6">「你的密碼變回 <span style="white-space:nowrap" data-newpw>${esc(pw)}</span> 了。現在用它登入，再換一個新的。」</p>` });
  return pw;
}

/** 學生分頁用。旗標關著回 null。 */
export async function acctStudents() {
  if (!acctOn()) return null;
  let data = { accounts: {} };
  const load = async () => { try { data = await A.listAccounts(db); } catch (e) { toast('讀不到密碼資料：' + errText(e), true); } };
  await load();
  const of = s => data.accounts[s.id];
  return {
    col: ['pw', '密碼'], quick: ['nopw', '還沒設密碼'],
    has: s => !!of(s),
    sortVal: s => (of(s) ? 1 : 0),
    cell: s => `<td data-pw>${esc(stateText(of(s)))}</td>`,
    kv: s => `<b>密碼</b><span data-pwstate>${esc(stateText(of(s)))}</span>`,
    btn: s => (of(s) ? '<button class="px-btn" data-act="pwreset">🔑 重設密碼</button>' : ''),
    async reset(s) { if (await reset(s.id, `${clsShort(s.className)}・${s.seat}號${s.name ? ' ' + s.name : ''}`)) await load(); }
  };
}
