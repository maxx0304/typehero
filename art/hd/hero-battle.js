// HD-2D 戰鬥用的主角動作格與出手點。沒有 DOM：背景 Worker 和主畫面都匯入。
import { heroPoses, renderPose, HERO_ACTIONS } from './hero-a.js';

/* 出手點（主角 80×80 座標，面向左）、在攻擊動作的第幾格出手、姿勢的方向（度，270＝正上）。對照 hero-anim.js 的 attack() */
export const EMIT = { staff: { x: -7, y: 23, frame: 2, deg: 222, idle: [14, 19] }, bow: { x: 0, y: 36, frame: 3, deg: 188 }, dagger: { x: 4, y: 33, frame: 2, deg: 215 } };
const PAD_X = 32, PAD_T = 12, W = 80 + PAD_X * 2;
const LOOK = { m: {}, f: { body: 'f', armor: '#b8506a', hair: '#e8b64c', style: 'long' } };
export const lookOf = (weapon, body) => ({ body, ...LOOK[body], weapon });

export function renderHero(look) {
  return Object.fromEntries(HERO_ACTIONS.map(a => [a, heroPoses(look.weapon, a).map(p =>
    /* 弓的動作格自己畫了一支水平飛出去的箭；戰鬥裡的箭要彎向魔物，留著會變兩支 */
    renderPose(look, look.weapon === 'bow' && p.arrow === false ? { ...p, fx: undefined } : p))]));
}
