"""把一張自家概念圖（純色背景）轉成怪物格子原稿。造型由概念圖決定，格子、色數、外框由這支統一，所以每隻看起來會是同一家。
用法：python3 tools/art/mon/from-image.py <圖.png> <鍵> [--w 48] [--colors 14] [--soft-rim] [--raw] [--flip] [--out 檔案]
只准用自己生的圖；八方旅人、楓之谷等別家的圖不能轉（那是描圖）。"""
import argparse, sys
import numpy as np
from collections import deque
from PIL import Image
a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('key'); a.add_argument('--w', type=int, default=48); a.add_argument('--colors', type=int, default=14)
a.add_argument('--raw', action='store_true'); a.add_argument('--soft-rim', action='store_true'); a.add_argument('--flip', action='store_true'); a.add_argument('--bg', type=float, default=60); a.add_argument('--sat', type=float, default=.42); a.add_argument('--dim', type=float, default=.86); a.add_argument('--out'); a = a.parse_args()
S = 8
im = Image.open(a.src).convert('RGBA'); im = Image.alpha_composite(Image.new('RGBA', im.size, im.getpixel((0, 0))[:3] + (255,)), im).convert('RGB')
if a.flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
if max(im.size) > 1100: im.thumbnail((1100, 1100), Image.BOX)
px = np.asarray(im).astype(float); H, W = px.shape[:2]
# 背景：接近四邊主色的都去掉（不只連到外面的，翅膀和腳之間的洞也要透空）
edge = np.concatenate([px[0], px[-1], px[:, 0], px[:, -1]]); bg = np.median(edge, 0)
fg = np.sqrt(((px - bg) ** 2).sum(2)) > a.bg
hb, hp = bg - bg.mean(), px - px.mean(2, keepdims=True); np_ = np.linalg.norm(hp, axis=2)   # 同色相的殘邊、反光也算背景
if np.linalg.norm(hb) > 60: fg &= ~((np_ > 30) & (hp @ hb > .95 * np_ * np.linalg.norm(hb)))
lab = np.zeros((H, W), int); sizes = [0]                     # 只留主體和夠大的塊，去掉生圖常見的碎點
for y0, x0 in zip(*np.nonzero(fg)):
    if lab[y0, x0]: continue
    n = len(sizes); q = deque([(y0, x0)]); lab[y0, x0] = n; c = 0
    while q:
        y, x = q.popleft(); c += 1
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            v, u = y + dy, x + dx
            if 0 <= v < H and 0 <= u < W and fg[v, u] and not lab[v, u]: lab[v, u] = n; q.append((v, u))
    sizes.append(c)
