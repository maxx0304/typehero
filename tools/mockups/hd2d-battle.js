// HD-2D 戰鬥樣品的流程：版面直接用 screens 的骨架，資料全是假的，不連線、不讀寫存檔。
import { MOODS } from '../../art/hd/scene-mood.js';
import { useIcons } from './hd2d-battle-icons.js';
import { BATTLE_CSS, battleHtml } from '../../screens/battle-css.js';
import { createBattleUi } from '../../screens/battle-ui.js';
import { injectUi } from '../../art/ui.js';
import { loadArt, createStage, W, H, LANE_X, MON_Y, HERO_Y } from './hd2d-battle-art.js';

const Q = [['勇敢出發', 'ㄩㄥˇ ㄍㄢˇ ㄔㄨ ㄈㄚ'], ['天空很藍', 'ㄊㄧㄢ ㄎㄨㄥ ㄏㄣˇ ㄌㄢˊ'], ['森林裡面', 'ㄙㄣ ㄌㄧㄣˊ ㄌㄧˇ ㄇㄧㄢˋ'], ['海邊的風', 'ㄏㄞˇ ㄅㄧㄢ ˙ㄉㄜ ㄈㄥ'], ['認真打字', 'ㄖㄣˋ ㄓㄣ ㄉㄚˇ ㄗˋ'], ['朋友一起玩', 'ㄆㄥˊ ㄧㄡˇ ㄧˋ ㄑㄧˇ ㄨㄢˊ']];
const NAMES = { coo: '咕咕鳥', frog: '泡泡蛙', shroom: '跳跳菇', wolf: '炎牙狼', cat: '影爪貓', qilin: '森光麒麟', crab: '機械蟹', octo: '海盜章魚', lava: '熔岩龜', crane: '雪羽鶴', dragon: '天空龍', ink: '墨鱗龍' };
const HOME = { grass: 'wolf', forest: 'shroom', coast: 'crab', volcano: 'lava', snow: 'crane', sky: 'dragon', abyss: 'ink' };
const MOVE = { slam: '重壓', single: '飛撲', pair: '左右夾擊' };
const WEAPON = { staff: '法杖', bow: '弓', dagger: '雙刀' };

const params = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)');
const now = () => performance.now() / 1000;
injectUi();
const style = document.createElement('style'); style.textContent = BATTLE_CSS; document.head.prepend(style);
const root = document.createElement('div'); root.id = 'nwb-root'; root.innerHTML = battleHtml(); document.body.append(root);
const $q = id => root.querySelector('#' + id), inp = $q('nwb-in'), host = $q('nwb-q'), ov = $q('nwb-ov'), cv = $q('nwb-cv'), stageEl = $q('nwb-stage'), cvw = $q('nwb-cvw');
cv.width = W; cv.height = H;

const art = await loadArt(), stage = createStage(cv, art, { still: () => still.matches });
const S = {};
let again = 0;
const statusTimers = {};
function clearStatus(k) {
  for (const n of k ? [k] : ['bubble', 'spore', 'burn', 'ice']) {
    clearTimeout(statusTimers[n]);
    if (n === 'bubble') { $q('nwb-bub').style.display = 'none'; host.classList.remove('nwb2-nozy'); }
    if (n === 'spore') host.classList.remove('nwb2-spore');
  }
}
function reset() {
  clearTimeout(again); const T = now();
  Object.assign(S, { over: false, mon: { hp: 260, max: 260, angry: false }, me: { hp: 60, max: 60, down: false, downUntil: 0, downs: 0 }, st: { burn: 0, poison: [], ice: 0 }, T0: T, lastUi: 0, tired: false, combo: 0, qCount: 0, gauge: 0, sharp: 0, mag: 0,
    cast: null, nextCast: T + 6, castN: 0, status: {}, winAt: -9, downAt: -9, shieldUntil: 0, lane: 1, hx: LANE_X[1], fx: [], flash: [], hits: [], monAct: 'idle', actAt: T, atkAt: -9, hurtAt: -9, down: false });
  clearStatus(); for (const b of stageEl.querySelectorAll('.nwb2-banner,.nwb2-float')) b.remove(); inp.disabled = false; $q('nwb-mflag').textContent = ''; $q('nwb-cast').style.display = 'none'; nextQuestion();
}

