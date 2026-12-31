/* 任務面板的內容：清單上的任務卡，以及「選到這一張，帶我去要去哪裡」。
   完成判斷與獎勵在 core/progress/quests.js（主線）、core/progress/side.js（支線、每週）；這裡只畫畫面。 */
import { MAIN_QUESTS, currentQuest, qText } from '../core/progress/quests.js';
import { sideRoll, weeklyList, weeklyRewardText, sideVisible, sideProg, sideNeedsZone } from '../core/progress/side.js';
import { SIDE_QUESTS } from '../core/progress/side-data.js';
import { hardLeft, loopTask } from '../core/progress/hard-loop.js';
import { boardRegions } from '../core/board/regions.js';
import { twDay } from '../core/util/time.js';
import { CHAPTERS } from '../data/quests.js';
import { SIDE_KINDS } from '../data/side.js';
import { REGIONS } from '../data/regions.js';
import { VILLAGE } from '../data/village.js';
import { panelExtra, doneExtra, goBoard } from './hard-loop-ui.js';

const bName = id => (VILLAGE.buildings.find(b => b.id === id) || { name: '' }).name;
/* 這個主線要去哪：有指定建築就那棟；要打魔物就委託板；其他（閃避次數、穿裝備）沒有固定地點 */
export const placeOf = q => q.building || (q.target || q.targetOf ? 'board' : '');
/* 現在可以做的主線：目前那個＋後面不擋路的（soft／early）。規則跟舊的背包任務頁「也可以先做」一樣 */
export function nowMain(nw) {
  const q = currentQuest(nw); if (!q) return [];
  const out = [q];
  for (const x of MAIN_QUESTS.slice(MAIN_QUESTS.indexOf(q) + 1)) {
    if (x.side4 || nw.quest.done.includes(x.id) || (x.hold && x.hold(nw))) continue;
    if (!q.soft && !x.soft && !x.early) break;
    out.push(x); if (!x.soft) break;
  }
  return out;
}
export const sideTodo = nw => SIDE_QUESTS.filter(q => sideVisible(q) && !nw.side.done[q.id]);
/* 週一換週（core/util/time.js 的 twWeek：twDay+3 整除 7 的那天） */
export const daysText = now => { const n = 7 - ((twDay(now) + 3) % 7); return n <= 1 ? '明天換新' : `還有 ${n} 天換新`; };

/* 主線分頁可以選的每一張（順序＝畫面順序） */
function mainItems(nw) {
  const k = loopTask(nw);
  return [...nowMain(nw).map(q => ({ id: q.id, q })), ...hardLeft(nw).map(q => ({ id: q.id, q, hard: true })), ...(k ? [{ id: 'loop', k }] : [])];
}
/** 選到的那張；原本那張做完或不見了就回到第一張（現在的任務） */
export function pickOf(nw, pick) {
  const l = mainItems(nw);
  return l.find(x => x.id === pick) || l[0] || null;
}
/** 這張按「帶我去」會怎樣：go＋say（說明欄先寫給學生看），去不了就只有 why */
export function destOf(X, it, goTo) {
  if (it.k) return { say: it.k.hard ? '會打開困難的委託板' : '會打開委託板', go: () => goBoard(X, it.k) };
  if (it.hard) {
    const rk = it.q.hardT ? it.q.hardT.rk : 'grass', r = REGIONS[rk];
    /* 委託板遇到還沒開的區域會默默換一區，學生會以為按錯，所以先擋下來講原因 */
    if (!boardRegions(X.nw).includes(rk)) return { why: `${r.name}還沒開：先打倒${REGIONS[r.needs].name} ★5。` };
    return { say: '會打開困難的委託板', go: () => goBoard(X, { rk, hard: true }) };
  }
  const b = placeOf(it.q);
  if (!b) return { why: it.q.hint };
  return { say: b === 'board' ? '會打開委託板' : `會站到${bName(b)}門口`, go: () => goTo(b) };
}

/* core 交出來的進度是全形「0／3」，畫面一律半形；只轉夾在數字中間的 */
export const half = s => String(s).replace(/(\d)／(?=\+?\d)/g, '$1/');
const pct = (n, need) => Math.max(0, Math.min(100, need ? n / need * 100 : 0));
const bar = (n, need) => (need > 1 ? `<span class="px-bar ok nwq-bar"><i style="width:${pct(n, need)}%"></i></span><span class="nwq-n">${n}/${need}</span>` : '');
const doneRow = (esc, t, reward) => `<div class="nwq-drow"><span>✅ ${esc(t)}</span><small>${esc(reward)}</small></div>`;
const doneGroup = (title, rows) => (rows.length ? `<div class="nwq-h3">${title}</div><div class="nwq-done">${rows.join('')}</div>` : '');

/* 一張任務卡。pick 有給＝可以選（整張是按鈕）；title／hint／reward 是純文字，chip／right 是做好的 HTML */
const cardOf = (esc, sel) => c => {
  const tag = c.pick ? 'button' : 'div';
  return `<${tag} class="nwq-card${c.cls || ''}" ${c.pick ? `type="button" data-qpick="${c.pick}" aria-pressed="${c.pick === sel}"` : ''} ${c.attr || ''}>
    <span class="nwq-tx">${c.chip || ''}<b class="nwq-ct">${esc(c.title)}</b>${c.hint ? `<span class="nwq-ch">${esc(c.hint)}</span>` : ''}${c.reward ? `<span class="nwq-cr">🎁 ${esc(c.reward)}</span>` : ''}</span>${c.right ? `<span class="nwq-r">${half(c.right)}</span>` : ''}</${tag}>`;
};
const list = cards => `<div class="nwq-grid">${cards.join('')}</div>`;