if len(sizes) < 2: sys.exit('找不到主體：背景要是單一純色')
fg = np.isin(lab, [i for i, c in enumerate(sizes) if c > max(sizes) * .01])
ys, xs = np.nonzero(fg); px = px[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; fg = fg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
gw, gh = a.w, max(1, round(px.shape[0] / px.shape[1] * a.w))
iy = ((np.arange(gh * S) + .5) * px.shape[0] / (gh * S)).astype(int); ix = ((np.arange(gw * S) + .5) * px.shape[1] / (gw * S)).astype(int)
px, fg = px[iy][:, ix], fg[iy][:, ix]
lum = lambda c: c @ np.array([.3, .59, .11])
# 每格取「佔最多的顏色」，不取平均：平均會把硬邊變糊。黑框由最後一步統一補
cell = np.zeros((gh, gw, 3)); on = np.zeros((gh, gw), bool)
for y in range(gh):
    for x in range(gw):
        m = fg[y * S:y * S + S, x * S:x * S + S]; p = px[y * S:y * S + S, x * S:x * S + S][m]
        if m.mean() < .5: continue
        on[y, x] = True; l = lum(p); d = (l < 78) & (l < .62 * np.percentile(l, 85))   # 比同格亮處暗很多的才算線；生圖縮圖的黑線會糊成深灰
        glow = (p.max(1) > 190) & (p.max(1) - p.min(1) > 100)
        if .2 <= glow.mean() and d.mean() + glow.mean() > .55: p = p[glow]   # 暗處裡的小亮塊（眼睛、面罩的光）最要緊，先留
        elif m.mean() > .9 and .46 <= d.mean() < .62: p = p[d]          # 身體裡面的黑線（眉、嘴、零件交界）留著
        elif .12 < d.mean() < .62: p = p[~d]                    # 靠外圈的給亮的那邊，黑框最後統一補，不然會變兩層
        _, inv, cnt = np.unique((p // 32).astype(int), axis=0, return_inverse=True, return_counts=True); cell[y, x] = np.median(p[inv.ravel() == cnt.argmax()], 0)
# 去背色的殘邊：邊緣格子比旁邊更像背景色的，改成透明的鄰居色
dist = np.sqrt(((cell - bg) ** 2).sum(2)); hue = lambda c: (c - c.mean(-1, keepdims=True))
for y in range(gh):
    for x in range(gw):
        if not on[y, x]: continue
        c, b = hue(cell[y, x]), hue(bg)
        if np.linalg.norm(b) > 60 and np.linalg.norm(c) > 25 and c @ b / np.linalg.norm(c) / np.linalg.norm(b) > .93:
            v = [cell[j, i] for j in range(max(0, y - 1), min(gh, y + 2)) for i in range(max(0, x - 1), min(gw, x + 2)) if on[j, i] and (hue(cell[j, i]) @ b) / (np.linalg.norm(hue(cell[j, i])) * np.linalg.norm(b) + 1) < .8]
            if v: cell[y, x] = np.median(v, 0)
# 亮度固定：每次生圖深淺都不同，統一拉到老師目標圖的範圍（身體亮度的 25／50／85 百分位），顏色濃淡不變。--raw 關掉
if not a.raw:
    l = lum(cell[on]); body = l > 22; q = np.percentile(l[body], [25, 50, 85]); t = [63, 89, 165]
    if q[1] > 110: t = [75, 125, 210]              # 本來就是白或淺色的動物，不要硬壓成灰
    f = np.interp(l, [0, 14, *(np.maximum.accumulate(q + [0, 1, 2])), 255], [0, 14, *t, 250]) * .8 + l * .2
    k = np.clip(f / np.maximum(l, 6), 1, 1.7)[:, None]           # 只提亮不壓暗，不然白羽毛會變灰
    k = np.minimum(k, np.maximum(1, 238 / np.maximum(cell[on].max(1, keepdims=True), 1))); cell[on] = np.clip(cell[on] * k, 0, 255)
    # 色調對齊主角（老師 2026-12-29：怪物太鮮豔、要暗一點）。主角彩度（最大−最小色光）中位 63、85 百分位 104，最亮約 198；眼睛的黃光例外，不然沒精神
    c = cell[on]; l = lum(c)[:, None]; ch = (c.max(1) - c.min(1))[:, None]; eye = ((c[:, 0] > 225) & (c[:, 1] > 172) & (c.max(1) - c.min(1) > 185))[:, None]
    want = np.where(ch > 45, 45 + (ch - 45) * a.sat, ch); t = l + (c - l) * np.where(eye, .9, want / np.maximum(ch, 1))
    cell[on] = np.clip(t * np.where(eye, .95, np.where(l > 170, a.dim * .96, a.dim)), 0, 255)
# 色數：一直合併最像的兩色。小而醒目的顏色（眼睛、紅斑）離別人遠，會留下來
cols, inv, cnt = np.unique(cell[on].round().astype(int), axis=0, return_inverse=True, return_counts=True); inv = inv.ravel()
C = [c.astype(float) for c in cols]; N = [float(n) for n in cnt]; to = list(range(len(C)))
D = np.sqrt((((cols[:, None] - cols[None]) * np.array([1, 1.4, .8])) ** 2).sum(2)); D = D * np.sqrt(np.minimum(cnt[:, None], cnt[None]) ** .5); np.fill_diagonal(D, 1e9); alive = len(C)
while alive > a.colors:
    i, j = divmod(int(D.argmin()), len(C)); C[i] = (C[i] * N[i] + C[j] * N[j]) / (N[i] + N[j]); N[i] += N[j]; N[j] = 0; to = [i if t == j else t for t in to]
    D[j] = D[:, j] = 1e9; alive -= 1
    for k in range(len(C)):
        if k != i and N[k]: D[i, k] = D[k, i] = np.sqrt((((C[i] - C[k]) * np.array([1, 1.4, .8])) ** 2).sum()) * min(N[i], N[k]) ** .25
g = np.full((gh, gw), -1); g[on] = [to[t] for t in inv]
nb = lambda y, x, r: [g[v, u] for v, u in r(y, x) if 0 <= v < gh and 0 <= u < gw]
n8 = lambda y, x: [(y + b, x + c) for b in (-1, 0, 1) for c in (-1, 0, 1) if b or c]; n4 = lambda y, x: [(y, x + 1), (y, x - 1), (y + 1, x), (y - 1, x)]
for _ in range(2):   # 孤立雜點併進鄰居；顏色差很多的（亮眼、鼻孔）留著
    for y in range(gh):
        for x in range(gw):
            if g[y, x] < 0: continue
            v = [t for t in nb(y, x, n8) if t >= 0]
            if not v: g[y, x] = -1; continue
            m = max(set(v), key=v.count)
            if g[y, x] not in v and np.linalg.norm(C[g[y, x]] - C[m]) < 90: g[y, x] = m
# 外框：預設在外圈加一格近黑（老師 2026-12-29 選的「大騎士」風格）；--soft-rim 是舊的有色外框
if not a.soft_rim:
    g = np.pad(g, 1, constant_values=-1); gh += 2; gw += 2; C.append(np.array([8., 6, 12])); N.append(1); K = len(C) - 1
    for y in range(gh):
        for x in range(gw):
            if g[y, x] >= 0 and lum(C[g[y, x]]) < 40 and -1 in nb(y, x, n4): g[y, x] = K
    g0 = g.copy()
    for y in range(gh):
        for x in range(gw):
            if g0[y, x] < 0 and any(0 <= v < gh and 0 <= u < gw and g0[v, u] >= 0 and g0[v, u] != K for v, u in n4(y, x)): g[y, x] = K
dark = [i for i in range(len(C)) if N[i] and lum(C[i]) < 62]; e = []
if a.soft_rim:
  for y in range(gh):
    for x in range(gw):
        if g[y, x] >= 0 and lum(C[g[y, x]]) >= 62 and (min(y, x) == 0 or y == gh - 1 or x == gw - 1 or -1 in nb(y, x, n4)): e.append((y, x, C[g[y, x]] * .38))
for y, x, c in e:
    if not dark: C.append(c); N.append(1); dark.append(len(C) - 1)
    g[y, x] = min(dark, key=lambda i: np.linalg.norm(C[i] - c))
# 調亮（老師 2026-12-29）：跟 art/hd/lift.js 同一條曲線，兩邊要一起改；黑框不動
if not a.raw:
    for i, c in enumerate(C):
        l = float(lum(c))
        if l >= 18: C[i] = c * max(1, min(255 * (l / 255) ** (1 / 1.4) / l, 252 / max(c)))
use = sorted({int(t) for t in g.ravel() if t >= 0}, key=lambda i: -lum(C[i])); ch = dict(zip(use, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'))
hexs = lambda c: '#' + ''.join('%02x' % int(round(min(255, max(0, v)))) for v in c)
rows = [''.join(ch.get(int(t), '.') for t in r) for r in g]
pal = ', '.join(f"{ch[i]}: '{hexs(C[i])}'" for i in use)
extra = f'export const maxW = {gw};\n' if gw > 66 else ''
extra += f'export const maxH = {gh};\n' if gh > 48 else ''
out = a.out or f'tools/art/mon/{a.key}.mjs'
open(out, 'w').write(f"/* {a.key}：由自家概念圖經 from-image.py 轉成格子（一個字＝一格）。小修直接改 rows；要換造型就重生概念圖。 */\nexport const key = '{a.key}';\n{extra}export const pal = {{ {pal} }};\nexport const rows = [\n" + ',\n'.join(f"  '{r}'" for r in rows) + "\n];\nexport const draw = () => ({ toRows: () => rows });\n")
print(f'{out}  {gw}x{gh}  {len(use)} 色')
