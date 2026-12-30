/* 裝備範本並排圖（給老師看，標編號）：NODE_PATH=$(npm root -g) node tools/art/gear/old48/board.mjs <輸出.png> */
import { createRequire } from 'node:module';
import { light } from '../../../../art/hd/core.js';
import { HG_SAMPLE } from '../../../../art/hd/gear-sample.js';
import * as vest from '../shore_c_vest.mjs';
const out = process.argv[2]; if (!out) { console.error('要給輸出檔名'); process.exit(1); }
const NAMES = { w_staff: '學徒木杖', wolf_staff: '餘燼法杖', frog_bow: '潮汐弓', coo_dagger: '咕咕羽刃', w_crossbow: '木弩', coo_hat: '咕咕帽', frog_g_hat: '泡泡帽', shroom_g_vest: '菇菇背心', cat_gloves: '影爪手套', frog_boots: '泡泡靴' };
const im = Object.entries(NAMES).map(([k, n]) => { const s = HG_SAMPLE[k](), i = s.data ? s : light(s); return { n, w: i.w, h: i.h, d: [...i.data] }; });
const rgb = Object.fromEntries(Object.entries(vest.pal).map(([k, c]) => [k, [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))]));
im.push({ n: '沙灘殼甲（已選定）', pick: 1, w: vest.rows[0].length, h: vest.rows.length, d: vest.rows.flatMap(r => [...r].flatMap(c => rgb[c] ? [...rgb[c], 255] : [0, 0, 0, 0])) });
const html = `<meta charset=utf8><style>body{margin:0;padding:20px;width:1240px;background:#2a3240;color:#fff;font:bold 20px sans-serif}
.g{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.c{background:#5a687c;padding:10px;text-align:center}.p{outline:4px solid #ffd257}
.b{height:250px;display:flex;align-items:center;justify-content:center;gap:10px}canvas{image-rendering:pixelated}</style><div class=g id=g></div><script>
${JSON.stringify(im)}.forEach((i,n)=>{const e=document.createElement('div');e.className='c'+(i.pick?' p':'');e.innerHTML='<div>'+(n+1)+'　'+i.n+'</div><div class=b></div>';
for(const k of [4.5,1]){const c=document.createElement('canvas');c.width=i.w;c.height=i.h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(i.d),i.w,i.h),0,0);c.style.width=i.w*k+'px';e.lastChild.append(c)}g.append(e)})</script>`;
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 600 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.screenshot({ path: out, fullPage: true }); await b.close();
