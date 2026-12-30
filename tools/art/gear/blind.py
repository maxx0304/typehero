"""盲測圖：把我們的一件混進同類參考圖，隨機排成 A～F，答案另存，不放在同一個資料夾。
用法：python3 -I tools/art/gear/blind.py <我們的.png> <輸出.png> <答案.txt> <參考1.png> [參考2.png …]
所有圖先縮到一格一點；參考圖與輸出只放暫存資料夾，不進 repo。"""
import random, sys
from PIL import Image, ImageDraw
mine, out, ans, *refs = sys.argv[1:]; L = [mine] + random.sample(refs, min(5, len(refs))); random.shuffle(L)
W = Image.new('RGB', (1290, 900), '#6a788c'); d = ImageDraw.Draw(W)
for i, p in enumerate(L):
    im = Image.open(p).convert('RGBA'); im = im.crop(im.getbbox()); b = im.resize((im.width * 11, im.height * 11), 0); x, y = i % 3 * 430, i // 3 * 450
    W.paste(b, (x + 215 - b.width // 2, y + 240 - b.height // 2), b); d.text((x + 12, y + 8), 'ABCDEF'[i], fill='white', font_size=30)
W.save(out); open(ans, 'w').write('ABCDEF'[L.index(mine)])
