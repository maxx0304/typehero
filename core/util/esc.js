/* 為什麼有這個檔：跳脫函式散在很多檔、換掉的符號不一樣；別人打的字要放進 innerHTML 時用這一份（屬性值裡也能用）。
   轉字串失敗回空字串：雲端文件可以是任何型別，一筆壞資料不能讓整個列表畫不出來。 */
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/**
 * @param {any} v
 * @returns {string}
 */
export function esc(v) {
  let s;
  try { s = String(v ?? ''); } catch (e) { return ''; }
  return s.replace(/[&<>"']/g, c => /** @type {any} */ (MAP)[c]);
}
