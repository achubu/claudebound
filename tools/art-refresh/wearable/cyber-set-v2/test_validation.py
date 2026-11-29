"""Checks that actual seam/identity regressions are rejected, not just the happy path."""
from pathlib import Path
import shutil,tempfile,unittest
from PIL import Image
import numpy as np
from validate import validate,HERE

class Regressions(unittest.TestCase):
    def fixture(self):
        t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup)
        dest=Path(t.name)/'fitted';shutil.copytree(HERE/'fitted',dest)
        return dest
    def test_rejects_single_uncovered_boot_pixel(self):
        p=self.fixture();domain=np.array(Image.open(p/'boots-coverage.png'))>0
        y,x=np.argwhere(domain)[100];im=Image.open(p/'boots/overlay.png').convert('RGBA');im.putpixel((int(x),int(y)),(0,0,0,0));im.save(p/'boots/overlay.png')
        with self.assertRaisesRegex(AssertionError,'underlayer leak'):validate(p,write=False)
    def test_rejects_shirt_over_original_face(self):
        p=self.fixture();im=Image.open(p/'shirt/overlay.png').convert('RGBA');im.putpixel((128,55),(255,0,0,255));im.save(p/'shirt/overlay.png')
        with self.assertRaisesRegex(AssertionError,'face or neck painted'):validate(p,write=False)
    def test_rejects_glove_on_distal_finger(self):
        p=self.fixture();hands=np.array(Image.open(HERE.parent/'layered-master/assembled-base/layers/hands.png'))[:,:,3]>128;domain=np.array(Image.open(p/'glove-domain.png'))>0
        y,x=np.argwhere(hands&~domain)[20];im=Image.open(p/'gloves/overlay.png').convert('RGBA');im.putpixel((int(x),int(y)),(255,0,0,255));im.save(p/'gloves/overlay.png')
        with self.assertRaisesRegex(AssertionError,'finger/hand foreground painted'):validate(p,write=False)

if __name__=='__main__':unittest.main()
