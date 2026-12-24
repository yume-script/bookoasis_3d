#!/usr/bin/env python3
"""'CEX 다방' 그림을 만든다: 강 분수대 글자 web/lib3d/cex.webp (2048×1440), 도서관 앞 세로 현수막 cex-banner.webp (576×2016)

쓰는 법: python3 tools/build_cex.py Jua-Regular.ttf   (Pillow 필요)
글꼴: Jua (SIL Open Font License 1.1) https://github.com/google/fonts/tree/main/ofl/jua
고치면 app.js의 cex.webp?v=, cex-banner.webp?v= 번호를 올린다.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

NAVY, PEACH, GOLD, CREAM = (24, 30, 58), (226, 160, 98), (240, 170, 40), (248, 238, 212)
W = 2048


def font(n):
    return ImageFont.truetype(sys.argv[1], n)


def fit(text, width, top):
    n = top
    while font(n).getlength(text) > width:
        n -= 2
    return font(n)


out = Image.new("RGBA", (W, 1440), (255, 255, 255, 0))
# 간판 바탕: 큰 글자의 그림자 + 작은 글 두 줄 (0~720)
d = ImageDraw.Draw(out)
d.rectangle([0, 0, W, 719], fill=CREAM)
d.rounded_rectangle([22, 22, W - 22, 697], 60, outline=NAVY, width=10)
big = fit("CEX 다방", 1500, 460)
d.text((W // 2 + 14, 226 + 14), "CEX 다방", font=big, fill=PEACH, anchor="mm", stroke_width=12, stroke_fill=PEACH)
f = fit("Creative Engineering & eXperiment", 1640, 130)
x = (W - f.getlength("Creative Engineering & eXperiment")) / 2
for ch, hot in [("C", 1), ("reative ", 0), ("E", 1), ("ngineering & e", 0), ("X", 1), ("periment", 0)]:
    d.text((x, 498), ch, font=f, fill=GOLD if hot else NAVY, anchor="lm", stroke_width=3, stroke_fill=NAVY if hot else NAVY)
    x += f.getlength(ch)
d.text((W // 2, 616), "겉으로는 스페샬~! 하게, 실체는 싼티복덕방", font=fit("겉으로는 스페샬~! 하게, 실체는 싼티복덕방", 1560, 90), fill=NAVY, anchor="mm")


def glyph(box, text, size, stroke, rgb=(255, 255, 255)):   # 흰 글자는 꼭짓점 색으로 물들인다
    m = Image.new("L", (box[2], box[3]), 0)
    ImageDraw.Draw(m).text((box[2] // 2, box[3] // 2), text, font=size, fill=255, anchor="mm", stroke_width=stroke, stroke_fill=255)
    im = Image.new("RGBA", m.size, rgb + (0,))
    im.putalpha(m)
    out.paste(im, (box[0], box[1]))


glyph((0, 720, W, 400), "CEX 다방", big, 12, NAVY)   # 간판의 226 높이에 맞춰 겹친다
for i, t in enumerate(["</>", "{ }", "101", "CEX"]):
    glyph((i * 512, 1120, 512, 320), t, fit(t, 430, 260), 8)
web = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "lib3d")
out.save(os.path.join(web, "cex.webp"), quality=88, alpha_quality=95, exact=True, method=6)

# 세로 현수막: 왼쪽 줄부터 위에서 아래로 읽는다
BW, BH = 576, 2016
b = Image.new("RGB", (BW, BH), CREAM)
d = ImageDraw.Draw(b)
d.rectangle([0, 0, BW, 250], fill=NAVY)
d.text((BW // 2, 132), "CEX 다방", font=fit("CEX 다방", 470, 170), fill=CREAM, anchor="mm")
d.rectangle([0, 250, BW, 268], fill=PEACH)
d.rectangle([0, BH - 60, BW, BH], fill=NAVY)
d.rectangle([0, BH - 78, BW, BH - 60], fill=PEACH)


def column(cx, y, text, size, step):
    for ch in text:
        if ch == " ":
            y += step * 0.45
            continue
        t = Image.new("L", (size * 2, size * 2), 0)
        ImageDraw.Draw(t).text((size, size), ch, font=font(size), fill=255, anchor="mm", stroke_width=3, stroke_fill=255)
        if ch == "~":
            t = t.rotate(-90)
        b.paste(NAVY, (int(cx - size), int(y + step / 2 - size)), t)
        y += step


column(166, 318, "겉으로는 스페샬~!하게", 150, 140)
column(410, 470, "실체는 싼티 복덕방", 160, 152)
b.save(os.path.join(web, "cex-banner.webp"), quality=86, method=6)
print([os.path.getsize(os.path.join(web, n)) for n in ("cex.webp", "cex-banner.webp")], "bytes")
