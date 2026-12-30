/* 珊瑚海岸的戰鬥機制接線：浪潮與潮濕、海龜縮殼、海鷗三連啄的瞄準（docs/SPEC-COAST-V2.md §2.2～2.4）。
   為什麼獨立一檔：battle.js 有行數上限；規則是 core/combat/ 的純函式，這裡只接時間、畫面與提示。
   其他區域的戰鬥也會建立，但每個函式都等於沒事（倍率 1、什麼都不畫），battle.js 不用寫 if。 */
import { tideOn, newTide, tideStep, tideMove, tidePhase, wetLeft, wetAtk, wetDef } from '../core/combat/tide.js';
import { shellOn, newShell, shellStep, shellAnswer, shellMul, shellCount, shellOthers, shellSnap, shellBoosted } from '../core/combat/shell.js';
import { peckAim } from '../core/combat/peck.js';
import { LANE_C } from './battle-draw.js';

/* 3×5 的像素數字：畫布很小，用字型寫潮濕秒數會糊掉 */
const DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
const DROP = ['.#.', '###', '###', '.#.'];

/**
 * @param { cfg: any, S: any, $q: (id: string) => any, banner: (t: string, c?: string, small?: boolean) => void, P: any, RM: boolean } o
 */
export function createBattleCoast({ cfg, S, $q, banner, P, RM }) {
  const tide = tideOn(cfg.rk, cfg.star) ? newTide(S.T0) : null;
  const shell = shellOn(cfg.mk) ? newShell(cfg.party ? cfg.party.n : 1) : null;
  let lane = S.lane, told = false, toldShell = false, bar = null, chip = null, html = '', chipText = '', now = S.T0;

  if (shell) {
    bar = document.createElement('div'); bar.id = 'nwb-shell'; bar.style.cssText = 'display:none;margin-top:4px;font-size:.8em;font-weight:900';
    $q('nwb-mhp').parentElement.after(bar);
  }
  if (tide) {
    chip = document.createElement('span'); chip.id = 'nwb-wet'; chip.className = 'nwb2-chip'; chip.style.cssText = 'display:none;color:#8fd8ff;margin-left:6px';
    $q('nwb-st').after(chip);
  }

  const paint = () => {
    if (bar) {
      const n = shellCount(shell), cells = Array.from({ length: shell.need }, (_, i) => `<i style="flex:1;height:8px;border:2px solid #0a0714;background:${i < n ? '#ffd24a' : '#3a3560'}"></i>`).join('');
      const next = shell.closed ? `<div class="px-text" style="color:#ffd98a">🐢 敲殼 ${n}／${shell.need}</div><div style="display:flex;gap:2px">${cells}</div>` : shellBoosted(shell, now) ? '<div class="px-text" style="color:#8ec96b">💥 殼破了！快打！</div>' : '';
      if (next !== html) { html = bar.innerHTML = next; bar.style.display = next ? 'block' : 'none'; bar.dataset.count = shell.closed ? n : ''; }
    }
    if (chip) {
      const s = Math.ceil(wetLeft(tide, now)), next = s > 0 ? `💧 潮濕 ${s} 秒：攻擊、防禦變弱` : '';
      if (next !== chipText) { chipText = chip.textContent = next; chip.style.display = next ? '' : 'none'; }
    }
  };
  const burst = T => { for (let i = 0; i < 14; i++) S.fx.push({ kind: 'spark', t0: T + Math.random() * .2, dur: .45, x: 54 + Math.random() * 52, y: 8 + Math.random() * 40 }); };

  return {
    tide, shell,
    /** 每一幀（倒下時也要跑：浪會退、縮殼會到時間） */
    tick(T) {
      now = T;
      if (S.cast) S.cast.strikes.forEach(st => peckAim(st, S.lane, T));
      if (tide) {
        tideMove(tide, { now: T, from: lane, to: S.lane, down: S.me.down });
        tideStep(tide, { now: T, lane: S.lane, down: S.me.down });
        if (!told && tide.lane >= 0) { told = true; banner('海浪來了，換一條線！', '#8fd8ff'); }
      }
      lane = S.lane;
      if (shell) {
        const ev = shellStep(shell, { now: T, frac: S.mon.hp / S.mon.max, others: P ? shellOthers(cfg.party.peers().map(m => m.sh), shell.n) : 0 });
        if (ev === 'close' && !toldShell) { toldShell = true; banner(shell.party ? '牠縮進殼裡了！大家一起打對敲開它！' : '牠縮進殼裡了！連續打對敲開它！', '#ffd98a', true); }
        if (ev === 'break') { banner('殼破了！快打！', '#8ec96b'); burst(T); }
        if (ev === 'timeout') banner('牠自己把頭伸出來了', '#aab0d8', true);
      }
      paint();
    },
    /** 送出一題（拉隊友的那題不算） */
    answer(perfect) { if (shell) { shellAnswer(shell, perfect); paint(); } },
    /** 打到魔物的傷害：縮殼的倍率全部都乘；潮濕只乘自己出手的武器傷害（flow＝流派、詞條燃燒與反擊，不乘） */
    hit(dmg, flow) {
      const m = (shell ? shellMul(shell, now) : 1) * (tide && !flow ? wetAtk(tide, now) : 1);
      return m === 1 ? dmg : Math.max(1, Math.round(dmg * m));
    },
    defMul: () => (tide ? wetDef(tide, now) : 1),
    /** 搭組隊回報帶出去；沒有縮殼的場次不帶（Firestore 不收 undefined，所以用展開而不是填欄位） */
    snap: () => (shell ? { sh: shellSnap(shell) } : {}),
    /** 線上的水與泡泡（畫在紅線預警下面，預警才看得清楚） */
    under(g, T) {
      if (!tide) return;
      const ph = tidePhase(tide, T); if (ph === 'none') return;
      const x = LANE_C[tide.lane] - 25, t = RM ? 0 : T;
      if (ph === 'warn') {
        g.fillStyle = 'rgba(120,200,255,.22)'; g.fillRect(x, 52, 50, 44);
        g.fillStyle = '#e8f8ff';
        for (let i = 0; i < 8; i++) { const bx = x + 4 + (i * 13) % 42, by = 92 - Math.round((t * 18 + i * 11) % 36), r = 2 + i % 2; g.fillRect(bx, by, r, 1); g.fillRect(bx, by + r, r, 1); g.fillRect(bx - 1, by + 1, 1, r - 1); g.fillRect(bx + r, by + 1, 1, r - 1); }
        return;
      }
      g.fillStyle = 'rgba(30,120,210,.72)'; g.fillRect(x, 52, 50, 44);
      g.fillStyle = '#bfe8ff';
      for (let row = 0; row < 5; row++) for (let i = 0; i < 4; i++) { const wx = (i * 14 + row * 5 + Math.round(t * 14)) % 46; g.fillRect(x + wx, 56 + row * 9, 4, 1); g.fillRect(x + wx + 1, 55 + row * 9, 2, 1); }
      g.fillStyle = '#e8f8ff'; g.fillRect(x, 52, 50, 1); g.fillRect(x, 52, 1, 44); g.fillRect(x + 49, 52, 1, 44);
    },
    /** 角色與魔物上面：潮濕的水滴與秒數、縮起來的殼 */
    over(g, T, hx) {
      if (shell && shell.closed) {
        g.strokeStyle = '#0a0714'; g.lineWidth = 4; g.beginPath(); g.arc(80, 46, 34, Math.PI, 0); g.closePath(); g.stroke();
        g.fillStyle = 'rgba(138,90,58,.45)'; g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 2; g.stroke();
      }
      const s = tide ? Math.ceil(wetLeft(tide, T)) : 0; if (s <= 0) return;
      const x = Math.round(hx) - 9, y = 49 - (RM ? 0 : Math.round(Math.sin(T * 5)));
      g.fillStyle = '#0a0714'; g.fillRect(x - 1, y - 2, 20, 9);
      g.fillStyle = '#8fd8ff';
      DROP.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') g.fillRect(x + 1 + i, y + j, 1, 1); }));
      g.fillStyle = '#fff';
      [...String(s)].forEach((d, n) => [...DIGIT[+d]].forEach((c, i) => { if (c === '1') g.fillRect(x + 8 + n * 4 + i % 3, y + Math.floor(i / 3), 1, 1); }));
    }
  };
}
