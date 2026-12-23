"""Finds the pen strokes in public/hero/think.webp and writes them to src/components/hero-strokes.json, for the hero's signature reveal.
Run it again if the drawing changes. Needs: pip install pillow numpy scipy scikit-image
Each stroke is [x, y, width, x, y, width, ...] in the picture's own pixels, in the order the pen draws them; the ground line comes last."""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.morphology import skeletonize

root = Path(__file__).resolve().parent.parent
ink = np.asarray(Image.open(root / 'public/hero/think.webp').convert('RGBA'))[..., 3] > 110
H, W = ink.shape
dist, skel = nd.distance_transform_edt(ink), skeletonize(ink)
pix = set(zip(*np.nonzero(skel)))
near = lambda p: [q for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and (q := (p[0] + dy, p[1] + dx)) in pix]

# 1. cut the skeleton at its junctions, and follow each piece from end to end
joint = np.zeros_like(skel)
for p in pix:
    if len(near(p)) > 2: joint[p] = True
blobs, n = nd.label(joint, np.ones((3, 3)))
centre = {i + 1: c for i, c in enumerate(nd.center_of_mass(joint, blobs, range(1, n + 1)))}
free, pieces = {p for p in pix if not joint[p]}, []
def walk(p):
    line = [p]; free.discard(p)
    while (q := next((q for q in sorted(near(line[-1]), key=lambda q: math.dist(q, line[-1])) if q in free), None)): line.append(q); free.discard(q)
    return line
ends = [p for p in free if sum(q in free for q in near(p)) < 2]
for p in sorted(ends) + sorted(free):
    if p in free: pieces.append(walk(p))
def node(p): return next((int(blobs[q]) for q in near(p) if blobs[q]), 0)
edges = []
for line in pieces:
    a, b = node(line[0]), node(line[-1])
    if len(line) == 1 and a: b = next((int(blobs[q]) for q in near(line[0]) if blobs[q] and blobs[q] != a), 0)
    if (not a or not b) and len(line) < 1.1 * dist[line[-1] if not a else line[0]] + 5 and (a or b): continue # a spur, not a stroke
    edges.append([([centre[a]] if a else []) + line + ([centre[b]] if b else []), a, b])

# 2. at each junction, join the two pieces that carry on most nearly straight
def heading(line, at_end):
    l = line[::-1] if at_end else line
    q = l[min(len(l) - 1, 16)]; d = (q[0] - l[0][0], q[1] - l[0][1]); m = math.hypot(*d) or 1
    return d[0] / m, d[1] / m
for j in centre:
    while True:
        tips = [(e, k) for e in edges for k in (1, 2) if e[k] == j]
        best = min(((sum(a * b for a, b in zip(heading(e[0], k == 2), heading(f[0], m == 2))), i, l) for i, (e, k) in enumerate(tips) for l, (f, m) in enumerate(tips) if i < l and e is not f), default=(0,))
        if best[0] > -.72: break
        (e, k), (f, m) = tips[best[1]], tips[best[2]]
        a = e if k == 2 else [e[0][::-1], e[2], e[1]]; b = f if m == 1 else [f[0][::-1], f[2], f[1]]
        edges = [x for x in edges if x is not e and x is not f] + [[a[0] + b[0][1:], a[1], b[2]]]

# 3. thin the points out, and note how wide the pen is at each
def thin(line):
    pts = nd.gaussian_filter1d(np.array(line, float), 2, axis=0, mode='nearest') if len(line) > 8 else np.array(line, float)
    keep = list(range(0, len(pts), 7)); keep += [len(pts) - 1] if keep[-1] != len(pts) - 1 else []
    r = [dist[tuple(np.clip(np.round(p).astype(int), 0, (H - 1, W - 1)))] for p in pts]
    return [(round(float(pts[i][1])), round(float(pts[i][0])), round(2 * max(r[max(0, i - 6):i + 7]) + 6)) for i in keep]
strokes = [thin(e[0]) for e in edges]
size = lambda s: sum(math.dist(a[:2], b[:2]) for a, b in zip(s, s[1:]))

# 4. the pen starts at the hair and always goes to the nearest stroke; the ground line is kept for the end
def tip(s, x, y): return min(math.dist(s[0][:2], (x, y)), math.dist(s[-1][:2], (x, y)))
ground = min(strokes, key=lambda s: tip(s, 0, H)); rest = [s for s in strokes if s is not ground]
order, at = [], (0, H * .5)
while rest:
    s = min(rest, key=lambda s: tip(s, *at) + s[0][0] * .6 - min(size(s), 300) * .1); rest.remove(s)
    if math.dist(s[-1][:2], at) < math.dist(s[0][:2], at): s = s[::-1]
    order.append(s); at = s[-1][:2]
order.append(ground if ground[0][0] < ground[-1][0] else ground[::-1])
(root / 'src/components/hero-strokes.json').write_text(json.dumps([[v for p in s for v in p] for s in order], separators=(',', ':')))

# check: the strokes must cover the ink
c = Image.new('L', (W, H)); d = ImageDraw.Draw(c)
for s in order:
    for a, b in zip(s, s[1:] or s): d.line([a[:2], b[:2]], 255, max(a[2], b[2]))
    for x, y, w in s: d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], 255)
cover = (np.asarray(c) > 0)[ink].mean()
print(len(order), 'strokes,', round(sum(map(size, order))), 'px long, ground line', round(size(order[-1])), 'px, cover', round(cover * 100, 2), '% of the ink')
if len(sys.argv) > 1: # a coloured map of the strokes, for looking at
    m = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(m)
    for i, s in enumerate(order): d.line([p[:2] for p in s], (0, 0, 0) if s is order[-1] else tuple(np.random.default_rng(i).integers(0, 200, 3).tolist()), 5); d.text(s[0][:2], str(i), 'red')
    m.save(sys.argv[1])
assert cover > .985
