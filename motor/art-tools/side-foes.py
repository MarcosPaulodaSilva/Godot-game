"""Lobo e cão sombrio de perfil (0.10.94).

Os originais vieram do SpriteCook (gpt-image-2, qualidade low, 2 créditos cada) a partir da
vista de frente de cada um, e ficam em docs/arte/originais/*-side-spritecook.png. Este script só
recorta a figura, deixa uma margem e grava no tamanho dos atores (olhando para a direita; o jogo
espelha para a esquerda).

Uso: python3 motor/art-tools/side-foes.py
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2]
source = root / "docs/arte/originais"
target = root / "motor/assets/new-world/actor"
height = 120

for name in ("wolf", "hound"):
    image = Image.open(source / f"{name}-side-spritecook.png").convert("RGBA")
    alpha = image.getchannel("A").point(lambda a: 255 if a > 24 else 0)
    image = image.crop(alpha.getbbox())
    pad = round(image.height * .04)
    framed = Image.new("RGBA", (image.width + pad * 2, image.height + pad), (0, 0, 0, 0))
    framed.paste(image, (pad, pad))
    width = round(framed.width * height / framed.height)
    framed.resize((width, height), Image.LANCZOS).save(target / f"{name}-side.png", optimize=True)
    print(name, width, height)
