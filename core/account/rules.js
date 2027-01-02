// 學生密碼的純規則（docs/SPEC-ACCOUNT.md §6、§7）。為什麼獨立一檔：密碼檢查、答案正規化、復原密碼導出與倒數
// 都要能在 node 用固定輸入輸出鎖住；正規化版本 v:1 一旦上線就不能改，改了學生的答案就再也對不上。
import { W, QUESTIONS } from './words.js';
export { QUESTIONS };
export const EMAIL_DOMAIN = '@acct.invalid';   // 保留網域：沒有人收得到重設信，也猜不出是誰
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

/* 大寫鎖定、全形開著也要進得去 */
export const normPw = s => String(s || '').normalize('NFKC').toLowerCase();

const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/* 阿拉伯數字或中文 1～99；讀不出回 0 */
function num(x) {
  if (/^\d+$/.test(x)) return +x;
  const m = /^([一二三四五六七八九])?十([一二三四五六七八九])?$/.exec(x);
  return m ? (CN[m[1]] || 1) * 10 + (CN[m[2]] || 0) : CN[x] || 0;
}
/**
 * 「五年級4班」→ { g: 5, c: 4 }。讀不出的部分是 0：班名沒有數字（甲班、忠班、資源班）→ c＝0。
 * @param {string} className
 */
export function classParts(className) {
  const s = String(className || '').normalize('NFKC'), N = '([0-9一二三四五六七八九十]+)';
  const g = new RegExp(N + '\\s*年').exec(s), c = new RegExp('年(?:級)?\\s*' + N + '\\s*班').exec(s);
  const gn = g ? num(g[1]) : 0, cn = c ? num(c[1]) : 0;
  return { g: gn <= 9 ? gn : 0, c: cn <= 99 ? cn : 0 };
}
/** 還沒設過密碼的座號用的預設密碼：年級 1 碼＋班級 2 碼＋座號 2 碼（五年級4班5號 → 50405） */
export function defaultPw(className, seat) {
  const { g, c } = classParts(className), two = n => String(n).padStart(2, '0');
  return String(g) + two(c) + two(parseInt(seat, 10) || 0);
}
export const isDefaultPw = (raw, className, seat) => normPw(raw).replace(/\s/g, '') === defaultPw(className, seat);
/* 年級班級座號拼得出來的數字片段 */
function seatTokens(className, seat) {
  const { g, c } = classParts(className);
  const list = [g, c, parseInt(seat, 10) || 0];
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
  if (!/^[a-z0-9]*$/.test(p)) return W.pwChars;
  if (p.length < 6) return W.pwShort;
  if (p.length > 20) return W.pwLong;
  if (/^(.)\1*$/.test(p)) return W.pwSame;
  if (isRun(p)) return W.pwRun;
  if (/^\d+$/.test(p) && madeOf(p, seatTokens(className, seat))) return W.pwSeat;
  if (p === 'password') return W.pwCommon;
  return '';
}

/* v:1，之後不可改 */
export const normAnswer = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/臺/g, '台');

/**
 * @param {{ id: string, a: string }[]} list 一題
 * @param {string} [name] 登入時填的名字（也就是暱稱）
 * @returns 給學生看的原因；'' ＝可以用
 */
export function checkQa(list, className, seat, name) {
  if (list.length !== 1 || !QUESTIONS.some(q => q.id === list[0].id)) return W.qMissing;
  const a = normAnswer(list[0].a);
  if ([...a].length < 2) return W.aShort;
  /* 同學一猜就中的：自己的班級座號、名字 */
  const own = [name, className, `${seat}號`, `${className}${seat}號`].map(normAnswer).filter(Boolean);
  if (own.includes(a) || (/^\d+$/.test(a) && madeOf(a, seatTokens(className, seat)))) return W.aGuess;
  return '';
}
export const sortQa = list => [...list].sort((x, y) => (x.id < y.id ? -1 : 1));

/** 復原帳號的密碼：答案照題號排序後導出。分隔字元是控制字元，正規化後的答案裡不可能出現 */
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

/* 已經登入過的帳號不一定是老師（記住的登入可能是別人的）。讀 mg_admins/{自己} 分三種：被規則擋＝不是老師；其他讀取失敗多半是斷線，不能當成不是老師。
 * @param {() => Promise<{ exists: () => boolean }>} read  @returns {Promise<'ok'|'no'|'unknown'>} */
export async function teacherState(read) {
  try { return (await read()).exists() ? 'ok' : 'no'; } catch (e) { return e && /** @type {any} */ (e).code === 'permission-denied' ? 'no' : 'unknown'; }
}
