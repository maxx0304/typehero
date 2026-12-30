/* 為什麼有這個檔：珊瑚海岸（docs/SPEC-COAST-V2.md，段 '3b'）所有會調的內容與數字只放這裡——魔物招式與強弱、血量倍率、菁英上限、
   裝備與武器、主線 5-x 的題目與獎勵、浪潮、縮殼、三連啄。老師試玩後要改，改這一個檔就好；其他表只併入。
   這個檔不 import 任何檔（被很多資料表併入，避免循環）。wip 一律先寫「沒開放」，core/progress/stage-gate.js 才把它換成看旗標的 getter：
   萬一哪個入口漏載入，結果是藏著，不是名字外洩。 */
export const COAST_STAGE = '3b';
export const COAST_REGION = { name: '珊瑚海岸', icon: '🌊', lv: [20, 32], mons: ['crab', 'mudskipper', 'gull', 'turtle', 'mantis'], needs: 'forest', note: '淺淺的海水和沙灘，小心大鉗子！', wip: COAST_STAGE };

/* 魔物：屬性照填但目前不影響傷害（掉裝備旗標開時沒有屬性克制） */
const mon = o => Object.assign({ ask: 'word', region: 'coast', wip: true, rare: [] }, o);
const atk = (name, type, mul) => ({ name, type, mul });
export const COAST_MONSTERS = {
  crab: mon({ name: '螃蟹', elem: 'water', fear: 'wood', resist: 'fire', lean: '偏防禦', sp: '一大一小的鉗子，大的敲下來要舉盾！', spKey: 'none', hpMul: 1.1,
    attacks: [atk('大鉗敲', 'defend', 1.0), atk('小鉗夾', 'dodge', 0.8)],
    drops: [['crab_shell', '螃蟹硬殼', 'green', 2, 3], ['crab_gear', '大鉗尖', 'blue', 1, 2]] }),
  mudskipper: mon({ name: '彈塗魚', elem: 'dark', fear: 'light', resist: 'dark', lean: '一半一半', sp: '灰棕色身體有淡藍斑點和兩顆圓眼睛，會吐泥泡泡。', spKey: 'bubble', hpMul: 0.95,
    attacks: [atk('泥巴彈', 'dodge', 0.9), atk('甩尾', 'dodge', 0.9)],
    drops: [['mudskipper_mud', '泥巴球', 'green', 2, 3], ['mudskipper_fin', '暗紫背鰭', 'blue', 1, 2]] }),
  gull: mon({ name: '海鷗', elem: 'light', fear: 'dark', resist: 'light', lean: '偏閃避', sp: '飛得快、啄得快，看準紅線快閃。', spKey: 'quick', hpMul: 0.85,
    attacks: [atk('俯衝啄', 'dodge', 0.8), atk('拍翅', 'dodge', 0.8)],
    drops: [['gull_feather', '海鷗羽毛', 'green', 2, 3], ['gull_beak', '橘鉤嘴', 'blue', 1, 2]] }),
  turtle: mon({ name: '海龜', elem: 'wood', fear: 'fire', resist: 'water', lean: '偏防禦', sp: '低著頭走路，殼又厚又硬，要慢慢打。', spKey: 'none', hpMul: 1.25,
    attacks: [atk('重壓', 'defend', 0.75)],   // 用 1.0 的話慢手 ★5 倒下約 3.1 次、打不贏（§6）
    drops: [['turtle_shell', '紅棕龜甲', 'green', 2, 3], ['turtle_weed', '綠海藻', 'blue', 1, 2]] }),
  mantis: mon({ name: '螳螂蝦', elem: 'fire', fear: 'water', resist: 'wood', lean: '偏閃避', sp: '胸前收著兩個大錘子，越打越快！', spKey: 'rage', hpMul: 1.0,
    attacks: [atk('快拳', 'dodge', 0.9), atk('連環拳', 'dodge', 0.9)],
    drops: [['mantis_shell', '墨綠硬殼', 'green', 2, 3], ['mantis_fist', '橘紅錘', 'blue', 1, 2]] })
};
export const COAST_MONS = Object.keys(COAST_MONSTERS);
export const COAST_ATTACKS = { crab: ['slam', 'single'], mudskipper: ['single', 'sweep'], gull: ['single', 'pair'], turtle: ['slam'], mantis: ['single', 'fake', 'pair'] };
export const COAST_ELITE_NAMES = { crab: '巨鉗大螃蟹', mudskipper: '跳跳王彈塗魚', gull: '搶食大海鷗', turtle: '老殼海龜', mantis: '閃電螳螂蝦' };

