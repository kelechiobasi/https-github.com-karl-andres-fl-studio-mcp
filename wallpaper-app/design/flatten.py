"""Store/iOS rules: these images must have no alpha channel. Usage: python3 design/flatten.py <appDir>"""
import sys, os
from PIL import Image
app = sys.argv[1]
for f in ['assets/icon.png', 'assets/favicon.png', 'store/play-icon-512.png',
          'assets/android-icon-background.png', 'store/feature-graphic-1024x500.png']:
    p = os.path.join(app, f)
    im = Image.open(p)
    if im.mode != 'RGB':
        im.convert('RGB').save(p)
    print(f, Image.open(p).size, Image.open(p).mode)
