/* 強化開放到 +10（docs/SPEC-ENHANCE-10.md，老師 2026-12-02 決定）。獨立一檔：data/gear.js 是行數只准降的舊檔。
   ENH.on 預設開（3.18.30，老師 2026-12-21 同意；存檔早在 3.18.29 就容得下 +10）。
   測試在 localhost 用 window.__NW_ENH__ = true／false 強制；關著時畫面與 batch-4 一樣（最高 +5）。 */
import { flag } from '../config/flags.js';

export const ENH = {
  get on() { return flag('__NW_ENH__', true); },
  hiDay: 3,                  // 衝 +8～+10（hi）一個人一天合計幾次
  stone: 'protectStone', dropStar: 3, dropRate: 0.02, dropElite: 0.2   // 保護石掉落：★3 以上打贏 2%、菁英打贏 20%
};
/** 現在能強化到幾（畫面、upCost 用這個；GEAR_MAX_P 是「存檔容許」） */
export const upMax = () => (ENH.on ? 10 : 5);
/* 第 i 列＝從 +i 衝 +(i+1)。r 成功率、drop 失敗時掉 1 級的機率、hi 算進一天上限、mc 材料顏色上限（藍 +6 起收綠） */
export const UP_TABLE = [
  { r: 1, drop: 0, coins: 20, mats: 1 }, { r: 1, drop: 0, coins: 35, mats: 1 }, { r: 1, drop: 0, coins: 55, mats: 2 },
  { r: 1, drop: 0, coins: 80, mats: 2 }, { r: 1, drop: 0, coins: 110, mats: 3 },
  { r: .80, drop: 0, coins: 110, mats: 2, mc: 'green' }, { r: .65, drop: 0, coins: 115, mats: 2, mc: 'green' },
  { r: .50, drop: .5, coins: 150, mats: 2, mc: 'green', hi: 1 }, { r: .40, drop: .5, coins: 210, mats: 2, mc: 'green', hi: 1 },
  { r: .30, drop: .5, coins: 300, mats: 3, mc: 'green', hi: 1 }
];
/* +6 起每級加成減半（SPEC §A.1）：武器 +1、頭盔 +2、盔甲 +0.5%、護手 +0.02 秒、護腳 +0.015 秒；戰力 +1 */
export const PER_HI = { weapon: 1, helm: 2, armor: .005, gloves: .02, boots: .015 };
export const ENH_PER_HI = 0.01;   // 新掉落公式（lootOn）+6 起每級加 +0 數字的 1%（+1～+5 每級 2%）
