from PIL import Image, ImageDraw
import os

out = os.path.join(os.path.dirname(__file__), '..', 'public')
os.makedirs(out, exist_ok=True)


def draw_icon(size):
    s = size
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def sc(x, y):
        return (x * s / 192, y * s / 192)

    # rounded rect background
    radius = int(s * 36 / 192)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=(15, 118, 110, 255))

    # main teal splash shape (approximation of the SVG)
    d.ellipse([sc(38, 62)[0], sc(62, 62)[1], sc(150, 140)[0], sc(140, 140)[1]], fill=(94, 234, 212, 255))
    d.ellipse([sc(70, 38)[0], sc(38, 38)[1], sc(150, 105)[0], sc(105, 105)[1]], fill=(94, 234, 212, 255))
    # carve to form a swoosh
    d.ellipse([sc(88, 72)[0], sc(72, 72)[1], sc(165, 130)[0], sc(130, 130)[1]], fill=(15, 118, 110, 255))

    # white bubbles
    cx, cy, r = sc(118, 74)[0], sc(118, 74)[1], s * 12 / 192
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 217))
    cx, cy, r = sc(86, 96)[0], sc(86, 96)[1], s * 8 / 192
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 179))
    cx, cy, r = sc(140, 100)[0], sc(100, 100)[1], s * 5 / 192
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 160))

    return img


for size in [72, 96, 128, 144, 152, 192, 384, 512]:
    img = draw_icon(size)
    path = os.path.join(out, f'icon-{size}.png')
    img.save(path, 'PNG')
    print('ok', size, path)
