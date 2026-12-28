/* 商店買得到的稱號詞條（docs/SPEC-SHOP-V2.md §2）。詞與價格還沒定案，所以只放在這一張表，改這裡就好。
   wip '3t'＝新版商店的開放階段：沒開時拿不到、百科與稱號選單也看不到。詞條列永遠不刪（學生買了就一直要查得到）。 */
export const WORD_ROWS_SHOP = [
  ['shop_calm', '悠閒', 150],
  ['shop_vigor', '元氣', 150],
  ['shop_cat', '貓派', 300],
  ['shop_dog', '狗派', 300],
  ['shop_star', '星空', 600],
  ['shop_rainbow', '彩虹', 1000]
].map(([id, w, price]) => ({ id: String(id), w: String(w), g: '成就', price: Number(price), wip: '3t', how: `在商店用 ${price} 字元買` }));
