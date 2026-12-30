"""盲測圖：把我們的一件混進同類參考圖，隨機排成 A～F，答案另存，不放在同一個資料夾。
用法：python3 -I tools/art/gear/blind.py <icon36 的鍵，或我們的.png> <輸出.png> <答案.txt> <參考1.png> [參考2.png …] [--turn]
--turn：參考圖沿對角線翻轉。參考圖的劍尖朝左下、我們朝右上時用；方向會一致，光仍從左上來。
所有圖先縮到一格一點；參考圖與輸出只放暫存資料夾，不進 repo。"""
import json, os, random, subprocess, sys
from PIL import Image, ImageDraw
turn = '--turn' in sys.argv; mine, out, ans, *refs = [a for a in sys.argv[1:] if a != '--turn']; L = [mine] + random.sample(refs, min(5, len(refs))); random.shuffle(L)
def load(p):
    if p.endswith('.png'): return Image.open(p).convert('RGBA')
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon36', p + '.mjs')
    g = json.loads(subprocess.run(['node', '-e', 'import(process.argv[1]).then(m=>console.log(JSON.stringify(m.grid())))', f], capture_output=True, text=True, check=True).stdout); im = Image.new('RGBA', (36, 36))
    for i, c in enumerate(g):
        if c: im.putpixel((i % 36, i // 36), tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)) + (255,))
    return im
ims = []
for p in L:
    im = load(p); im = im.crop(im.getbbox())
    ims.append(im.transpose(Image.TRANSPOSE) if turn and p != mine else im)
z = min(11, *(400 // im.width for im in ims), *(390 // im.height for im in ims))      # 全部同一個倍率，而且都放得下；裁到的圖會變成誘餌
W = Image.new('RGB', (1290, 900), '#6a788c'); d = ImageDraw.Draw(W)
for i, im in enumerate(ims):
    b = im.resize((im.width * z, im.height * z), 0); x, y = i % 3 * 430, i // 3 * 450
    W.paste(b, (x + 215 - b.width // 2, y + 245 - b.height // 2), b); d.text((x + 12, y + 8), 'ABCDEF'[i], fill='white', font_size=30)
W.save(out); open(ans, 'w').write('ABCDEF'[L.index(mine)])
