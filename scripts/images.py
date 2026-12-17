#!/usr/bin/env python3
"""Make the web images for every project in data/projects.json.

    python scripts/images.py            # only what is missing
    python scripts/images.py --force    # rebuild everything

For each project cover in assets/img/projects/ this writes:
    assets/img/projects/webp/<stem>-600.webp    600px wide
    assets/img/projects/webp/<stem>-1200.webp   1200px wide
    assets/img/og/<slug>.jpg                    1200x630 share image, cropped from the top

Needs Pillow (pip install pillow). No other dependency.
"""
import json
import os
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit('Pillow is not installed: pip install pillow')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORCE = '--force' in sys.argv

with open(os.path.join(ROOT, 'data/projects.json'), encoding='utf-8') as fh:
    projects = json.load(fh)

os.makedirs(os.path.join(ROOT, 'assets/img/projects/webp'), exist_ok=True)
os.makedirs(os.path.join(ROOT, 'assets/img/og'), exist_ok=True)


def save(img, path, **kw):
    if os.path.exists(path) and not FORCE:
        print('  keep', os.path.relpath(path, ROOT))
        return
    img.save(path, **kw)
    print('  write', os.path.relpath(path, ROOT), f'{os.path.getsize(path) // 1024} KB')


def scaled(img, width):
    if img.width <= width:
        return img.copy()
    height = round(img.height * width / img.width)
    return img.resize((width, height), Image.LANCZOS)


for project in projects:
    if project.get('status') != 'published':
        continue
    for image in project['images']:
        src = os.path.join(ROOT, 'assets/img/projects', image['file'])
        if not os.path.exists(src):
            sys.exit(f'missing source image {src}')
        stem = os.path.splitext(os.path.basename(image['file']))[0]
        print(project['slug'], image['file'])
        with Image.open(src) as im:
            im = im.convert('RGB')
            for width in (600, 1200):
                out = os.path.join(ROOT, f'assets/img/projects/webp/{stem}-{width}.webp')
                save(scaled(im, width), out, format='WEBP', quality=82, method=6)

        # the share image: 1200x630, cropped from the top so the dashboard header shows
        og = os.path.join(ROOT, f'assets/img/og/{project["slug"]}.jpg')
        if os.path.exists(og) and not FORCE:
            print('  keep', os.path.relpath(og, ROOT))
            continue
        with Image.open(src) as im:
            im = im.convert('RGB')
            target = (1200, 630)
            cover = max(target[0] / im.width, target[1] / im.height)
            resized = im.resize((round(im.width * cover), round(im.height * cover)), Image.LANCZOS)
            left = (resized.width - target[0]) // 2
            box = (left, 0, left + target[0], target[1])
            resized.crop(box).save(og, format='JPEG', quality=86, optimize=True)
        print('  write', os.path.relpath(og, ROOT), f'{os.path.getsize(og) // 1024} KB')

print('done')
