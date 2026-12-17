"""Generate PWA icons for Jurnal Trading (no external deps beyond Pillow)."""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")
os.makedirs(OUT, exist_ok=True)

BG = (16, 20, 24, 255)
LINE = (87, 195, 155, 255)
DIM = (42, 49, 56, 255)


def make(size, maskable=False):
    S = 1024
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    radius = int(S * 0.22) if not maskable else 0
    d.rounded_rectangle([0, 0, S, S], radius=radius, fill=BG)

    # safe area: maskable icons keep content inside the middle 80%
    pad = int(S * 0.30) if maskable else int(S * 0.24)
    w = S - 2 * pad
    base_y = S - pad
    top_y = pad + int(w * 0.30)

    # baseline
    d.line([(pad, base_y), (S - pad, base_y)], fill=DIM, width=max(4, int(S * 0.012)))

    pts = [
        (pad, base_y - int(w * 0.16)),
        (pad + int(w * 0.26), base_y - int(w * 0.34)),
        (pad + int(w * 0.50), base_y - int(w * 0.26)),
        (pad + int(w * 0.78), base_y - int(w * 0.62)),
        (S - pad, base_y - int(w * 0.84)),
    ]
    lw = max(6, int(S * 0.052))
    d.line(pts, fill=LINE, width=lw, joint="curve")

    # end dot
    cx, cy = pts[-1]
    r = int(S * 0.052)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=LINE)

    return img.resize((size, size), Image.LANCZOS)


make(192).save(os.path.join(OUT, "icon-192.png"))
make(512).save(os.path.join(OUT, "icon-512.png"))
make(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))
make(180).save(os.path.join(OUT, "apple-touch-icon.png"))
print("icons written to", OUT)
