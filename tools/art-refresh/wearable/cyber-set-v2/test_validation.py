"""Checks that actual seam/identity regressions are rejected, not just the happy path."""
from pathlib import Path
import shutil,tempfile,unittest
from PIL import Image
import numpy as np
from validate import validate,HERE
import contract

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
    def test_numeric_pass_does_not_approve_changed_art(self):
        p=self.fixture();im=Image.open(p/'belt/overlay.png').convert('RGBA');a=np.array(im)
        y,x=np.argwhere(a[:,:,3]==255)[100];im.putpixel((int(x),int(y)),(230,0,230,255));im.save(p/'belt/overlay.png')
        with self.assertRaisesRegex(AssertionError,'Visual review pending'):validate(p,write=False)
        report=validate(p,write=False,allow_unreviewed=True)
        self.assertFalse(report['visual_review_matches_art'])
        self.assertIn('PENDING',report['visual_review'])
    def test_rejects_one_pixel_per_frame_helmet(self):
        p=self.fixture();a=np.array(Image.open(p/'helmet/overlay.png'));sparse=np.zeros_like(a)
        for r in range(4):
            for c in range(9):
                y,x=np.argwhere(a[r*256:(r+1)*256,c*256:(c+1)*256,3]>200)[0];sparse[r*256+y,c*256+x]=a[r*256+y,c*256+x]
        Image.fromarray(sparse).save(p/'helmet/overlay.png')
        with self.assertRaisesRegex(AssertionError,'helmet: underlayer leak'):validate(p,write=False)
    def test_output_mask_cannot_hide_hole(self):
        p=self.fixture();pose,_,req,_=next(contract.frames());y,x=np.argwhere(req['boots'])[100]
        im=Image.open(p/'boots/overlay.png').convert('RGBA');im.putpixel((int(x),int(y)),(0,0,0,0));im.save(p/'boots/overlay.png')
        Image.new('L',(2304,1024)).save(p/'boots-coverage.png')
        with self.assertRaisesRegex(AssertionError,'boots: underlayer leak'):validate(p,write=False)
    def test_rejects_helmet_texture_drift(self):
        p=self.fixture();im=Image.open(p/'helmet/overlay.png').convert('RGBA');x,y=4*256+128,45
        im.putpixel((x,y),(230,0,230,255));im.save(p/'helmet/overlay.png')
        with self.assertRaisesRegex(AssertionError,'helmet: size/registration drift'):validate(p,write=False)
    def test_rejects_detached_helmet_pixel(self):
        p=self.fixture();im=Image.open(p/'helmet/overlay.png').convert('RGBA');im.putpixel((80,18),(100,100,100,255));im.save(p/'helmet/overlay.png')
        with self.assertRaisesRegex(AssertionError,'detached outline'):validate(p,write=False)
    def test_glove_texture_follows_rotated_wrist(self):
        from build_set import glove_texture
        source=Image.new('RGBA',(24,40),(50,50,50,255))
        a=np.array(source);a[3:12,:,:3]=(255,0,0);a[28:37,:,:3]=(0,0,255);source=Image.fromarray(a)
        yy,xx=np.indices((256,256));theta=np.radians(155);axis=np.array([np.cos(theta),np.sin(theta)]);normal=np.array([axis[1],-axis[0]])
        along=(xx-128)*axis[0]+(yy-128)*axis[1];across=(xx-128)*normal[0]+(yy-128)*normal[1];mask=(along>=0)&(along<40)&(abs(across)<12)
        im=np.array(glove_texture(source,mask,[128,128],np.array([128,128])-axis*20));red=(im[:,:,0]>200)&(im[:,:,2]<40);blue=(im[:,:,2]>200)&(im[:,:,0]<40)
        delta=np.array([xx[blue].mean()-xx[red].mean(),yy[blue].mean()-yy[red].mean()]);delta/=np.linalg.norm(delta)
        self.assertGreater(float(delta@axis),.99)
    def test_render_base_cleanup_preserves_identity_and_body(self):
        from base_cleanup import prepared,load_base,SOURCE,MASTER,BASE_HASH
        import hashlib
        source=np.array(Image.open(SOURCE).convert('RGBA'));clean=np.array(load_base())
        identity=np.array(Image.open(MASTER/'identity-lock-mask.png'))>128
        self.assertTrue(np.array_equal(source[identity],clean[identity]))
        body=np.zeros(source.shape[:2],bool)
        for n in ['feet','legs','hips','torso','near-arms','far-arms','hands']:
            body|=np.array(Image.open(MASTER/'layers'/f'{n}.png'))[:,:,3]>128
        from ground import REFERENCE
        for f in REFERENCE['frames']:
            r,c=f['row'],f['frame'];body[r*256+int(f['ankle_hinge_y'])+1:(r+1)*256,c*256:(c+1)*256]=False
        self.assertTrue(np.array_equal(source[body],clean[body]))
        data,mask,report=prepared();self.assertFalse((mask&identity).any());self.assertEqual(report['detached_core_pixels_removed'],48)
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/'clean.png';p.write_bytes(data)
            self.assertEqual(hashlib.sha256(data).hexdigest(),BASE_HASH)
            self.assertTrue(np.array_equal(np.array(load_base(p)),clean))
    def test_rejects_faint_stray_in_whole_character(self):
        p=self.fixture();im=Image.open(p/'shirt/overlay.png').convert('RGBA');im.putpixel((85,30),(80,80,80,64));im.save(p/'shirt/overlay.png')
        with self.assertRaisesRegex(AssertionError,'Composite: unprotected detached pixels'):validate(p,write=False)
    def test_rejects_changed_render_base(self):
        from base_cleanup import prepared
        p=self.fixture();(p/'hero-base.png').write_bytes(prepared()[0]);im=Image.open(p/'hero-base.png').convert('RGBA');im.putpixel((128,55),(255,0,0,255));im.save(p/'hero-base.png')
        with self.assertRaisesRegex(AssertionError,'Generated runtime base mismatch'):validate(p,write=False)
    def test_original_ground_contacts_and_ankle_hinges(self):
        from ground import REFERENCE,warp_cell
        from base_cleanup import load_base
        im=load_base()
        for f in REFERENCE['frames']:
            r,c=f['row'],f['frame'];a=np.array(im.crop((c*256,r*256,(c+1)*256,(r+1)*256)));self.assertEqual(int(np.where(a[:,:,3]>128)[0].max()),f['original_ground_y'])
        sample=Image.new('RGBA',(256,256),(10,20,30,255));a=np.array(warp_cell(sample,0,2));hinge=int(REFERENCE['frames'][2]['ankle_hinge_y']);self.assertTrue(np.array_equal(a[:hinge+1],np.array(sample)[:hinge+1]))

if __name__=='__main__':unittest.main()
