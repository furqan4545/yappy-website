"""Blender's pictures of the toy -> what the page loads. python tools-assets.py <folder of renders>
Run again after choosing another toy: same names, same places."""
import sys, os, json
import numpy as np
from PIL import Image, ImageChops, ImageFilter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public', 'toy'); os.makedirs(OUT, exist_ok=True)
def load(n): return fade(Image.open(os.path.join(SRC, n + '.png')).convert('RGBA'))
def fade(im):
    """The shadow on the floor runs out softly instead of stopping at the picture's edge. The toy itself is left alone."""
    w, h = im.size; r, g, b, a = im.split(); dark = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v < 14 else 0).filter(ImageFilter.GaussianBlur(1))
    m = Image.new('L', (w, h), 255); px = m.load(); ex, ey = w * .2, h * .09
    col = [min(1, x / ex, (w - 1 - x) / ex) for x in range(w)]; row = [min(1, (h - 1 - y) / ey) for y in range(h)]; s = lambda v: v * v * (3 - 2 * v)
    X = Image.new('L', (w, 1)); X.putdata([round(255 * s(v)) for v in col]); Y = Image.new('L', (1, h)); Y.putdata([round(255 * s(v)) for v in row])
    soft = ImageChops.multiply(X.resize((w, h)), Y.resize((w, h))); a2 = Image.composite(ImageChops.multiply(a, soft), a, dark); return Image.merge('RGBA', (r, g, b, a2))
def save(im, name, q=82): im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6, alpha_quality=88)
def at(im, w): return im if im.width == w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def premul(im): r, g, b, a = im.split(); return [ImageChops.multiply(c, a) for c in (r, g, b)] + [a]
def blend(a, b, m):
    """b where m is white, a elsewhere, right at see-through edges too."""
    A, B = premul(a), premul(b); c = [Image.composite(y, x, m) for x, y in zip(A, B)]; im = np.asarray(Image.merge('RGBA', c)).astype(np.float32); al = np.maximum(im[..., 3:], 1)
    im[..., :3] = np.minimum(255, im[..., :3] * 255 / al); return Image.fromarray(im.round().astype(np.uint8), 'RGBA')
def waving(name, n=13, rest=4):
    """One whole picture and the arm in n small ones side by side, which join it without a seam."""
    f = [load(f'{name}{i}') for i in range(n)]; base = f[rest]; W, H = base.size
    # Only the arm: every picture has its own fur, so whatever else is in here would shimmer.
    z = (.02, .26, .245, .61) if name == 'hi' else (.655, .265, .925, .625); box = (round(W * z[0]), round(H * z[1]), round(W * z[2]), round(H * z[3])); print(name, 'arm', box, 'of', (W, H))
    soft = Image.new('L', (W, H), 0); q = round(W * .009); soft.paste(255, (0 if box[0] == 0 else box[0] + q, box[1] + q, W if box[2] == W else box[2] - q, box[3] - q)); soft = soft.filter(ImageFilter.GaussianBlur(q / 2.4))
    f = [blend(base, x, soft) for x in f]; fx, fy, fw, fh = box[0] / W, box[1] / H, (box[2] - box[0]) / W, (box[3] - box[1]) / H
    for w, k in ((W, ''), (860, '-s')):
        g = [at(x, w) for x in f]; h = g[0].height; x0, y0, cw, ch = round(fx * w), round(fy * h), round(fw * w), round(fh * h); strip = Image.new('RGBA', (cw * n, ch), (0, 0, 0, 0))
        for i, x in enumerate(g): strip.paste(x.crop((x0, y0, x0 + cw, y0 + ch)), (cw * i, 0))
        save(g[rest], name + k, 84); save(strip, f'{name}-arm{k}', 84)
    return dict(ratio=round(W / H, 5), frames=n, rest=rest, arm=dict(x=fx, y=fy, w=fw, h=fh))
toy = dict(hi=waving('hi'), ciao=waving('ciao')); toy['hi']['screen'] = json.load(open(os.path.join(SRC, 'hero.json'))); json.dump(toy, open(os.path.join(os.path.dirname(OUT), '..', 'src', 'toy.json'), 'w'), indent=1)
have = lambda n: os.path.exists(os.path.join(SRC, n + '.png'))
if have('turn24'):
    for i in range(25): t = load(f'turn{i}'); save(at(t, 900), f'turn{i}', 78); save(at(t, 560), f'turn{i}-s', 76)
if have('peek'): save(at(Image.open(os.path.join(SRC, 'peek.png')).convert('RGBA'), 800), 'peek', 84)
if have('sleep'): n = Image.open(os.path.join(SRC, 'sleep.png')).convert('RGB'); n.save(os.path.join(OUT, 'sleep.webp'), quality=82, method=6); at(n, 1500).save(os.path.join(OUT, 'sleep-s.webp'), quality=80, method=6)
print(sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)) // 1024, 'KB in all')
