// HD-2D 素材圖 32×32 的小工具；色階與線條跟裝備圖共用 gear-kit.js。
import { sprite } from './core.js';
export { R, solid, line, curve, facet } from './gear-kit.js';
export const cv = () => sprite(32, 32);
export const star = (s, x, y, c) => s.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1], [x - 2, y], [x + 2, y], [x, y - 2], [x, y + 2]], c);
