/* 獵人村主畫面：頂部資訊列（hud.js）與任務條（quest-panel.js）、進建築、等級不夠的提示、解鎖慶祝、施工中提示、進村後依序跳出的視窗（hubStart）。 */
import { chibiOf } from '../art/card.js'; import { hold } from '../svc/hold.js';
import { doorTile, buildingLocked, buildingOpen, lvBuildings } from '../core/progress/unlocks.js';
import { boardRotOn, lvGateOn } from '../core/util/flags.js';
import { checkWords } from '../core/progress/words.js';
import { openFrame } from './frame.js'; import { hrNeed, expTotal } from '../core/progress/hr.js';
import { hudHtml } from './hud.js';
import { goalOf } from '../core/progress/quests.js';
import { questStripHtml } from './quest-panel.js';
import { PX } from '../art/px.js';
import { mountVillage } from './village.js';
import { VILLAGE } from '../data/village.js';
import { craftList } from '../core/gear/forge.js';
import { LS } from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installHub(X) {
  const { toast, escHtml, ME } = X;
  let guideNew = null;

  const FAST = location.hostname === 'localhost' && (() => { try { return localStorage.getItem(LS.nwFast) === '1'; } catch (e) { return false; } })();
  /* 村莊地圖版本：2＝32×22 的新地圖。存檔裡 posV 不是 2 的舊座標（舊 22×15 地圖）一律回出生點 */
  const POS_V = 2;
  const myChibi = () => chibiOf(X.nw);

  function enterBuilding(b) {
    if (b.id === 'gate') { X.leave(); return; }
    if (b.id === 'mail') {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      /* 領完信會重畫村莊（更新字元數），先記下站的位置，才不會被送回出生點 */
      if (X.village && X.village.pos) { X.nw.pos = X.village.pos(); X.nw.posV = POS_V; }
      X.openMail(); return;
    }
    /* 點過的按鈕會一直拿著焦點，之後在建築裡按 Enter 會被瀏覽器當成又點了一次 */
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const d = doorTile(b);
    X.nw.pos = [d[0], d[1] + 1]; X.nw.posV = POS_V;
    if (buildingLocked(X.nw, b)) { openLocked(b); return; }
    if (buildingOpen(X.nw, b)) { const go = { map: X.viewBoard, rank: X.openRank, academy: X.openAcademyUI, notice: () => X.openNotice(false), forge: X.openForgeUI, storage: X.openStorageUI, shop: X.openShopUI, rooms: X.openRooms, star: X.openStarUI }[b.act] || (() => {}); X.introOnce(b.id === 'board' ? 'board' : b.id).then(() => (b.id === 'board' && boardRotOn() ? X.introOnce('board2') : null)).then(() => go()); return; }
    openWip(b);
  }

  function viewHub() {
    X.stopAnims();
    /* 任務改版前就上完教學課的人、或在別台電腦補到進度的人：存檔裡有進度，但任務沒人替他算，會一直卡在「到教學大樓」。進村時補算一次 */
    const caught = X.checkQuests();
    /* 補發的任務（例如 1-3 → 見習）要連稱號詞條一起給，不然要等下一次狩獵才拿到 */
    if (caught.length && checkWords(X.nw).length) X.saveNw();
    X.sideEv('');   // 收集、探索、經濟這類「看存檔就知道」的支線，進村時補算一次
    X.setView('hub', `${hudHtml(X)}${questStripHtml(X)}<div class="nwh-stage"><div id="vmap"></div><div class="nwh-legend px-text">WASD／方向鍵 走路・Enter 進門・B 背包・J 任務・右下角小地圖點房子就傳送</div></div>`, el => {
      el.querySelector('[data-hero]').replaceChildren(PX.chibi(myChibi(), 'down', 0, 2));
      X.village = mountVillage(el.querySelector('#vmap'), {
        PX, look: myChibi(), open: VILLAGE.buildings.filter(b => buildingOpen(X.nw, b)).map(b => b.id),
        locked: VILLAGE.buildings.filter(b => buildingLocked(X.nw, b)).map(b => ({ id: b.id, lv: b.lv })),
        fresh: VILLAGE.buildings.filter(b => X.nw.unl && X.nw.unl[b.id] && !X.nw.intro[b.id] && buildingOpen(X.nw, b)).map(b => b.id),
        start: X.nw.posV === POS_V && X.nw.pos ? X.nw.pos : VILLAGE.start, scroller: X.root, fast: FAST, onEnter: enterBuilding, onTp: () => X.sideEv('tp'), guide: guideBuilding(), mailN: () => X.mailCount, noticeBang: () => X.nflags.any, forgeFx: () => craftList(X.nw).some(x => x.can)
      });
      if (location.hostname === 'localhost') window.__NWV = X.village;   // 瀏覽器測試用（讀位置、傳送、走路）
      X.mountRecruit(el);   // 世界頻道徵召條（screens/recruit.js），離開村莊它自己取消監聽
      caught.forEach((q, i) => setTimeout(() => toast(`任務完成：${q.t}　獎勵：${q.rewardText}`, 3600), 600 + i * 3800));
      setTimeout(X.flushPending, 500);
      hubStart();
    });
  }

  /* 🔒 等級不夠：門口的提示。跟「施工中」（段沒開）不一樣，這個是自己努力就打得開的 */
  const BLD_ICON = { forge: '⚒', shop: '🛒', storage: '📦', rank: '🏆', rooms: '🍻', armor: '🛡', star: '⭐' };
  function openLocked(b) {
    if (document.getElementById('nw-locked')) return;
    const need = Math.max(0, expTotal(b.lv) - expTotal(X.nw.hr, X.nw.hrExp)), lvNeed = hrNeed(b.lv - 1);
    const pct = Math.max(0, Math.min(100, (expTotal(X.nw.hr, X.nw.hrExp) - expTotal(b.lv - 1)) / lvNeed * 100));
    const have = Math.max(0, Math.min(lvNeed, expTotal(X.nw.hr, X.nw.hrExp) - expTotal(b.lv - 1)));
    const win = openFrame({
      id: 'nw-locked', size: 'S', icon: BLD_ICON[b.id] || '🔒', title: b.name, focus: 'main',
      body: () => `<div class="nwf-side"><div class="nwf-art" data-bld></div><div><div class="nwf-sub">🔒 Lv ${b.lv} 才開張</div>
        <p data-lockmsg>${b.name}要獵人等級 ${b.lv} 才開張。你現在 Lv ${X.nw.hr}，再拿 <b style="color:#ffd98a">${need}</b> 點經驗就好！</p>
        <div class="px-bar xp"><i data-lockbar style="width:${pct}%"></i></div><div class="nwf-note">經驗 ${have}／${lvNeed}</div></div></div>`,
      onDraw: el => el.querySelector('[data-bld]').replaceChildren(PX.building(b.kind, 2)),
      main: () => ({ text: '去委託板', hook: 'tobd', do: () => { win.close(); X.viewBoard(); } })
    });
  }

  /* 解鎖慶祝（SPEC-UNLOCK-ROUTE D）：回到村莊時跳一次，看完把 unl 記成 2。不跟教學、領信、導覽同時出現 */
  const UNL_LINE = { forge: '用打到的材料強化裝備，穿上就更強！', storage: '你打到的材料都放在這裡。', shop: '用字元買材料。一天能買的數量有限喔。' };
  const UNL_FIRST = ['forge', 'shop', 'storage'];
  const pendingUnl = () => lvBuildings().filter(b => X.nw.unl && X.nw.unl[b.id] === 1 && buildingOpen(X.nw, b)).sort((a, b) => a.lv - b.lv);
  const overlayUp = () => !!document.querySelector('#nw-intro, #nw-gift, #nw-tour, #nw-unlock, #nw-locked, #nw-mail, #nw-bag, #nw-acad, #nw-fb, #nw-title, .nw-sheet');
  async function unlockCelebrate() {
    if (!lvGateOn() || !pendingUnl().length) return;
    for (let i = 0; i < 100 && overlayUp(); i++) await new Promise(r => setTimeout(r, 300));
    const list = pendingUnl();
    if (!list.length || X.view !== 'hub' || overlayUp()) return;
    const one = list.length === 1 ? list[0] : null;
    const target = (UNL_FIRST.map(id => list.find(b => b.id === id)).find(Boolean) || list[0]).id;
    let go = false;
    const finish = () => {
      list.forEach(b => { X.nw.unl[b.id] = 2; });
      if (go) guideNew = target;
      X.saveNw();
      if (X.view === 'hub') viewHub();
    };
    /* 「等一下」＝關閉（Esc 同）。finish 只放 onClose，怎麼關都只跑一次 */
    const win = openFrame({
      id: 'nw-unlock', size: 'S', icon: '🎉', title: one ? `${one.name}開張了！` : '新的地方開張了！', outside: false, focus: 'main',
      body: () => `<div class="nwf-side"><div class="nwf-art" data-arts></div><div>${list.map(b => `<p>${one ? '' : `<b style="color:#ffd98a">🔓 ${b.name}</b>：`}${escHtml(UNL_LINE[b.id] || b.text)}</p>`).join('')}</div></div>`,
      onDraw: el => el.querySelector('[data-arts]').replaceChildren(...list.map(b => PX.building(b.kind, list.length > 1 ? 1 : 2))),
      main: () => ({ text: '現在就去', hook: 'go', do: () => { go = true; win.close(); } }),
      onClose: finish
    });
  }

  function openWip(b) {
    const matN = Object.values(X.nw.mats).reduce((a, c) => a + c, 0);
    const extra = (b.id === 'forge' || b.id === 'storage')
      ? `<p class="nwf-sub">你已經存了 ${matN} 個材料，開張那天就能用！</p>` : '';
    const win = openFrame({
      id: 'nw-wip', size: 'S', icon: '🔗', title: b.name,
      body: () => `<div class="nwf-side"><div class="nwf-art" data-bld></div><div><div class="nwf-sub">🔗 施工中</div><p>${b.text}</p>${extra}</div></div>`,
      onDraw: el => el.querySelector('[data-bld]').replaceChildren(PX.building(b.kind, 2, true)),
      main: () => ({ text: '知道了', hook: 'ok', do: () => win.close() })
    });
  }

  const guideBuilding = () => (guideNew && !X.nw.intro[guideNew] ? guideNew : (goalOf(X.nw) ? goalOf(X.nw).building : null));
  async function hubStart() { const fresh = !X.nw.intro.hub, still = hold(X); X.refreshMail(); for (const step of [() => X.introOnce('hub'), () => X.nameFirst(), () => X.starterPack(), () => X.noticeOnce(fresh), () => X.earlyGift(), unlockCelebrate]) { await step(); if (!still()) return; } X.refreshBoard(); }

  Object.assign(X, { FAST, myChibi, viewHub, pendingUnl });
}
