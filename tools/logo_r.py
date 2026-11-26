"""Acrescenta o "r" ao letreiro BemEsta -> BemEstar, na geometria e no brilho do próprio logo.

Uso: python logo_r.py <logo_original.png> <pasta_img_do_site>
Medidas tiradas do "a" do logo: altura-x 106 px (y 687 a 793), traço ~25 px, inclinação ~12 graus, verde (106,250,114).
"""
import math
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out_dir = sys.argv[1], sys.argv[2]
logo = Image.open(src).convert('RGBA')
S = 4                      # supersample
XH, BASE, STROKE = 106, 793, 25
SLANT = math.tan(math.radians(12))
X0 = 1190                  # início do "r" (fim do "a" em ~1176 + espaço igual ao do "t"->"a")
GREEN = (106, 250, 114)

# desenho reto (sem inclinação) num quadro local de 90 x 106, em supersample
w, h = 92 * S, XH * S
glyph = Image.new('L', (w, h), 0)
d = ImageDraw.Draw(glyph)
sw = STROKE * S
d.rounded_rectangle([0, 0, sw, h], radius=9 * S, fill=255)          # haste
# ombro: arco grosso saindo da haste e indo para a direita
cx, cy, rx, ry = sw + 30 * S, 52 * S, 44 * S, 52 * S
d.arc([cx - rx, cy - ry, cx + rx, cy + ry], start=180, end=292, fill=255, width=sw - 2 * S)
# ponta do braço arredondada
tip_ang = math.radians(292)
tx, ty = cx + (rx - (sw - 2 * S) / 2) * math.cos(tip_ang), cy + (ry - (sw - 2 * S) / 2) * math.sin(tip_ang)
r = (sw - 2 * S) / 2
d.ellipse([tx - r, ty - r, tx + r, ty + r], fill=255)
# inclinação ainda em supersample (borda lisa), depois reduz
pad = int(h * SLANT) + 2 * S
slanted = glyph.transform((w + pad, h), Image.AFFINE, (1, SLANT, -h * SLANT, 0, 1, 0), resample=Image.BICUBIC)
slanted = slanted.resize(((w + pad) // S, h // S), Image.LANCZOS)

mask = Image.new('L', logo.size, 0)
mask.paste(slanted, (X0, BASE - XH))
fill = Image.new('RGBA', logo.size, GREEN + (0,))
fill.putalpha(mask)
glow1 = Image.new('RGBA', logo.size, (90, 255, 110, 0)); glow1.putalpha(mask.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .5)))
glow2 = Image.new('RGBA', logo.size, (70, 240, 100, 0)); glow2.putalpha(mask.filter(ImageFilter.GaussianBlur(42)).point(lambda v: int(v * .32)))
out = logo.copy()
for layer in (glow2, glow1, fill):
    out.alpha_composite(layer)

# recorte final: centraliza entre a cruz (centro ~768) e o novo letreiro (centro ~(372+1282)/2)
center = (768 + (372 + 1282) / 2) / 2
half = 520
full = out.crop((int(center - half), 100, int(center + half), 900))
full.thumbnail((760, 760))
full.save(out_dir + '/logo-bemestar.png', optimize=True)
print('ok', full.size, 'centro', center)
