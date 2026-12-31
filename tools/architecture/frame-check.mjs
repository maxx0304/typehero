#!/usr/bin/env node
/* 畫面的按鈕位置只能由介面範本外殼（screens/frame*.js）決定，不然改一個畫面就跑掉一個。
   這裡數每個畫面檔還有幾處自己排的東西，記在 frame-allow.json：只准變少。
   跑法：node tools/architecture/frame-check.mjs            多了就 exit 1
         node tools/architecture/frame-check.mjs --update   把清單收緊（有任何一項變多就整個不寫） */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), ALLOW = path.join(HERE, 'frame-allow.json');
const strip = s => s.replace(/\/\*[\s\S]*?\*\/|(?<![:'"\w/\\])\/\/.*$/gm, ' ');
const times = (s, re) => (s.match(re) || []).length;

/* 金色按鈕：從 px-btn 往兩邊找到這串 class 的引號為止；${…} 裡面的引號不算結束（px-btn ${x ? 'gold' : ''} 也要抓到） */
function goldButtons(s) {
  let n = 0;
  for (const m of s.matchAll(/px-btn/g)) {
    let i = m.index, depth = 0;
    for (; i < s.length; i++) {
      if (s[i] === '$' && s[i + 1] === '{') { depth++; i++; } else if (depth) { if (s[i] === '{') depth++; else if (s[i] === '}') depth--; } else if ('"\'`<>'.includes(s[i])) break;
    }
    const before = /[^"'`<>]*$/.exec(s.slice(Math.max(0, m.index - 80), m.index))[0];
    if (/(^|[^\w-])gold(?![\w-])/.test(before + s.slice(m.index, i))) n++;
  }
  return n;
}
const RULES = {
  'nw-big': s => times(s, /(?<![\w-])nw-big(?![\w-])/g),
  'nw-small': s => times(s, /(?<![\w-])nw-small(?![\w-])/g),
  'px-btn gold': goldButtons,
  'data-close': s => times(s, /(?<![\w-])data-close(?![\w-])/g),
  '自己寫的標題列': s => times(s, /(?<![\w-])px-title(?![\w-])/g),
  'confirm(': s => times(s, /\bconfirm\s*\(/g)
};

const now = {};
for (const f of fs.readdirSync(path.join(ROOT, 'screens')).filter(f => f.endsWith('.js') && !/^frame(-|\.)/.test(f)).sort()) {
  const s = strip(fs.readFileSync(path.join(ROOT, 'screens', f), 'utf8'));
  const row = Object.fromEntries(Object.entries(RULES).map(([k, count]) => [k, count(s)]).filter(([, n]) => n));
  if (Object.keys(row).length) now['screens/' + f] = row;
}

const allow = fs.existsSync(ALLOW) ? JSON.parse(fs.readFileSync(ALLOW, 'utf8')).files : null;
const more = [], less = [];
if (allow) for (const f of new Set([...Object.keys(now), ...Object.keys(allow)])) for (const k of Object.keys(RULES)) {
  const a = (allow[f] || {})[k] || 0, b = (now[f] || {})[k] || 0;
  if (b > a) more.push(`${f}「${k}」${a} → ${b}`); else if (b < a) less.push(`${f}「${k}」${a} → ${b}`);
}

if (more.length) {
  console.error('[frame-check] 畫面自己排版的地方變多了（改用 screens/frame.js 的 openFrame，見 docs/UI-ART-SPEC.md「介面範本」）：\n  ' + more.join('\n  '));
  process.exit(1);
}
if (process.argv.includes('--update')) {
  fs.writeFileSync(ALLOW, JSON.stringify({ note: '畫面自己排版的現況清單；只准變少。由 frame-check.mjs --update 產生。', files: now }, null, 2) + '\n');
  console.log('[frame-check] 清單已寫入');
} else if (!allow) { console.error('[frame-check] 沒有 frame-allow.json；先執行 --update'); process.exit(1); }
else console.log(`✓ frame-check：沒有新增${less.length ? `；有 ${less.length} 項變少了，請跑 --update 收緊` : ''}`);