/* ── 題目與判定 ── */
let units = [], composing = false, committed = '';
function nextQuestion() {
  const [text, zy] = Q[S.qCount++ % Q.length], z = zy.split(' ');
  units = [...text].map((c, i) => ({ c, z: z[i] }));
  host.style.fontSize = '1.9em';
  host.replaceChildren(...units.map(u => {
    let body = u.z, tone = '', soft = '';
    if (body.startsWith('˙')) { soft = '˙'; body = body.slice(1); }
    if (/[ˊˇˋ]$/.test(body)) { tone = body.slice(-1); body = body.slice(0, -1); }
    const el = document.createElement('span'); el.className = 'zy st-pending';
    el.innerHTML = `<span class="zy-han">${u.c}</span><span class="zy-bpmf"><span class="zy-syms">${soft ? `<span class="zy-light">${soft}</span>` : ''}${[...body].map(s => `<span>${s}</span>`).join('')}</span><span class="zy-tone">${tone}</span></span>`;
    return el;
  }));
  host.firstChild.classList.add('st-current');
  inp.value = committed = '';
}
function paint() {
  const typed = [...(composing ? committed : inp.value)];
  [...host.children].forEach((el, i) => { el.className = 'zy ' + (i < typed.length ? (typed[i] === units[i].c ? 'st-correct' : 'st-wrong') : 'st-pending') + (i === typed.length ? ' st-current' : ''); });
}

/* ── 回饋 ── */
function banner(text, color, small) {
  const b = document.createElement('div'); b.className = 'nwb2-banner'; b.textContent = text; b.style.color = color || '#fff';
  /* 掛在舞台上而不是畫布上：畫布上緣被裁掉，用它的百分比會跑到血條後面 */
  b.style.zIndex = 5; if (small) { b.style.fontSize = '1.3em'; b.style.top = '40%'; }
  stageEl.append(b); setTimeout(() => b.remove(), still.matches ? 1600 : 1100);
}
function float(text, x, y, color, big) {
  const f = document.createElement('div'); f.className = 'nwb2-float'; f.textContent = text;
  Object.assign(f.style, { left: (x + (cv.width - W) / 2) / cv.width * 100 + '%', top: (y + cv.height - H) / cv.height * 100 + '%', color, fontSize: big ? '1.9em' : '1.3em' });
  ov.append(f); setTimeout(() => f.remove(), 1000);
}
const feedback = (text, color) => { const e = $q('nwb-fb'); e.textContent = text; e.style.color = color; };
const act = (a, T) => { if (S.monAct === 'down') return; S.monAct = a; S.actAt = T; };

