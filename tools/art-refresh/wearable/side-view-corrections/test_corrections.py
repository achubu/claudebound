from pathlib import Path
import shutil,tempfile,unittest
from PIL import Image
import verify

class CorrectionRegression(unittest.TestCase):
 def fixture(self):
  tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup);out=Path(tmp.name)/'handoff';shutil.copytree(verify.art.HERE/'handoff',out);return out
 def test_delivered_scope_and_fit(self):
  r=verify.validate(verify.art.HERE/'handoff');self.assertEqual(r['hero']['hero.png']['changed_cells'],[[1,4]]);self.assertEqual(len(r['looks']),11)
 def test_reject_edit_to_an_accepted_cell(self):
  out=self.fixture();im=Image.open(out/'hero.png');im.putpixel((128,150),(255,0,0,255));im.save(out/'hero.png')
  with self.assertRaisesRegex(AssertionError,'escaped requested cell'):verify.validate(out)
 def test_reject_returned_wide_passing_pose(self):
  out=self.fixture()
  for n in ['hero.png','hero-beltless.png']:verify.art.image('assets/characters/hero/'+n).save(out/n)
  with self.assertRaisesRegex(AssertionError,'wide stride'):verify.validate(out)
 def test_reject_boot_beside_its_foot(self):
  out=self.fixture();p=out/'gear/cyber-boots/overlay.png';im=Image.open(p).convert('RGBA');cell=im.crop((512,256,768,512));shift=Image.new('RGBA',(256,256));shift.alpha_composite(cell,(-20,0));im.paste(shift,(512,256));im.save(p)
  with self.assertRaisesRegex(AssertionError,'Boot floats'):verify.validate(out)
if __name__=='__main__':unittest.main()
