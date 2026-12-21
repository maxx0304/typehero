/* 裝備卡的詞條列（旗標開）：四階名稱（階越高越亮）＋白話說明＋數值（同階色）。畫面只管怎麼畫；要寫什麼在 core/gear/affix-view.js。
   戰鬥效果還沒接線的詞條（on＝false）加一句「戰鬥效果之後開放」，不騙學生它現在有用。 */
import { gearIcon } from '../art/gear-icons.js';
/** @param {any} a affixView() 的結果 @param {(s: string) => string} esc */
export const affixRowHtml = (a, esc) => `<div class="gc-ln" data-gc-aff="${esc(a.k)}" data-gc-tier="${a.tier}">${gearIcon('combo', 2)}<div class="t"><span class="gc-an" style="color:${a.color}">${esc(a.name)}</span><span class="gc-tb" style="color:${a.color}">T${a.tier}</span><small>${esc(a.pre)}<b style="color:${a.color}">${esc(a.val)}</b>${esc(a.post)}${a.on ? '' : '<i>（戰鬥效果之後開放）</i>'}</small></div></div>`;
export const GC_AFFIX_CSS = `
.gc-an{font-weight:900;font-size:15px;text-shadow:1px 1px 0 #000}
.gc-tb{font-size:11px;font-weight:900;border:2px solid currentColor;padding:0 4px;margin-left:6px;background:#0a0714}
.gc-ln .t small{font-size:12.5px;color:#c4c0e4;line-height:1.5}.gc-ln .t small b{font-size:14px}.gc-ln .t small i{color:#8a86b0;font-style:normal;font-size:11px}
.gc-ln.em small{font-size:12px}`;
