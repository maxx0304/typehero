/* 圖片導覽接進新世界：進村自動跳一次、佈告欄可以再打開、最後的禮物每個帳號每一輪只送一次。
   紀錄放 nw.intro（本來就會存雲端）：'tour_<id>'＝1 看過、2 禮物領了。禮物和紀錄在同一次存檔寫進去，不會只成功一半。 */
import { TOUR } from '../data/tour.js'; import { RINGS } from '../data/tour-rings.js';
import { tourState, tourKey } from '../core/progress/tour.js';
import { tourAutoOn } from '../core/util/flags.js'; import { openTour } from './tour.js'; import { hold } from '../svc/hold.js';

/** @param {any} X */
export function installTour(X) {
  const mark = v => { X.nw.intro[tourKey(TOUR.id)] = v; };
  /** 打開導覽，關掉才 resolve */
  const showTour = () => new Promise(res => {
    const still = hold(X); if (!tourState(X.nw, TOUR.id)) { mark(1); X.saveNw(); }
    openTour({ tour: TOUR, rings: RINGS, img: id => `img/tour/${id}.webp?t=${TOUR.id}`, got: tourState(X.nw, TOUR.id) === 2, onClose: () => res(undefined),
      onGift: () => {
        if (!still() || tourState(X.nw, TOUR.id) === 2 || !TOUR.gift.every(X.itemKnown)) return false;
        TOUR.gift.forEach(X.applyReward); mark(2); X.saveNwNow();
        const c = document.querySelector('[data-hud-coin]'); if (c) c.textContent = `🪙 ${X.nw.coins}`;   // 只改數字：整個村莊重畫會再跑一次進村流程
        return true;   // 立刻寫雲端：關掉分頁、換電腦都不會再領到一次
      } });
  });
  const tourBtn = () => `<button class="px-btn gold mt-3" data-tour>✨ 看圖學新功能${tourState(X.nw, TOUR.id) === 2 ? '' : '（有禮物）'}</button>`;
  Object.assign(X, { showTour, tourBtn, tourNew: () => tourAutoOn() && !tourState(X.nw, TOUR.id), tourSkip: () => mark(1) });
}
