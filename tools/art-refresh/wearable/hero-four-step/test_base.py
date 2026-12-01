from pathlib import Path
import tempfile,shutil,unittest
from PIL import Image
from validate_base import validate,HERE

class FlatHeroRegression(unittest.TestCase):
 def fixture(self):
  temp=tempfile.TemporaryDirectory();self.addCleanup(temp.cleanup);out=Path(temp.name)
  for name in ['hero.png','hero-beltless.png','registration.json']:shutil.copyfile(HERE/name,out/name)
  return out
 def test_delivered_pair(self):
  r=validate(HERE);self.assertEqual(r['frames'],20);self.assertEqual(r['outside_belt_pixel_changes'],0);self.assertFalse(r['runtime_integration_tested'])
 def test_reject_changed_face(self):
  out=self.fixture();im=Image.open(out/'hero.png').convert('RGBA');im.putpixel((128,55),(255,0,0,255));im.save(out/'hero.png')
  with self.assertRaisesRegex(AssertionError,'face/hair'):validate(out)
 def test_reject_change_outside_belt(self):
  out=self.fixture();im=Image.open(out/'hero-beltless.png').convert('RGBA');im.putpixel((128,100),(255,0,0,255));im.save(out/'hero-beltless.png')
  with self.assertRaisesRegex(AssertionError,'outside belt'):validate(out)
 def test_reject_wrong_foot_line(self):
  out=self.fixture()
  for name in ['hero.png','hero-beltless.png']:
   im=Image.open(out/name).convert('RGBA');im.putpixel((128,250),(80,40,20,255));im.save(out/name)
  with self.assertRaisesRegex(AssertionError,'foot line'):validate(out)
if __name__=='__main__':unittest.main()
