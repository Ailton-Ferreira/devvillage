"""Converte os sprite sheets originais (4 quadros, 540x720 cada) em sheets do jogo (64x80 por quadro) e gera variações de cor."""
import colorsys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).parent
OUT = ROOT.parent / "client" / "public" / "assets" / "sprites"
FW, FH = 64, 80
CROP_Y0, CROP_H = 8, 675

def frames(src):
    im = Image.open(src).convert("RGBA")
    cell = im.width // 4
    out = Image.new("RGBA", (FW * 4, FH))
    for i in range(4):
        c = im.crop((i * cell, CROP_Y0, (i + 1) * cell, CROP_Y0 + CROP_H))
        c = c.resize((FW, FH), Image.LANCZOS)
        a = np.array(c)
        a[..., 3] = np.where(a[..., 3] > 110, 255, 0)
        out.paste(Image.fromarray(a), (i * FW, 0))
    return out

def hue_shift(img, hmin, hmax, target, smin=0.25, vmin=0.15):
    a = np.array(img).astype(np.float32) / 255.0
    rgb = a[..., :3]
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    h = np.where(m & (mx == r), ((g - b) / np.maximum(d, 1e-6)) % 6, h)
    h = np.where(m & (mx == g), (b - r) / np.maximum(d, 1e-6) + 2, h)
    h = np.where(m & (mx == b), (r - g) / np.maximum(d, 1e-6) + 4, h)
    h = h * 60
    mask = (h >= hmin) & (h <= hmax) & (s >= smin) & (mx >= vmin) & (a[..., 3] > 0)
    out = np.array(img).copy()
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys, xs):
        hh = (target + (h[y, x] - (hmin + hmax) / 2)) / 360 % 1
        cr, cg, cb = colorsys.hsv_to_rgb(hh, s[y, x], mx[y, x])
        out[y, x, :3] = [int(cr * 255), int(cg * 255), int(cb * 255)]
    return Image.fromarray(out)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    girl = frames(ROOT / "walk-girl.png")
    boy = frames(ROOT / "walk-boy.png")
    variants = {
        "girl-pink": girl,
        "girl-cyan": hue_shift(girl, 300, 359, 190),
        "girl-purple": hue_shift(girl, 300, 359, 275),
        "boy-green": boy,
        "boy-red": hue_shift(boy, 70, 170, 0),
        "boy-blue": hue_shift(boy, 70, 170, 215),
    }
    for name, img in variants.items():
        img.save(OUT / f"{name}.png")
        print("ok", name)

if __name__ == "__main__":
    main()
