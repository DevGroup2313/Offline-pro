"""7.53: the Mac's icon from the 3D door seal (tools/icons/out/mac3d_raw.png, made by mac_seal3d.mjs).

The seal, its wax side and its shadow are set on a clear 1024 canvas at the family's size (the seal and its side fill
0.94 of the canvas's height, as Ingenium's and the Forge's seals fill theirs), centred, with the faint outer shadow
kept whole. Written: tools/icons/out/mac3d_1024.png, Inkwell-Mac/inkwell.icns (every size, from the 1024) and
Inkwell-Mac/inkwell.png (512, the image the Dock is given while Inkwell runs). Nothing on the other platforms changes.
Needs Pillow.
"""
import os
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'tools', 'icons', 'out')
SIDE, FILL = 1024, 0.94

raw = Image.open(os.path.join(OUT, 'mac3d_raw.png')).convert('RGBA')
alpha = raw.getchannel('A')
w, h = raw.size
edge = max([alpha.getpixel((x, 0)) for x in range(w)] + [alpha.getpixel((x, h - 1)) for x in range(w)]
           + [alpha.getpixel((0, y)) for y in range(h)] + [alpha.getpixel((w - 1, y)) for y in range(h)])
if edge:
    raise SystemExit('the render touches its own edge (alpha %d): the shadow would be cut; give mac_seal3d.mjs more PAD' % edge)
whole = alpha.getbbox()                                         # everything, the faintest shadow included
body = alpha.point(lambda v: 255 if v > 3 else 0).getbbox()   # what the eye sees
scale = FILL * SIDE / (body[3] - body[1])
if (whole[2] - whole[0]) * scale > SIDE or (whole[3] - whole[1]) * scale > SIDE:
    scale = min(SIDE / (whole[2] - whole[0]), SIDE / (whole[3] - whole[1]))
crop = raw.crop(whole)
seal = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)
# centre what the eye sees; the faint shadow follows it
cx = ((body[0] + body[2]) / 2 - whole[0]) * scale
cy = ((body[1] + body[3]) / 2 - whole[1]) * scale
x = round(SIDE / 2 - cx)
y = round(SIDE / 2 - cy)
x = min(max(x, 0), max(SIDE - seal.width, 0))     # kept on the canvas
y = min(max(y, 0), max(SIDE - seal.height, 0))
canvas = Image.new('RGBA', (SIDE, SIDE), (0, 0, 0, 0))
canvas.alpha_composite(seal, (x, y))
canvas.save(os.path.join(OUT, 'mac3d_1024.png'))
a = canvas.getchannel('A')
print('mac3d_1024.png', canvas.size, 'seal', a.point(lambda v: 255 if v > 3 else 0).getbbox(), 'corners', [a.getpixel(p) for p in ((0, 0), (SIDE - 1, 0), (0, SIDE - 1), (SIDE - 1, SIDE - 1))])
canvas.save(os.path.join(ROOT, 'Inkwell-Mac', 'inkwell.icns'))
print('Inkwell-Mac/inkwell.icns')
canvas.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'Inkwell-Mac', 'inkwell.png'))
print('Inkwell-Mac/inkwell.png (512)')
