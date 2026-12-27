// 學生密碼的純規則（docs/SPEC-ACCOUNT.md §6、§7）。為什麼獨立一檔：密碼檢查、答案正規化、復原密碼導出與倒數
// 都要能在 node 用固定輸入輸出鎖住；正規化版本 v:1 一旦上線就不能改，改了學生的三個答案就再也對不上。
export const QUESTIONS = Object.freeze([
  { id: 'a1', g: 'A', text: '你最喜歡的一本書是什麼？' },
  { id: 'a2', g: 'A', text: '自己想一個秘密暗號' },
  { id: 'a3', g: 'A', text: '你幫玩偶或遊戲角色取的名字' },
  { id: 'a4', g: 'A', text: '你最想去的一個地方是哪裡？' },
  { id: 'a5', g: 'A', text: '你最喜歡的一首歌是什麼？' },
  { id: 'b1', g: 'B', text: '你最喜歡的科目是什麼？' },
  { id: 'b2', g: 'B', text: '你最喜歡的食物是什麼？' },
  { id: 'b3', g: 'B', text: '你最喜歡的運動是什麼？' }
]);
export const EMAIL_DOMAIN = '@acct.invalid';   // 保留網域：沒有人收得到重設信，也猜不出是誰
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 去掉 0 O 1 I L，紙條抄得錯不了
export const CODE_LEN = 6;
const HANDLE_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const ITER = 100000;

/* 取餘數會讓前幾個字稍微常出現，所以超出整數倍的位元組丟掉重抽 */
function randomFrom(chars, n) {
  const max = 256 - (256 % chars.length), buf = new Uint8Array(n * 2);
  let out = '';
  while (out.length < n) {
    globalThis.crypto.getRandomValues(buf);
    for (const b of buf) { if (b < max && out.length < n) out += chars[b % chars.length]; }
  }
  return out;
}
export const newHandle = () => randomFrom(HANDLE_CHARS, 16);
export const newCode = () => randomFrom(CODE_CHARS, CODE_LEN);
export const normCode = s => String(s || '').normalize('NFKC').replace(/\s/g, '').toUpperCase();

/* 大寫鎖定、全形開著也要進得去 */
export const normPw = s => String(s || '').normalize('NFKC').toLowerCase();

const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/* 「五年級4班」＋5 號拼得出來的數字片段 */
function seatTokens(className, seat) {
  const m = /^\s*(.+?)年級\s*(.+?)班/.exec(String(className || ''));
  const num = x => CN[x] || parseInt(String(x), 10) || 0;
  const list = [m ? num(m[1]) : 0, m ? num(m[2]) : 0, parseInt(seat, 10) || 0].filter(Boolean);
  return [...new Set(list.flatMap(n => [String(n), String(n).padStart(2, '0')]))];
}
function madeOf(s, tokens) {
  const ok = [true];
  for (let i = 1; i <= s.length; i++) ok[i] = tokens.some(t => t.length <= i && ok[i - t.length] && s.slice(i - t.length, i) === t);
  return !!ok[s.length];
}
const isRun = s => [1, -1].some(d => [...s].every((c, i) => !i || c.charCodeAt(0) - s.charCodeAt(i - 1) === d));

/** 回傳給學生看的原因；'' ＝可以用。 */
export function checkPw(raw, className, seat) {
  const p = normPw(raw);
  if (!/^[a-z0-9]*$/.test(p)) return '密碼只能用英文和數字。';
  if (p.length < 6) return '密碼要 6 個以上的英文或數字。';
  if (p.length > 20) return '密碼最多 20 個字。';
  if (/^(.)\1*$/.test(p)) return '不可以全部是同一個字。';
  if (isRun(p)) return '不可以用 123456 這種連號。';
  if (/^\d+$/.test(p) && madeOf(p, seatTokens(className, seat))) return '不可以用班級和座號當密碼。';
  if (p === 'password') return '這個密碼太容易猜了，換一個。';
  return '';
}

/* v:1，之後不可改 */
export const normAnswer = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/臺/g, '台');

/** @param {{ id: string, a: string }[]} list 回傳給學生看的原因；'' ＝可以用 */
export function checkQa(list) {
  const qs = list.map(x => QUESTIONS.find(q => q.id === x.id));
  if (list.length !== 3 || qs.some(q => !q) || new Set(list.map(x => x.id)).size !== 3) return '請選 3 個不一樣的問題。';
  if (qs.filter(q => q.g === 'B').length > 1) return '「科目、食物、運動」這三題最多選 1 題。';
  const a = list.map(x => normAnswer(x.a));
  if (a.some(x => [...x].length < 2)) return '每個答案至少要 2 個字。';
  if (new Set(a).size !== 3) return '三個答案不可以一樣。';
  return '';
}
export const sortQa = list => [...list].sort((x, y) => (x.id < y.id ? -1 : 1));

/** 復原帳號的密碼：三個答案照題號排序後導出。分隔字元是控制字元，正規化後的答案裡不可能出現 */
export async function recoveryPassword(answers, salt) {
  const enc = new TextEncoder(), c = globalThis.crypto.subtle;
  const key = await c.importKey('raw', enc.encode(answers.map(normAnswer).join('\u0001')), 'PBKDF2', false, ['deriveBits']);
  const bits = await c.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: ITER }, key, 160);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* 連錯 3 次休息 60 秒，之後每再錯 3 次休息 5 分鐘（真正擋得住的是 Firebase 那邊的限流，這裡只是讓人慢下來） */
export const LOCK_FIRST = 60000, LOCK_NEXT = 300000;
export function afterFail(st, now) {
  const n = ((st && st.n) || 0) + 1;
  return { n, until: n % 3 === 0 ? now + (n === 3 ? LOCK_FIRST : LOCK_NEXT) : 0 };
}
export const lockLeft = (st, now) => Math.max(0, ((st && st.until) || 0) - now);