/* ── 強度（§6，全部是公式估算）── */
/* 每個星級另乘的血量倍率：key＝基準等級 Lv（★1～★5）。hpMul 一隻一個值，表達不了各星差異 */
export const COAST_HP = { 20: .74, 23: .76, 26: .72, 29: .73, 32: .87 };
/* 菁英招式倍率上限：照現行 ×2～×4 的話重壓會一下倒 */
export const COAST_ELITE_AM_MAX = 1.4;
/* 掉裝備旗標開時，武器總倍率上限（F1：最強 +10 ＝ 2.33） */
export const COAST_GEAR_CAP = 2.35;
/* 打贏秒數（F5b）★1～★5。海龜＝原估 [230,256,275,300,381] ＋ 縮殼三次 × 30 秒（11 字/分湊不到 60 秒內連對 3 題，等於半傷 60 秒；算法見 docs/FORMULAS.md） */
const TURTLE_STD = [320, 346, 365, 390, 471];
export const COAST_STD_SECS = {
  'coast:crab': [208, 231, 247, 271, 342], 'coast:mudskipper': [185, 206, 221, 240, 303], 'coast:gull': [171, 189, 202, 220, 276],
  'coast:turtle': TURTLE_STD, 'coast:mantis': [193, 214, 229, 250, 316]
};
/* 最快討伐合理下限（秒，估算） */
export const COAST_FLOOR = { crab: 14, mudskipper: 12, gull: 10, turtle: 16, mantis: 13 };
/* 困難節奏：間隔沿用森林那列，不做連擊 */
export const COAST_HARD = { hpMul: 1.1, iv: [0.88, 0.85, 0.82, 0.80, 0.78], chainP: [0, 0, 0, 0, 0] };

/* ── 浪潮與潮濕（§2.2）：秒數與倍率。跟魔物招式各自獨立 ── */
export const TIDE = { minStar: 2, every: 25, jitter: 3, warn: 2, stay: 6, wet: 8, atkMul: 0.85, defMul: 0.8 };
/* ── 海龜縮殼（§2.3）── at＝血量剩幾成時縮；need＝開場人數→敲幾下（一個人要連續） */
export const SHELL = { mk: 'turtle', at: [0.75, 0.5, 0.25], cut: 0.5, open: 8, boost: 1.5, timeout: 60, need: { 1: 3, 2: 5, 3: 7, 4: 9 } };
/* ── 海鷗三連啄（§2.4）── gap＝★1～★5 兩下相隔秒數 */
export const PECK = { mk: 'gull', name: '三連啄', p: 0.4, hits: 3, mul: 0.35, gap: [1.4, 1.4, 1.2, 1.2, 1.0], minWarn: 0.9 };

