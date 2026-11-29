#!/usr/bin/env python3
import json,subprocess,sys,tempfile,shutil,unittest
from pathlib import Path
import numpy as np
from PIL import Image
from validate_assembly import validate
HERE=Path(__file__).parent;sys.path.insert(0,str(HERE/'assembled-base'));from compose_layers import compose
class RecoveryRegression(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.tmp=tempfile.TemporaryDirectory();cls.heads=Path(cls.tmp.name)/'heads';subprocess.run([sys.executable,str(HERE/'fit_heads.py'),str(cls.heads)],check=True,capture_output=True)
 @classmethod
 def tearDownClass(cls):cls.tmp.cleanup()
 def fixture(self,p):
  for n in ['hero-underlayer.png','rig.json','identity-lock-mask.png']:shutil.copy2(HERE/'assembled-base'/n,p/n)
 def test_layers_reproduce_finished_png(self):
  with tempfile.TemporaryDirectory()as t:self.assertEqual(compose(HERE/'assembled-base',Path(t)/'actor.png'),'ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280')
 def test_sleeve_tear_rejected(self):
  with tempfile.TemporaryDirectory()as t:
   p=Path(t);self.fixture(p);a=np.array(Image.open(p/'hero-underlayer.png').convert('RGBA'));arm=json.loads((p/'rig.json').read_text())['frames'][0]['arms']['R'];x,y=np.round(arm['cuff']).astype(int);a[y,x]=0;Image.fromarray(a).save(p/'hero-underlayer.png')
   with self.assertRaisesRegex(AssertionError,'Joint gaps'):validate(p,self.heads)
 def test_face_repaint_rejected(self):
  with tempfile.TemporaryDirectory()as t:
   p=Path(t);self.fixture(p);a=np.array(Image.open(p/'hero-underlayer.png').convert('RGBA'));a[51,128,0]^=1;Image.fromarray(a).save(p/'hero-underlayer.png')
   with self.assertRaisesRegex(AssertionError,'identity'):validate(p,self.heads)
if __name__=='__main__':unittest.main()
