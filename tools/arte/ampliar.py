"""Amplia a pintura de Grünwald e os rostos das conversas com Real-ESRGAN.

A pintura original (docs/arte/novos-mapas/village.png, 1672 × 941) continua sendo a
referência das coordenadas e da colisão. Este script grava village-hd.jpg com o dobro
da resolução, que o art:prepare copia para o cenário, e os retratos em
motor/assets/new-world/portrait/ a partir dos recortes em tamanho original que o
art:prepare deixa em local-artifacts/retratos-fonte/.

Uso (Python 3.10+):
  pip install spandrel pillow numpy
  baixe RealESRGAN_x4plus.pth e RealESRGAN_x4plus_anime_6B.pth em
  https://github.com/xinntao/Real-ESRGAN/releases e informe a pasta em MODELOS
  npm --prefix motor run art:prepare     # gera os recortes dos personagens
  MODELOS=/caminho python tools/arte/ampliar.py
  npm --prefix motor run art:prepare     # copia a pintura ampliada para o jogo

O modelo geral (x4plus) preserva a textura da pintura; o modelo de anime limpa melhor
os rostos. A saída é reduzida com Lanczos para o tamanho final.
"""
import os, sys, time
from pathlib import Path
import numpy as np
import torch
from PIL import Image
from spandrel import ModelLoader

root = Path(__file__).resolve().parents[2]
models = Path(os.environ.get("MODELOS", "/tmp"))
torch.set_num_threads(max(1, os.cpu_count() or 1))

PORTRAITS = ["konrad-down", "nicasia-down", "beatrice-down", "signe-down", "mathilde-down",
             "rikard-down", "brunna", "elsbeth", "gerda", "otto", "worker", "carrier",
             "clerk", "noble", "guard"]
PORTRAIT_SIZE = (360, 420)   # o quadro do diálogo tem 120 × 140 pontos, até 3 px por ponto


def load(name):
    return ModelLoader().load_from_file(str(models / name)).eval()


def enlarge(model, image, tile=192, pad=12):
    rgb = np.asarray(image.convert("RGB")).astype(np.float32) / 255
    h, w = rgb.shape[:2]
    s = model.scale
    out = np.zeros((h * s, w * s, 3), np.float32)
    with torch.no_grad():
        for y in range(0, h, tile):
            for x in range(0, w, tile):
                y0, x0 = max(0, y - pad), max(0, x - pad)
                y1, x1 = min(h, y + tile + pad), min(w, x + tile + pad)
                part = torch.from_numpy(rgb[y0:y1, x0:x1]).permute(2, 0, 1)[None]
                r = model(part)[0].permute(1, 2, 0).clamp(0, 1).numpy()
                oy, ox = (y - y0) * s, (x - x0) * s
                th, tw = min(tile, h - y) * s, min(tile, w - x) * s
                out[y * s:y * s + th, x * s:x * s + tw] = r[oy:oy + th, ox:ox + tw]
    result = Image.fromarray((out * 255 + .5).astype(np.uint8))
    if image.mode == "RGBA":
        result = result.convert("RGBA")
        result.putalpha(image.getchannel("A").resize(result.size, Image.LANCZOS))
    return result


def painting():
    src = root / "docs/arte/novos-mapas/village.png"
    image = Image.open(src)
    big = enlarge(load("RealESRGAN_x4plus.pth"), image)
    big = big.resize((image.width * 2, image.height * 2), Image.LANCZOS)
    big.convert("RGB").save(root / "docs/arte/novos-mapas/village-hd.jpg", quality=95, subsampling=0)
    print("village-hd.jpg", big.size)


def portraits():
    model = load("RealESRGAN_x4plus_anime_6B.pth")
    sources = root / "local-artifacts/retratos-fonte"
    target = root / "motor/assets/new-world/portrait"
    target.mkdir(parents=True, exist_ok=True)
    pw, ph = PORTRAIT_SIZE
    for name in PORTRAITS:
        figure = Image.open(sources / f"{name}.png").convert("RGBA")
        alpha = np.asarray(figure.getchannel("A")) > 128
        rows = np.nonzero(alpha.any(1))[0]
        top, height = rows[0], rows[-1] - rows[0] + 1
        crop_h = int(height * .42)
        head = np.nonzero(alpha[top:top + int(height * .2)].any(0))[0]
        cx = (head[0] + head[-1]) / 2
        crop_w = crop_h * pw / ph
        box = (int(cx - crop_w / 2), max(0, top - int(height * .02)), int(cx + crop_w / 2), top + crop_h)
        # Opaque on the dialogue colour: enlarging over transparency leaves a dark fringe.
        crop = figure.crop(box)
        backdrop = Image.new("RGBA", crop.size, (31, 52, 52, 255))
        backdrop.alpha_composite(crop)
        face = enlarge(model, backdrop.convert("RGB"))
        face.resize(PORTRAIT_SIZE, Image.LANCZOS).save(target / f"{name}.png", optimize=True)
        print("retrato", name)


if __name__ == "__main__":
    start = time.time()
    if "--so-retratos" not in sys.argv:
        painting()
    portraits()
    print(f"{time.time() - start:.0f} s")