function attack(correct, perfect) {
  const T = now(), kind = { staff: 'bolt', bow: 'arrow', dagger: 'slash' }[S.weapon], fly = kind === 'slash' ? .08 : .3;
  S.atkAt = T;
  /* 等動作格走到出手那一格才放出去 */
  const t0 = T + stage.attackDelay(S.weapon);
  S.fx.push({ kind, weapon: S.weapon, lane: S.lane, t0, fly, land: true, big: perfect });
  S.hits.push({ at: t0 + fly, dmg: correct * (perfect ? 16 : 11) + Math.min(20, S.combo) });
}
function land(T) {
  while (S.hits.length && S.hits[0].at <= T) {
    const { dmg } = S.hits.shift(); if (S.mon.hp <= 0) continue;
    S.mon.hp = Math.max(0, S.mon.hp - dmg);
    float(String(dmg), 240, MON_Y - 70, '#ffd24a', true); act('hurt', T);
    if (!S.mon.angry && S.mon.hp > 0 && S.mon.hp <= S.mon.max * .35) { S.mon.angry = true; $q('nwb-mflag').innerHTML = '<span class="nwb2-chip" style="color:#ff8a6a">🔥 生氣了！</span>'; banner('吼！牠生氣了！', '#ff6a4a'); }
    if (S.mon.hp <= 0) { S.monAct = 'down'; S.actAt = T; S.winAt = T; S.over = true; S.cast = null; $q('nwb-cast').style.display = 'none'; inp.disabled = true; banner('🎉 討伐成功！', '#ffd24a'); again = setTimeout(reset, 4200); }
  }
}
function hurt(dmg, T) {
  if (S.me.down) return;
  S.me.hp = Math.max(0, S.me.hp - dmg); S.hurtAt = T; S.combo = 0; float('-' + dmg, S.hx, HERO_Y - 80, '#ff6a6a', true);
  if (S.me.hp <= 0) { S.downAt = T; S.me.down = S.down = true; S.me.downs = Math.min(3, S.me.downs + 1); S.me.downUntil = T + 5; S.cast = null; $q('nwb-cast').style.display = 'none'; inp.disabled = true; }
}
function submit() {
  if (S.over || S.me.down || !inp.value.trim()) return;
  const typed = [...inp.value.trim()], correct = units.filter((u, i) => typed[i] === u.c).length, perfect = correct === units.length && typed.length === units.length;
  if (!correct) { S.combo = 0; feedback('打錯太多字了，魔物反擊！慢慢打、打對最重要', '#ff9a80'); act('attack', now()); hurt(8, now()); }
  else { S.combo = perfect ? S.combo + 1 : 0; S.qCount % 3 === 0 && (S.gauge = 0); S.gauge = Math.min(100, S.gauge + 34); feedback(perfect ? '✨ 全部打對！' : `打對 ${correct} 個字`, perfect ? '#a8e884' : '#ffd98a'); if (perfect) { const c = $q('nwb-combo'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } attack(correct, perfect); }
  nextQuestion(); ui.updateUi(true);
}

/* ── 魔物出招（時間與文字照 battle.js 的寫法） ── */
function castStart(T, kind = ['single', 'pair', 'slam'][S.castN++ % 3]) {
  const dur = 6, hit = T + dur, warn = hit - 3.2, r = () => Math.floor(Math.random() * 3), safe = r();
  const strikes = kind === 'slam' ? [0, 1, 2].map(lane => ({ lane, warn, hit, slam: true })) : kind === 'pair' ? [0, 1, 2].filter(l => l !== safe).map(lane => ({ lane, warn, hit })) : [{ lane: S.lane, warn, hit }];
  S.cast = { kind, start: T, dur, hitAt: hit, strikes };
  const box = $q('nwb-cast'); box.style.display = 'block'; box.className = 'nwb2-cast ' + (kind === 'slam' ? 'defend' : '');
  $q('nwb-cast-t').textContent = `⚠ ${NAMES[stage.monster]}要用「${MOVE[kind]}」！`;
  /* 一段話只在標點處換行，「換線」不會被拆開 */
  $q('nwb-cast-h').replaceChildren(...(kind === 'slam' ? ['整排都會危險，', '按 Alt 舉盾'] : ['紅色的線出現後，', '站到沒有紅色的線', '（左右 Ctrl 換線）']).map(t => Object.assign(document.createElement('span'), { textContent: t })));
}
function castResolve(T) {
  const c = S.cast; if (!c || T < c.hitAt) return;
  const hit = c.strikes.find(s => s.lane === S.lane), shield = S.shieldUntil > T;
  S.cast = null; S.nextCast = T + 8; $q('nwb-cast').style.display = 'none'; act('attack', T);
  for (const s of c.strikes) S.flash.push({ lane: s.lane, t0: T + .15, slam: s.slam });
  if (!hit) banner('✨ 躲開了！', '#8ec96b', true);
  else if (shield && hit.slam) banner('🛡 擋下來了！', '#9fd8ff', true);
  else hurt(shield ? 8 : 18, T);
}

/* ── 主迴圈 ── */
const enabled = ['single', 'pair', 'slam'], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let ui, ms = [];
function makeUi() { ui = createBattleUi({ $q, S, root, nowS: now, V2: true, CAP: 300, STD: 90, banner, FD: null, flow: 'normal', flowActive: () => false, weapon: S.weapon, CE: 4, enabled, clamp }); $q('nwb-wlabel').textContent = ''; }
function step(T) {
  if (!S.over) {
    if (S.me.down && T >= S.me.downUntil) { S.me.down = S.down = false; S.me.hp = S.me.max; inp.disabled = false; inp.focus(); banner('站起來了！', '#8ec96b', true); }
    if (!S.cast && T >= S.nextCast && !S.me.down && !S.hold) castStart(T);
    castResolve(T);
  }
  /* 出手前換線，箭和法球要跟著主角走 */
  for (const f of S.fx) if (T < f.t0) f.lane = S.lane;
  land(T);
  const rest = S.mon.angry ? 'angry' : 'idle';
  if ((S.monAct === 'hurt' || S.monAct === 'attack') && stage.isDone(S.monAct, T - S.actAt)) act(rest, T);
  if (S.monAct === 'idle' && S.mon.angry) act('angry', T);
  S.hx = still.matches ? LANE_X[S.lane] : S.hx + (LANE_X[S.lane] - S.hx) * .35;
  S.fx = S.fx.filter(f => T - f.t0 < f.fly + .5); S.flash = S.flash.filter(f => T - f.t0 < .65);
}
let trace = null;
function frame() {
  const T = S.freeze || now();
  if (!S.freeze) step(T);
  const t0 = performance.now(); stage.draw(S, T); ms.push(performance.now() - t0); if (ms.length > 240) ms.shift();
  if (trace) trace.push([ms[ms.length - 1], S.monAct, +(T - S.atkAt).toFixed(2)]);
  ui.updateUi(false);
}
let last = 0;
const loop = t => { requestAnimationFrame(loop); if (t - last < (still.matches ? 120 : 15)) return; last = t; frame(); };

/* 整數倍放大（角色、魔物、場景的像素一樣大）。場景是 720×294：倍率取剛好鋪滿的最小值，遠山和天空才在畫面裡 */
function fit() {
  const sw = stageEl.clientWidth, sh = stageEl.clientHeight, k = Math.max(1, Math.ceil(sh / 294), Math.ceil(sw / 720));
  const cw = Math.max(W, Math.ceil(sw / k / 2) * 2), ch = Math.max(H, Math.ceil(sh / k));
  stage.resize(cw, ch);
  for (const el of [cv, cvw]) { el.style.width = cw * k + 'px'; el.style.height = ch * k + 'px'; }
}
new ResizeObserver(fit).observe(stageEl);

/* ── 操作（跟遊戲一樣：Enter 送出、Esc 換題、左右 Ctrl 換線、Alt 舉盾） ── */
addEventListener('keydown', e => {
  if (e.code === 'AltLeft' || e.code === 'AltRight') { e.preventDefault(); S.shieldUntil = now() + 1.5; }
  if (!e.repeat && !S.me.down && (e.code === 'ControlLeft' || e.code === 'ControlRight')) S.lane = clamp(S.lane + (e.code === 'ControlLeft' ? -1 : 1), 0, 2);
});
addEventListener('keyup', e => { if (e.code.startsWith('Alt')) e.preventDefault(); });
inp.addEventListener('input', paint);
inp.addEventListener('compositionstart', () => { composing = true; committed = inp.value; });
inp.addEventListener('compositionend', () => { composing = false; paint(); });
inp.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); }
  if (e.key === 'Escape') { e.preventDefault(); S.combo = 0; nextQuestion(); }
});

