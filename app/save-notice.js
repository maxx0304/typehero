/* 存檔狀況要讓學生看得到（畫面部分；規則在 svc/save.js）：進度還沒讀到、還沒存到雲端、另一個分頁接手了。
   為什麼獨立一檔：store.js 只管接線；這裡的東西沒有一樣是平常玩得到的畫面。 */

/**
 * 存檔層的時間與提示。時間用校正過的：各台電腦時鐘不一樣，存檔的時間章要能互相比。
 * @param {any} X @param {() => number} skew 伺服器時間減本機時間
 */
export const saveHooks = (X, skew) => ({
  /* C.online() 只在開頁時決定，玩到一半斷網不會變；不加 navigator.onLine 的話，寫入會排進 SDK 佇列、連回來直接蓋掉雲端 */
  online: () => X.C.online() && navigator.onLine !== false,
  now: () => Date.now() + skew(), skew,
  onState: ok => X.toast(ok ? '進度存好了！' : '進度還沒存到雲端，連上網路後會自動再存。', 3600),
  onStale: () => { X.nw = X.save.nw(); X.toast('別台電腦有比較新的進度，已經換成那一份。', 4200); if (X.view === 'hub') X.viewHub(); }
});

/* 沒讀到雲端就不進村：用空白或舊進度玩下去，打到的東西也存不了。離線「練習」本來就不存，照舊進得去。
   重試間隔越拉越長（全班一起卡住時不要一直打雲端）；時差拿到一次就不再重算，沒拿到才重試 */
export async function loadVerified(X, save, syncClock) {
  /* 反方向的快取混搭（新 store.js 配舊 save.js）：分不出讀到沒，讀失敗會拿空白進度蓋掉雲端，所以乾脆不進村 */
  if (!save.verified) { cover('請重新整理網頁', '遊戲剛更新過，重新整理以後才能進村。進度不會不見。', '重新整理'); throw new Error('舊版存檔層'); }
  let clock = syncClock();
  X.nw = await save.load(clock);
  for (let n = 0; !save.verified() && !(X.C.acct && X.C.acct.practicing && X.C.acct.practicing()); n++) {
    if (save.owns && !save.owns()) { showTaken(); throw new Error('另一個分頁接手了'); }
    if (!await waitRetry(!X.C.online(), Math.min(60000, 4000 * 2 ** n) * (0.75 + Math.random() / 2))) throw new Error('進度還沒讀到，學生先回營地');
    if (await clock !== true) clock = syncClock();
    X.nw = await save.load(clock, true);
  }
}

/** 傳送門畫面上說明「還沒讀到」，等一下再試。學生按「先回營地」回 false。 */
function waitRetry(offline, ms) {
  const host = document.getElementById('nw-loading');
  const step = host && host.querySelector('.nwl-step');
  /* 開頁時就連不上的話，這一頁不會自己恢復（oldworld/boot.js 登入失敗就停了），要重新整理 */
  if (offline) addEventListener('online', () => location.reload(), { once: true });
  if (step) step.textContent = offline ? '現在連不上網路。網路好了，請重新整理網頁。' : '進度還沒讀到，正在再試一次…（讀到才能進村，進度不會不見）';
  let btn = host && host.querySelector('[data-nw-giveup]');
  if (host && !btn) { btn = document.createElement('button'); btn.className = 'px-btn'; btn.dataset.nwGiveup = ''; btn.textContent = '先回營地'; host.appendChild(btn); }
  return new Promise(res => {
    const t = setTimeout(() => res(true), ms);
    if (btn) btn.onclick = () => { clearTimeout(t); res(false); };
  });
}

/* 另一個分頁接手：整頁蓋住。重新整理再進村＝重新讀一次最新進度，不拿這頁記憶體裡的舊資料繼續寫 */
const showTaken = () => cover('你在另一個分頁打開了遊戲', '為了不讓進度互相蓋掉，這個分頁先停止存檔。', '在這個分頁接著玩');
/* 整頁蓋住，只給「重新整理」一條路 */
function cover(title, text, go) {
  if (document.getElementById('nw-taken')) return;
  const el = document.createElement('div');
  el.id = 'nw-taken'; el.className = 'px-bg'; el.setAttribute('role', 'alertdialog');
  el.style.cssText = 'position:fixed;inset:0;z-index:130;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;text-align:center';
  el.innerHTML = `<p class="px-title" style="font-size:22px">${title}</p><p>${text}</p><button class="px-btn gold">${go}</button>`;
  el.querySelector('button').onclick = () => location.reload();
  document.body.appendChild(el);
}

/**
 * @param {any} save svc/save.js 的存檔層
 * @param {() => boolean} active 這一頁目前的學生進過村了沒
 * @returns {(() => void)|undefined} 進村完成時再查一次（讀檔那幾秒收到的通知那時還沒進村，會被略過）
 */
export function watchSave(save, active) {
  if (!save.flush) return;   // 瀏覽器還留著舊版 svc/save.js：照舊版走（快取規則 R6）
  const flush = () => { if (active()) save.flush(); };
  addEventListener('storage', e => { if (active() && e.key === save.tabKey() && !save.owns()) showTaken(); });
  addEventListener('online', flush);
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  return () => { if (active() && !save.owns()) showTaken(); };
}
