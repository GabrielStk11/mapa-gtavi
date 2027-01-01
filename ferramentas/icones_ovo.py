#!/usr/bin/env python3
"""Desenha os ícones dos easter eggs nas folhas de ícones: 41 = ovo dourado, 108 = ovo roxo (tem passo a passo)."""
import pathlib
from PIL import Image, ImageDraw, ImageChops
import math
R = pathlib.Path(__file__).resolve().parent.parent / 'icones'
K = 960
def ovo(dx=0):
    pts = []
    for i in range(720):
        a = i * math.pi / 360; y = -math.cos(a)
        larg = .335 * (1 + .17 * y)
        pts.append((K * (.5 + (larg + dx) * math.sin(a)), K * (.5 + (.425 + dx) * y)))
    return pts
def desenha(topo, base, faixa, estrela):
    im = Image.new('RGBA', (K, K)); m = Image.new('L', (K, K)); ImageDraw.Draw(m).polygon(ovo(), fill=255)
    ImageDraw.Draw(im).polygon(ovo(.062), fill='#0A0A0A')
    g = Image.new('RGBA', (K, K)); gd = ImageDraw.Draw(g)
    for y in range(K):
        t = y / K; gd.line([(0, y), (K, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(topo, base)) + (255,))
    if estrela:
        p = [(K * (.5 + (.235 if i % 2 == 0 else .1) * math.sin(i * math.pi / 5)), K * (.55 - (.235 if i % 2 == 0 else .1) * math.cos(i * math.pi / 5))) for i in range(10)]
        gd.polygon(p, fill='#FFD84D'); gd.line(p + p[:2], fill='#0A0A0A', width=34, joint='curve')
    else:
        def zig(y0, h): return [(K * i / 8, K * (y0 + (h if i % 2 else 0))) for i in range(9)]
        a, b = zig(.40, .11), zig(.60, .11)
        gd.polygon(a + b[::-1], fill=faixa)
        for l in (a, b): gd.line(l, fill='#FFFFFF', width=42, joint='curve')
    br = Image.new('RGBA', (K, K)); ImageDraw.Draw(br).ellipse([K * .29, K * .16, K * .42, K * .33], fill=(255, 255, 255, 190))
    g = Image.alpha_composite(g, br.rotate(-18, center=(K * .36, K * .25)))
    im.paste(g, (0, 0), m)
    return im
A = {41: desenha((255, 226, 110), (255, 160, 30), '#FF3E8A', False), 108: desenha((190, 140, 255), (108, 60, 220), '', True)}
for nome in ('lista.png', 'mapa.png'):
    f = Image.open(R / nome).convert('RGBA'); t = f.width // 10
    for k, im in A.items():
        x, y = k % 10 * t, k // 10 * t
        f.paste((0, 0, 0, 0), (x, y, x + t, y + t)); f.paste(im.resize((t, t), Image.LANCZOS), (x, y))
    f.save(R / nome, optimize=True)