/* ── 樣品設定面板：換地方、魔物、武器，和直接看某個瞬間 ── */
$q('nwb-mname').textContent = '';
$q('nwb-quit').textContent = '重來'; $q('nwb-quit').onclick = () => { reset(); inp.focus(); };
const panel = document.createElement('div'); panel.className = 'px-panel'; panel.id = 'hdb-panel'; panel.hidden = true;
$q('nwb-snd').textContent = '⚙ 樣品'; $q('nwb-snd').onclick = () => { panel.hidden = !panel.hidden; };
stageEl.append(panel);
/* 署名放操作區角落，不蓋到戰場和血條 */
root.querySelector('.nwb3-dock').append(Object.assign(document.createElement('div'), { id: 'hdb-by', textContent: 'made by 資訊老師黃博胤' }));
function pick(label, list, value, on) {
  const l = document.createElement('label'), s = document.createElement('select');
  s.id = 'hdb-' + label; s.append(...list.map(([v, t]) => new Option(t, v))); s.value = value; s.onchange = () => { on(s.value); inp.focus(); }; l.append(label, s); panel.append(l);
}
/* 天氣示範只做草原 */
async function use(region, mon, mood = region === 'grass' ? S.mood : 'day') {
  await stage.setRegion(region, mood); stage.setMonster(mon); S.region = region; stage.setHero(S.weapon, S.body); ms.length = 0;
  sky.hidden = region !== 'grass'; for (const b of sky.children) b.setAttribute('aria-pressed', b.dataset.mood === mood);
  $q('nwb-mname').textContent = `${NAMES[mon]} Lv 12`;
}
const region0 = art.defs[params.get('region')] ? params.get('region') : 'grass', mon0 = art.mons[params.get('mon')] ? params.get('mon') : HOME[region0];
S.weapon = WEAPON[params.get('weapon')] ? params.get('weapon') : 'staff'; S.body = params.get('body') === 'f' ? 'f' : 'm';
const sky = document.createElement('div'); sky.className = 'hdb-row';
sky.append(...Object.entries(MOODS).map(([k, m]) => Object.assign(document.createElement('button'), { type: 'button', className: 'px-btn', textContent: m.name, onclick: async () => { S.mood = k; await use(S.region, stage.monster); inp.focus(); } })));
[...sky.children].forEach((b, i) => { b.dataset.mood = Object.keys(MOODS)[i]; });
S.mood = MOODS[params.get('mood')] ? params.get('mood') : 'day';
panel.append(sky);
pick('地方', Object.entries(art.defs).map(([k, d]) => [k, d.name]), region0, async v => { await use(v, HOME[v]); panel.querySelector('#hdb-魔物').value = HOME[v]; reset(); });
pick('魔物', Object.keys(art.mons).map(k => [k, NAMES[k] || k]), mon0, async v => { await use(S.region, v); reset(); });
pick('武器', Object.entries(WEAPON), S.weapon, v => { S.weapon = v; stage.setHero(v, S.body, art.defs[S.region].look); makeUi(); });
pick('主角', [['m', '男'], ['f', '女']], S.body, v => { S.body = v; stage.setHero(S.weapon, v, art.defs[S.region].look); });
/* 四種狀態的示範：光效在舞台上，泡泡與孢子照遊戲對題目的影響 */
function status(k) {
  const T = now(); S.status[k] = T + 7;
  if (k === 'burn' || k === 'ice') S.st[k] = T + 7;
  if (k === 'bubble') {
    const b = $q('nwb-bub'); b.replaceChildren(...Array.from({ length: 7 }, (_, i) => { const e = document.createElement('i'); Object.assign(e.style, { left: 6 + i * 13 + '%', top: (i * 37 % 50) + '%' }); return e; }));
    b.style.display = 'block'; host.classList.add('nwb2-nozy');
  }
  if (k === 'spore') host.classList.add('nwb2-spore');
  clearTimeout(statusTimers[k]); statusTimers[k] = setTimeout(() => clearStatus(k), 7000);
  banner({ burn: '🔥 燒起來了！', ice: '❄ 凍住了！', spore: '🍄 孢子！字變小了', bubble: '🫧 泡泡！注音被遮住了' }[k], '#fff', true); ui.updateUi(true);
}
const row = document.createElement('div'); row.className = 'hdb-row';
row.append(...[['burn', '燃燒'], ['ice', '冰凍'], ['spore', '孢子'], ['bubble', '泡泡']].map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'px-btn'; b.textContent = t; b.dataset.st = k; b.onclick = () => { status(k); panel.hidden = true; inp.focus(); }; return b; }));
panel.append(row);
useIcons(root);
$q('nwb-side').innerHTML = '<b class="px-text">操作</b><br>Enter 送出<br>Esc 換題<br>Ctrl 換線／Alt 舉盾';
$q('nwb-hint').innerHTML = '紅色的線出現：<b style="color:#ffd98a">左 Ctrl／右 Ctrl</b> 換線躲開、<b style="color:#ffd98a">Alt</b> 舉盾';
await use(region0, mon0); makeUi(); reset(); fit(); requestAnimationFrame(loop); inp.focus();
addEventListener('click', e => { if (!e.target.closest('#hdb-panel,button') && !S.me.down) inp.focus(); });

