#!/usr/bin/env python3
"""Genera miniaturas de solo lectura para Album. No modifica las fotos originales."""
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'content')
OUT = os.path.join(ROOT, 'thumbs')
EXTS = ('.jpg', '.jpeg', '.png', '.gif', '.webp')
MAX_SIDE = 420
QUALITY = 72
WORKERS = 8

def files():
    for base, dirs, names in os.walk(SRC):
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != '_duplicados']
        for name in names:
            if name.lower().endswith(EXTS) and not name.startswith('.'):
                src = os.path.join(base, name)
                rel = os.path.relpath(src, SRC)
                dst = os.path.join(OUT, os.path.splitext(rel)[0] + '.jpg')
                yield src, dst

def one(item):
    src, dst = item
    try:
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            return 'skip'
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with Image.open(src) as im:
            im.draft('RGB', (MAX_SIDE, MAX_SIDE))
            im = ImageOps.exif_transpose(im)
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
            if im.mode in ('RGBA', 'LA', 'P'):
                bg = Image.new('RGB', im.size, (245, 238, 222))
                rgba = im.convert('RGBA')
                bg.paste(rgba, mask=rgba.split()[-1])
                im = bg
            else:
                im = im.convert('RGB')
            im.save(dst, 'JPEG', quality=QUALITY, optimize=True, progressive=True)
        return 'ok'
    except Exception as e:
        return 'error:' + str(e)

def main():
    os.makedirs(OUT, exist_ok=True)
    all_files = list(files())
    total = len(all_files)
    print(f'thumbnails: {total} candidates', flush=True)
    started = time.time()
    counts = {'ok': 0, 'skip': 0, 'error': 0}
    errors = []
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = {pool.submit(one, item): item for item in all_files}
        for n, fut in enumerate(as_completed(futures), 1):
            result = fut.result()
            kind = result.split(':', 1)[0]
            counts[kind] = counts.get(kind, 0) + 1
            if kind == 'error' and len(errors) < 20:
                errors.append((futures[fut][0], result))
            if n % 250 == 0 or n == total:
                elapsed = time.time() - started
                print(f'{n}/{total} ok={counts["ok"]} skip={counts["skip"]} error={counts["error"]} {elapsed:.1f}s', flush=True)
    print('done', counts, 'elapsed', round(time.time() - started, 1), flush=True)
    for src, err in errors:
        print('ERROR', src, err, flush=True)

if __name__ == '__main__':
    main()
