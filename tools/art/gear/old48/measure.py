"""量一件裝備圖的立體感，跟同類參考圖比。用法：python3 -I tools/art/gear/old48/measure.py <鍵或圖檔.png> [更多…]
鍵＝tools/art/gear/old48/<鍵>.mjs；參考圖要先縮回原始格子（一格一點），只放暫存資料夾，不進 repo。"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
def load(a):
    if a.endswith('.png'): return np.asarray(Image.open(a).convert('RGBA')).astype(float)
    js = "import(process.argv[1]).then(m=>console.log(JSON.stringify(m.grid?m.grid():m.rows.flatMap(r=>[...r].map(c=>m.pal[c]||null)).concat([m.rows[0].length]))))"
    p = json.loads(subprocess.run(['node', '-e', js, os.path.join(HERE, a + '.mjs')], capture_output=True, text=True, check=True).stdout); w = p.pop() if isinstance(p[-1], int) else 48
    return np.array([[int(c[j:j + 2], 16) for j in (1, 3, 5)] + [255] if c else [0] * 4 for c in p], float).reshape(-1, w, 4)
print('圖', '色數', '中位亮度', '暗部%', '亮點%', '同色相連%', sep='\t')
for a in sys.argv[1:]:
    g = load(a); c = g[..., :3]; l = c @ [.3, .59, .11]; b = (g[..., 3] > 40) & (l > 28); same = tot = 0
    for A, B, M in ((c[:-1], c[1:], b[:-1] & b[1:]), (c[:, :-1], c[:, 1:], b[:, :-1] & b[:, 1:])): same += (abs(A - B).sum(2) < 4)[M].sum(); tot += M.sum()
    print(os.path.basename(a), len(np.unique(c[b], axis=0)), *(f'{v:.0f}' for v in (np.median(l[b]), (l[b] < 60).mean() * 100, (l[b] > 215).mean() * 100, same / tot * 100)), sep='\t')
