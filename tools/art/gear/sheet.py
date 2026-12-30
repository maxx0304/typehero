"""新版裝備圖一覽（給人看）：python3 -I tools/art/gear/sheet.py [輸出.png，預設 docs/research/art/gear-now.png]
把 icon36/ 全部放大排在一起，名字取自設定單的標題。新增或改圖後重跑。"""
import glob, json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(H + '/../../..')
out = sys.argv[1] if len(sys.argv) > 1 else R + '/docs/research/art/gear-now.png'
keys = sorted((os.path.basename(p)[:-4] for p in glob.glob(H + "/icon36/*.mjs")), key=lambda k: (["turtle", "shore_c", "tide"].index(next(a for a in ("turtle", "shore_c", "tide") if k.startswith(a))) if k.startswith(("turtle", "shore_c", "tide")) else 9, k))
font = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 20); small = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 14)
C, S = 4, 7; cw, ch = 36 * S + 20, 36 * S + 74; rows = -(-len(keys) // C)
im = Image.new('RGB', (C * cw + 10, rows * ch + 10), '#2a3240'); d = ImageDraw.Draw(im)
for i, k in enumerate(keys):
    g = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{ grid }} from {json.dumps('file://' + H + '/icon36/' + k + '.mjs')}; console.log(JSON.stringify(grid()))"]))
    a = Image.new('RGBA', (36, 36)); a.putdata([(0, 0, 0, 0) if not c else (*bytes.fromhex(c[1:]), 255) for c in g])
    x, y = 10 + i % C * cw, 10 + i // C * ch; d.rectangle([x, y, x + cw - 10, y + ch - 10], fill='#5a687c')
    b = a.resize((36 * S, 36 * S), 0); im.paste(b, (x + 5, y + 5), b)
    name = open(f'{R}/docs/research/art/gear/{k}.md', encoding='utf8').readline().strip('# \n').split('（')[0]
    d.text((x + 10, y + 36 * S + 8), name, font=font, fill='white'); d.text((x + 10, y + 36 * S + 36), k, font=small, fill='#cdd6e4')
im.save(out); print(out, len(keys), '件')