/* 截圖與量測用：擺到指定瞬間、量最忙時一格要多久 */
window.__hdb = {
  get ready() { return stage.ready && stage.heroReady; },
  trace: () => trace || (trace = []),
  status,
  S,
  show(kind) {
    reset(); S.freeze = 0; const T = now(); S.hold = true;
    if (kind.startsWith('st-')) status(kind.slice(3));
    if (kind === 'cast') castStart(T - 4.4, 'pair');
    if (kind === 'slam') { castStart(T - 4.4, 'slam'); S.shieldUntil = T + 5; }
    if (kind === 'hit') { S.combo = 4; attack(4, true); S.fx[0].t0 = T - S.fx[0].fly - .07; S.atkAt = T - stage.attackDelay(S.weapon) - .12; S.hits[0].at = T; S.freeze = T; land(T); S.actAt = T - .12; }
    if (kind === 'down') { hurt(999, T); S.downAt = T - 2; }
    if (kind === 'win') { S.mon.hp = 1; S.hits.push({ at: T, dmg: 9 }); land(T); S.actAt = T - 3; }
    ui.updateUi(true); frame();
  },
  stress(n = 240) {
    reset(); const T = now(); S.hold = true; castStart(T - 4.4, 'slam'); S.shieldUntil = T + 9; const list = [];
    for (let i = 0; i < n; i++) {
      const t = T + (i % 60) / 60;
      if (i === 0) S.status = { burn: T + 9, ice: T + 9, spore: T + 9, bubble: T + 9 };
      if (i % 20 === 0) { S.fx = [{ kind: ['bolt', 'arrow', 'slash'][i / 20 % 3], weapon: S.weapon, lane: 1, t0: t, fly: .1, land: true }, { kind: 'bolt', weapon: 'staff', lane: 1, t0: t - .25, fly: .2, land: true }]; S.flash = [0, 1, 2].map(lane => ({ lane, t0: t })); S.hurtAt = t; }
      const t0 = performance.now(); stage.draw(S, t); cv.getContext('2d').getImageData(0, 0, 1, 1); list.push(performance.now() - t0);
    }
    reset(); S.hold = false; const sorted = [...list].sort((a, b) => a - b); return { avg: list.reduce((a, b) => a + b) / n, p95: sorted[Math.floor(n * .95)], max: sorted[n - 1], over8: list.filter(v => v > 8).length, n };
  },
  live: () => ({ p95: [...ms].sort((a, b) => a - b)[Math.floor(ms.length * .95)], n: ms.length, avg: ms.reduce((a, b) => a + b, 0) / ms.length, max: Math.max(...ms) }),
  clear() { ms.length = 0; }
};