export function mainHtml(X, sel) {
  const nw = X.nw, esc = s => X.escHtml(s), card = cardOf(esc, sel), done = nw.quest.done, now = nowMain(nw), q = now[0], ch = q ? q.ch : 3;
  const inCh = MAIN_QUESTS.filter(x => x.ch === ch && (done.includes(x.id) || !(x.hold && x.hold(nw))));
  const dn = inCh.filter(x => done.includes(x.id)).length;
  const head = `<div class="nwq-chap">主線 第 ${ch} 章　${CHAPTERS[ch]}<div class="px-bar xp"><i style="width:${pct(dn, inCh.length)}%"></i></div><span>${dn}/${inCh.length}</span></div>`;
  const extra = panelExtra(nw, X.now(), card);
  if (!q) return extra || `${head}<div class="nwq-grid">${card({ title: '🎉 第 3 章完成了！新的地方開放時，會有新的任務。' })}</div>`;
  const first = card({ pick: q.id, cls: ' nwq-now', attr: `data-qnow="${q.id}"`, chip: '<span class="px-chip nwq-chip">📌 現在的任務</span>', title: qText(nw, q), hint: q.hint, reward: '獎勵：' + q.rewardText, right: q.prog ? q.prog(nw) : '' });
  const also = now.length > 1 ? `<div class="nwq-h3">也可以先做</div>${list(now.slice(1).map(x => card({ pick: x.id, attr: `data-qid="${x.id}"`, title: qText(nw, x), hint: x.hint, reward: x.rewardText, right: x.prog ? x.prog(nw) : '' })))}` : '';
  return head + list([first]) + also + extra;
}

export function weeklyHtml(X) {
  if (sideRoll(X.nw, X.now())) X.saveNw();
  const esc = s => X.escHtml(s), card = cardOf(esc, ''), wl = weeklyList(X.nw), dn = wl.filter(w => w.done).length;
  const cards = wl.length ? list(wl.map(w => card({ attr: `data-wk="${w.id}"`, title: w.t, reward: w.done ? '' : weeklyRewardText(X.nw), hint: w.done ? '已經拿到獎勵了' : '', right: w.done ? '✅' : bar(w.n, w.need) + (w.need === 1 ? `<span class="nwq-n">${w.n}/1</span>` : '') }))) : '<div class="px-text">這週還沒有任務。</div>';
  return `<p class="px-text">每週一換新的 3 張，沒做完下週就換，不用天天來。<b style="color:#ffd98a">${daysText(X.now())}。</b></p>
    <div data-weekly>${cards}</div>
    <div class="px-panel in nwq-bonus"><span style="font-size:28px">🎁</span><div><b style="color:#ffd98a">3 張都做完：再送 1 個綠色材料（自己選）</b><div class="nwq-n">${X.nw.side.wb ? '已經拿到了' : `現在 ${dn}/3`}</div></div></div>`;
}

/** 支線的種類切換：[鍵, 名字, 幾條]，第一個是全部 */
export function sideKinds(nw) {
  const todo = sideTodo(nw), kinds = Object.keys(SIDE_KINDS).filter(k => todo.some(q => q.kind === k));
  return todo.length ? [['all', '全部', todo.length], ...kinds.map(k => [k, SIDE_KINDS[k], todo.filter(q => q.kind === k).length])] : [];
}

export function sideHtml(X, kind) {
  const nw = X.nw, esc = s => X.escHtml(s), card = cardOf(esc, ''), todo = sideTodo(nw);
  if (!todo.length) return '<p class="px-text">支線都做完了！到「完成了」看看你做過的。</p>';
  const item = q => {
    const far = sideNeedsZone(nw, q);
    return card({ attr: `data-side="${q.id}"`, cls: far ? ' far' : '', title: q.t, reward: q.rewardText, hint: far ? `去過${REGIONS[q.zone].name}才能做` : q.hint, right: far ? '' : bar(Math.min(q.need, +sideProg(nw, q) || 0), q.need) });
  };
  return sideKinds(nw).map(x => x[0]).filter(k => k !== 'all' && (kind === 'all' || k === kind)).map(k => {
    const l = todo.filter(q => q.kind === k);
    return `<div class="nwq-h3">${SIDE_KINDS[k]}</div>${list([...l.filter(q => !sideNeedsZone(nw, q)), ...l.filter(q => sideNeedsZone(nw, q))].map(item))}`;
  }).join('');
}

export function doneHtml(X) {
  const nw = X.nw, esc = s => X.escHtml(s), row = q => doneRow(esc, q.t, q.rewardText);
  const main = Object.keys(CHAPTERS).map(ch => doneGroup(`📌 主線 第 ${ch} 章　${CHAPTERS[ch]}`, MAIN_QUESTS.filter(q => q.ch === +ch && nw.quest.done.includes(q.id)).map(row))).join('');
  const side = doneGroup('🗂 支線', SIDE_QUESTS.filter(q => nw.side.done[q.id]).map(row));
  const week = doneGroup('📅 這週完成的每週任務', weeklyList(nw).filter(w => w.done).map(w => doneRow(esc, w.t, weeklyRewardText(nw))));
  return main + doneExtra(nw) + side + week || '<p class="px-text">還沒有完成的任務，先去做「主線」吧！</p>';
}
