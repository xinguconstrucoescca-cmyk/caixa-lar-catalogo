"""Gera public/og-simulacao.jpg (prévia do link /simulacao no WhatsApp): 1200x630 com o logo CAIXA Aqui.

Uso (Windows, precisa do Pillow):  python scripts/gerar-previa-simulacao.py public/caixa-aqui-logo.png public/og-simulacao.jpg
"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

logo_path, out_path = sys.argv[1], sys.argv[2]
W, H = 1200, 630
F = "C:/Windows/Fonts/"
fonte = lambda nome, tam: ImageFont.truetype(F + nome, tam)
negrito, semi, normal = "segoeuib.ttf", "seguisb.ttf", "segoeui.ttf"

# fundo azul CAIXA em degradê diagonal
img = Image.new("RGB", (W, H))
a, b = (0x00, 0x3F, 0x7F), (0x00, 0x66, 0xB3)
px = img.load()
for y in range(H):
    for x in range(W):
        t = (x / W + y / H) / 2
        px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

# círculos decorativos suaves
deco = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(deco)
d.ellipse((1080 - 220, 90 - 220, 1080 + 220, 90 + 220), fill=(255, 255, 255, 16))
d.ellipse((1150 - 160, 560 - 160, 1150 + 160, 560 + 160), fill=(255, 255, 255, 16))
img = Image.alpha_composite(img.convert("RGBA"), deco)

# sombra + cartão branco com o logo
sombra = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(sombra).rounded_rectangle((70, 148, 400, 478), 32, fill=(0, 0, 0, 90))
img = Image.alpha_composite(img, sombra.filter(ImageFilter.GaussianBlur(16)))
ImageDraw.Draw(img).rounded_rectangle((70, 140, 400, 470), 32, fill="white")
logo = Image.open(logo_path).convert("RGBA")
esc = min(270 / logo.width, 270 / logo.height)
logo = logo.resize((round(logo.width * esc), round(logo.height * esc)), Image.LANCZOS)
img.alpha_composite(logo, (70 + (330 - logo.width) // 2, 140 + (330 - logo.height) // 2))

d = ImageDraw.Draw(img)
X = 450
d.text((X, 178), "CORRESPONDENTE CAIXA AQUI", font=fonte(negrito, 26), fill="#FFB54A")
d.text((X, 214), "Simulação", font=fonte(negrito, 66), fill="white")
d.text((X, 288), "Habitacional", font=fonte(negrito, 66), fill="white")
d.text((X, 384), "Simule seu financiamento CAIXA em", font=fonte(normal, 29), fill=(255, 255, 255, 235))
d.text((X, 420), "poucos minutos. É rápido e gratuito.", font=fonte(normal, 29), fill=(255, 255, 255, 235))
# botão laranja
d.rounded_rectangle((X, 488, X + 300, 546), 29, fill="#F39200")
txt, f = "Simular agora  →", fonte(negrito, 26)
tw = d.textlength(txt, font=f)
d.text((X + (300 - tw) / 2, 499), txt, font=f, fill="white")
d.text((X + 330, 501), "www.ccacaixa.eco.br", font=fonte(semi, 24), fill=(255, 255, 255, 200))
# faixa laranja embaixo
d.rectangle((0, H - 14, W, H), fill="#F39200")

img.convert("RGB").save(out_path, "JPEG", quality=88, optimize=True, progressive=True)
print("ok", out_path)
