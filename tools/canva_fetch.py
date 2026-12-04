# Round 665: fetch a full-size picture made in Canva.
# The Canva connector shows only a 133x200 preview of a generated image (get-generate-image-job, get-assets). The full
# picture comes out through a design: create-design with the image as its one reference and a format of the same shape
# (a 1024x1536 portrait image: format "Pinterest Pin", 2:3), then export-design as PNG with width 1024. The export may
# hold more than one page (the generator sometimes adds a blank one); this tool downloads every URL it is given, keeps the
# page with the most drawing on it and saves it.
# Usage: python3 tools/canva_fetch.py out.png URL [URL ...] [--expect=WxH]
#   --expect=1024x1536: warn when the kept page is another shape (the design cropped the picture; pick a format of the
#   picture's own shape and export again).
# Then key it as usual, e.g. python3 tools/key_object.py out.png assets/... --max=300 --clear-enclosed
import io, sys, urllib.request
import numpy as np
from PIL import Image

def busy(im):
    a = np.asarray(im.convert('RGB').resize((128, 128))).astype(int)
    return float(a.std(axis=(0, 1)).sum())  # a blank page has almost none

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    expect = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--expect=')), None)
    if len(args) < 2:
        print(__doc__ or 'usage: canva_fetch.py out.png URL [URL ...] [--expect=WxH]'); sys.exit(2)
    out, urls = args[0], args[1:]
    pages = []
    for u in urls:
        with urllib.request.urlopen(u, timeout=60) as r:
            pages.append(Image.open(io.BytesIO(r.read())).copy())
    for i, p in enumerate(pages):
        print('page %d: %dx%d, detail %.0f' % (i + 1, p.width, p.height, busy(p)))
    best = max(pages, key=busy)
    best.save(out)
    print('kept %dx%d -> %s' % (best.width, best.height, out))
    if expect:
        w, h = (int(x) for x in expect.lower().split('x'))
        if abs(best.width / best.height - w / h) > 0.01:
            print('WARNING: expected the shape of %dx%d; the design cropped or padded the picture' % (w, h)); sys.exit(1)

if __name__ == '__main__':
    main()
