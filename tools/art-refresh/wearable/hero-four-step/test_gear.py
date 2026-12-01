from pathlib import Path
import shutil,tempfile,unittest
import numpy as np
from PIL import Image
from validate_gear import validate,HERE

class GearRegression(unittest.TestCase):
 def fixture(self):
  temp=tempfile.TemporaryDirectory();self.addCleanup(temp.cleanup);out=Path(temp.name)/'gear';shutil.copytree(HERE/'gear',out);return out
 def test_delivered_outfit(self):
  r=validate(HERE/'gear');self.assertEqual(r['combination_pose_checks'],1280);self.assertEqual(len(r['looks']),11)
 def test_reject_device_overpaint(self):
  out=self.fixture();m=np.array(Image.open(out/'protected-domain.png'));y,x=np.argwhere(m>0)[0];im=Image.open(out/'belt/overlay.png');im.putpixel((int(x),int(y)),(0,255,255,255));im.save(out/'belt/overlay.png')
  with self.assertRaisesRegex(AssertionError,'Aetherlink overpainted'):validate(out)
 def test_reject_missing_clothing(self):
  out=self.fixture();m=np.array(Image.open(out/'pants-domain.png'));y,x=np.argwhere(m>0)[len(np.argwhere(m>0))//2];im=Image.open(out/'pants/overlay.png');im.putpixel((int(x),int(y)),(0,0,0,0));im.save(out/'pants/overlay.png')
  with self.assertRaisesRegex(AssertionError,'coverage gap'):validate(out)
 def test_reject_helmet_motion(self):
  out=self.fixture();im=Image.open(out/'sunforged/overlay.png');im.putpixel((256+20,90),(170,90,40,255));im.save(out/'sunforged/overlay.png')
  with self.assertRaisesRegex(AssertionError,'pulses/slides'):validate(out)
if __name__=='__main__':unittest.main()
