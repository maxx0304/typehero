/* 組隊等待室的難度：房主可以改，隊員只能看。全隊照房主的打，不改隊員自己委託板上的選擇。
   為什麼獨立一檔：party.js 有行數上限，只留掛鉤。 */
import { difficultyOn } from '../core/util/flags.js';
import { roomDiff, diffBlocked } from '../core/board/room-diff.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { diffUnlocked } from './guild-diff.js';
import * as P from '../svc/paths.js';

export const LOCKED_MSG = '這間是困難房間，要先打倒草原 ★5 的魔物才能加入。';
const label = id => (id === 'hard' ? '🔥 困難' : DIFFICULTIES.normal.name);

/** 加入前：自己能不能進這間（依房間文件） */
export const roomTooHard = (nw, d) => diffBlocked(roomDiff(d.diff), difficultyOn(), diffUnlocked(nw));

/** 畫在等待室的 [data-room-diff]；舊房間（q.diff 空）什麼都不畫，免得標了跟實際打的不一樣 */
export function paintRoomDiff(X, el, q, host) {
  const box = el.querySelector('[data-room-diff]');
  if (!box) return;
  if (!difficultyOn() || !q.diff) { box.innerHTML = ''; return; }
  const unlocked = diffUnlocked(X.nw);
  const pick = d => `<button class="px-btn${q.diff === d ? ' gold' : ''}" data-rdiff="${d}"${d === 'hard' && !unlocked ? ' disabled title="打倒草原 ★5 的魔物後解鎖"' : ''}>${label(d)}</button>`;
  box.innerHTML = `<div class="flex gap-2 flex-wrap items-center mb-2"><span class="px-text">難度：</span>${host ? pick('normal') + pick('hard') : `<span class="px-chip" data-rdiff-show style="color:#ffd98a;font-size:1.1em">${label(q.diff)}</span><span class="px-text" style="font-size:.85em">（房主決定）</span>`}</div>`;
}

/** 房主按難度鈕。寫失敗不用還原：房主的心跳和「開始討伐」都會帶著 diff 再寫一次 */
export function bindRoomDiff(X, el, q, id) {
  const box = el.querySelector('[data-room-diff]');
  if (!box) return;
  box.onclick = e => {
    const b = e.target.closest('[data-rdiff]'), start = el.querySelector('[data-pstart]');
    if (!b || b.disabled || (start && start.disabled) || q.diff === b.dataset.rdiff) return;   // 已經按出發就定案了
    q.diff = b.dataset.rdiff; X.setDiff(q.diff); paintRoomDiff(X, el, q, true);
    X.C.withTimeout(X.C.fb.set(X.C.db, P.roomDoc(id), { diff: q.diff, t: Date.now() }, { merge: true }), 4000, 'nw-room-diff').catch(err => console.warn('房間難度寫入失敗', err));
  };
}

/** 隊員收到房間更新。回傳 false＝房主改成困難、自己還不能打，呼叫端要讓他離開 */
export function syncRoomDiff(X, el, q, d) {
  if (roomTooHard(X.nw, d)) { X.toast('房主改成困難了。要先打倒草原 ★5 的魔物才能打困難，先回委託板。', 3600); return false; }
  if (q.diff !== roomDiff(d.diff)) { q.diff = roomDiff(d.diff); paintRoomDiff(X, el, q, false); }
  return true;
}