/* ── 裝備（只靠掉落，綠～橙）── 圖在美術分支，沒併進來前用既有暫代圖 */
const gear = (name, slot, set, mk, color, helm) => ({ name, slot, set, mk, q: ['green', 'orange'], wip: true, look: Object.assign({ color }, helm ? { helm } : {}) });
const weapon = (name, mk) => ({ name, slot: 'weapon', set: null, mk, q: ['green', 'orange'], wip: true });
export const COAST_GEAR = {
  shore_c_vest: gear('沙灘殼甲', 'armor', 'shore_c', 'crab', '#c9a56a'),
  shore_c_boots: gear('沙灘靴', 'boots', 'shore_c', 'mudskipper', '#c9a56a'),
  shore_c_hat: gear('沙灘羽帽', 'helm', 'shore_c', 'gull', '#c9a56a', 'cloth'),
  shore_c_gloves: gear('沙灘護手', 'gloves', 'shore_c', 'mantis', '#c9a56a'),
  turtle_c_hat: gear('龜甲盔', 'helm', 'turtle_c', 'turtle', '#8a5a3a', 'cloth'),
  turtle_c_vest: gear('龜甲胸甲', 'armor', 'turtle_c', 'turtle', '#8a5a3a'),
  turtle_c_gloves: gear('龜甲護手', 'gloves', 'turtle_c', 'turtle', '#8a5a3a'),
  turtle_c_boots: gear('龜甲靴', 'boots', 'turtle_c', 'turtle', '#8a5a3a'),
  tide_crossbow: weapon('浪花連弩', 'crab'),
  tide_bow: weapon('浪花長弓', 'gull'),
  tide_dagger: weapon('浪花雙刀', 'mudskipper')
};
/* 武器鍵 → 打法類型 */
export const COAST_WEAPONS = { tide_crossbow: 'crossbow', tide_bow: 'bow', tide_dagger: 'dagger' };

/* ── 主線 5-1～5-7（§5）── goal：zone＝海岸打到幾星、kill＝這幾隻各打倒一次、wear＝穿幾件海岸裝備。判斷在 core/progress/coast-quests.js */
export const COAST_WORD = { id: 'shore5', w: '浪花行者', g: '成就', wip: COAST_STAGE, how: '主線「征服珊瑚海岸」' };
const row = (id, t, goal, hint, rewardText, reward, extra) => Object.assign({ id, ch: 5, stage: COAST_STAGE, early: true, goal, t, hint, rewardText, reward }, extra);
export const COAST_QUEST_ROWS = [
  row('5-1', '走進珊瑚海岸', { zone: 1 }, '打倒森林 ★5 之後就能去海邊。到委託板選珊瑚海岸！', '獵人經驗 +65', { hrExp: 65 }),
  row('5-2', '打倒螃蟹', { kill: ['crab'] }, '整排變色就按 Alt 舉盾。', '獵人經驗 +65、藍色「沙灘殼甲」', { hrExp: 65, gear: [{ k: 'shore_c_vest', c: 'blue', lv: 11 }] }),
  row('5-3', '打倒彈塗魚', { kill: ['mudskipper'] }, '泡泡擋住注音時，先看字再打。', '獵人經驗 +70、字元 ×150', { hrExp: 70, coins: 150 }),
  row('5-4', '打倒海鷗', { kill: ['gull'] }, '海鷗很快，看到紅線就按左右 Ctrl 換線。', '獵人經驗 +80、綠色通用材料 ×2', { hrExp: 80, mats: { ust_green: 2 } }),
  row('5-5', '打倒海龜和螳螂蝦', { kill: ['turtle', 'mantis'] }, '海龜很耐打，螳螂蝦越打越快，各打倒一次！', '獵人經驗 +80、字元 ×200', { hrExp: 80, coins: 200 }),
  row('5-6', '穿上海岸裝備', { wear: 2 }, '海岸魔物會掉裝備。到背包穿上 2 件！', '獵人經驗 +85、藍色通用材料 ×1', { hrExp: 85, mats: { ust_blue: 1 } }, { soft: true }),
  row('5-7', '征服珊瑚海岸', { zone: 5 }, '星星一顆一顆往上打，打倒任何一隻 ★5。', '獵人經驗 +115、稱號詞條「浪花行者」', { hrExp: 115, word: COAST_WORD.id })
];
