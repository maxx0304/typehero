/* 圖片導覽看過沒、禮物領了沒（存在 nw.intro）。 */

/** @param {string} id @returns {string} */
export const tourKey = id => 'tour_' + id;
/** 補發另外記一格：舊版網頁不認得新的數字，改原本那格會讓人重領 @param {string} id @returns {string} */
export const topUpKey = id => tourKey(id) + '_up';
/**
 * @param {any} nw
 * @param {string} id  這一輪導覽的 TOUR.id
 * @returns {0|1|2}  0 沒看過、1 看過還沒領禮物、2 領過了
 */
export function tourState(nw, id) {
  const v = nw && nw.intro && nw.intro[tourKey(id)];
  return v === 2 ? 2 : v ? 1 : 0;
}
/** 領過舊禮物、還沒補發 @param {any} nw @param {string} id @returns {boolean} */
export const topUpDue = (nw, id) => tourState(nw, id) === 2 && !nw.intro[topUpKey(id)];
