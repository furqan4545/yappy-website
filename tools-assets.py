"""Blender's pictures of the toy -> what the page loads. python tools-assets.py <folder of renders> <voice.wav>
Run again after choosing another toy: same names, same places."""
import sys, os, json, wave, math, array
from PIL import Image, ImageChops, ImageFilter
SRC, VOICE = sys.argv[1], sys.argv[2]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public', 'toy'); os.makedirs(OUT, exist_ok=True)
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
have = lambda n: os.path.exists(os.path.join(SRC, n + '.png'))
meta = json.load(open(os.path.join(SRC, 'hero.json')))
# The talking toy: one whole picture, and only the face again for the other mouths.
faces = [load(f'hero{i}') for i in range(6)]; base = faces[2]; box = None
for f in faces:
    d = ImageChops.difference(f.convert('RGB'), base.convert('RGB')).convert('L').filter(ImageFilter.GaussianBlur(3)).point(lambda v: 255 if v > 26 else 0).getbbox()
    if d: box = d if not box else (min(box[0], d[0]), min(box[1], d[1]), max(box[2], d[2]), max(box[3], d[3]))
p = 26; box = (max(0, box[0] - p), max(0, box[1] - p), box[2] + p, box[3] + p); W, H = base.size; print('face', box, 'of', base.size)
soft = Image.new('L', (box[2] - box[0], box[3] - box[1]), 0); soft.paste(255, (12, 12, soft.width - 12, soft.height - 12)); soft = soft.filter(ImageFilter.GaussianBlur(5))
for w, s in ((1560, ''), (860, '-s')):
    save(at(base, w), 'hero' + s)
    for i, f in enumerate(faces):
        c = f.crop(box); c.putalpha(ImageChops.multiply(c.getchannel('A'), soft)); save(at(c, round(c.width * w / W)), f'face{i}{s}', 84)
json.dump(dict(ratio=W / H, screen=meta, face=dict(left=box[0] / W, top=box[1] / H, width=(box[2] - box[0]) / W, height=(box[3] - box[1]) / H)), open(os.path.join(os.path.dirname(OUT), '..', 'src', 'hero.json'), 'w'), indent=1)
for i in range(25): t = load(f'turn{i}'); save(at(t, 900), f'turn{i}', 78); save(at(t, 560), f'turn{i}-s', 76)
for i in range(7): save(at(load(f'wave{i}'), 900), f'wave{i}', 80)
save(at(Image.open(os.path.join(SRC, 'peek.png')).convert('RGBA'), 800), 'peek', 84)
n = Image.open(os.path.join(SRC, 'sleep.png')).convert('RGB'); n.save(os.path.join(OUT, 'sleep.webp'), quality=82, method=6); at(n, 1500).save(os.path.join(OUT, 'sleep-s.webp'), quality=80, method=6)
# How open the mouth is, 20 times a second, from how loud the voice is.
f = wave.open(VOICE); r, ch = f.getframerate(), f.getnchannels(); d = array.array('h', f.readframes(f.getnframes()))[::ch]; k = r // 20
lv = [math.sqrt(sum(x * x for x in d[i:i + k:4]) / (k / 4)) for i in range(0, len(d) - k, k)]; top = sorted(lv)[int(len(lv) * .93)]
mouth = ''.join(str(0 if v < top * .09 else 1 if v < top * .34 else 2 if v < top * .62 else 3 if v < top * .92 else 4) for v in lv)
open(os.path.join(os.path.dirname(OUT), '..', 'src', 'mouth.ts'), 'w').write(f"/** The mouth for the hot dog film, 20 a second: 0 shut, 4 wide open. */\nexport const MOUTH = '{mouth}'\n"); print(len(mouth) / 20, 's of mouth', {c: mouth.count(c) for c in '01234'})
print(sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)) // 1024, 'KB in all')
