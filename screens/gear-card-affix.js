/* 裝備卡的詞條列（旗標開）：一條詞條只畫一行（名稱、階 T1～T4、數值摘要，階越高越亮）。白話說明、數值範圍、機率冷卻都在指到時才跳出（screens/affix-tip.js）。
   要寫什麼在 core/gear/affix-view.js。 */
import { gearIcon } from '../art/gear-icons.js';
/** @param {any} a affixView() 的結果 @param {(s: string) => string} esc */
export const affixRowHtml = (a, esc) => `<div class="gc-ln gc-af" tabindex="0" data-aff-tip data-tipk="${esc(a.k)}" data-tipv="${a.v}" data-tiplv="${a.lv}" data-gc-aff="${esc(a.k)}" data-gc-tier="${a.tier}">${gearIcon('combo', 2)}<span class="gc-an" style="color:${a.color}">${esc(a.name)}</span><span class="gc-tb" style="color:${a.color}">T${a.tier}</span><b class="gc-av" style="color:${a.color}">${esc(a.short)}</b></div>`;
/** 空槽（kind＝pre／suf）或還沒開放（closed）的虛線格。 @param {'pre'|'suf'|'closed'} kind @param {string} label */
export const emptyRowHtml = (kind, label) => `<div class="gc-ln em" tabindex="0" data-aff-tip data-tipe="${kind}">${label}</div>`;
export const GC_AFFIX_CSS = `
.gc-af{cursor:help}.gc-af:hover,.gc-af:focus-visible,.gc-ln.em:focus-visible{outline:2px solid var(--hi);outline-offset:1px;background:#0a0714}
.gc-an{font-weight:900;font-size:15px;text-shadow:1px 1px 0 #000}
.gc-tb{font-size:11px;font-weight:900;border:2px solid currentColor;padding:0 4px;background:#0a0714}
.gc-av{margin-left:auto;font-size:14px}
#nw-affix-tip{position:fixed;z-index:130;max-width:min(290px,calc(100vw - 16px));pointer-events:none;background:#14102a;color:#f0eee8;border:3px solid #0a0714;box-shadow:inset 0 0 0 2px #6a60c0,3px 3px 0 rgba(0,0,0,.55);padding:8px 10px;font-size:13px;line-height:1.5;text-align:left}
#nw-affix-tip[hidden]{display:none}
#nw-affix-tip .tt{font-weight:900;font-size:14px;text-shadow:1px 1px 0 #000}#nw-affix-tip .tt span{font-size:11px;border:2px solid currentColor;padding:0 4px;margin-left:6px}
#nw-affix-tip .ds{margin:3px 0}#nw-affix-tip .rg{color:#b8b4d8;font-size:12px}#nw-affix-tip .rg b{color:#fff}
#nw-affix-tip .ft{margin:3px 0 0;padding:0;list-style:none;font-size:12px;color:#c4c0e4}#nw-affix-tip .ft li:before{content:'・'}
#nw-affix-tip .pd{margin-top:3px;font-size:12px;color:#ffc46a;font-weight:700}`;
