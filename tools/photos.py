import json, sys
from PIL import Image
m = json.load(open(sys.argv[1])); src, out = sys.argv[2], sys.argv[3]
for k, f in m.items():
    im = Image.open(f'{src}/{f}').convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im)
    im = bg.convert('RGB'); im.thumbnail((480, 480), Image.LANCZOS)
    c = Image.new('RGB', (max(im.size),) * 2, 'white'); c.paste(im, ((c.width - im.width) // 2, (c.height - im.height) // 2))
    c.save(f'{out}/{k}.jpg', quality=84, optimize=True)
print(len(m))
