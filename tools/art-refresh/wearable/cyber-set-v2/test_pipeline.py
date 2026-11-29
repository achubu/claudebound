"""Production import/export regressions, independent of the gunmetal color palette."""
from pathlib import Path
import tempfile,json,unittest
from PIL import Image,ImageDraw
from atlas import inspect
from pipeline import scaffold,read_item,frame_metadata,safe_output,bundle,HERE

class PipelineRegression(unittest.TestCase):
    def source(self,root):
        p=Path(root)/'atlas.png';im=Image.new('RGBA',(160,40));d=ImageDraw.Draw(im)
        for c in range(4):d.rectangle((c*40+8,8,c*40+31,31),fill=(240,20,10,255))
        im.save(p);return p
    def test_red_and_gold_are_art_not_background(self):
        with tempfile.TemporaryDirectory()as t:
            p=self.source(t);im=Image.open(p);im.putpixel((12,12),(220,180,5,255));im.save(p)
            cells,meta=inspect(p,1,4);self.assertEqual(cells[0][0].getpixel((4,4)),(220,180,5,255));self.assertEqual(cells[0][0].getpixel((5,5)),(240,20,10,255));self.assertEqual(len(meta['slices']),4)
    def test_empty_or_painted_background_is_rejected(self):
        with tempfile.TemporaryDirectory()as t:
            p=Path(t)/'empty.png';Image.new('RGBA',(160,40)).save(p)
            with self.assertRaisesRegex(ValueError,'Empty atlas cell'):inspect(p,1,4)
            Image.new('RGBA',(160,40),(10,10,10,255)).save(p)
            with self.assertRaisesRegex(ValueError,'fully opaque'):inspect(p,1,4)
    def test_indexed_png_transparency_is_supported(self):
        with tempfile.TemporaryDirectory()as t:
            p=Path(t)/'indexed.png';im=Image.new('P',(160,40));im.putpalette([0,0,0,240,20,10]+[0]*762);d=ImageDraw.Draw(im)
            for c in range(4):d.rectangle((c*40+8,8,c*40+31,31),fill=1)
            im.save(p,transparency=0);parts,_=inspect(p,1,4);self.assertEqual(parts[0][0].getpixel((5,5)),(240,20,10,255))
    def test_source_hash_and_layout_are_binding(self):
        with tempfile.TemporaryDirectory()as t:
            p=self.source(t);item=scaffold('belt',p,'test-belt',['testBelt'],Path(t)/'item');read_item(item)
            data=json.loads(item.read_text());data['view_layout']=[4,1];item.write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError,'layout differs'):read_item(item)
            data['view_layout']=[1,4];item.write_text(json.dumps(data));im=Image.open(item.parent/'source.png');im.putpixel((12,12),(0,255,0,255));im.save(item.parent/'source.png')
            with self.assertRaisesRegex(ValueError,'Atlas changed'):read_item(item)
    def test_fixed_canvas_and_socket_export(self):
        meta=frame_metadata();self.assertEqual(len(meta['frames']),36);self.assertEqual(len(meta['animations']['left-walk']),8)
        self.assertFalse(meta['meta']['trim_frames']);f=meta['frames']['right/walk-8'];self.assertEqual(f['frame'],{'x':2048,'y':512,'w':256,'h':256});self.assertIn('L',f['sockets']['arms'])
    def test_runtime_output_is_rejected(self):
        with self.assertRaisesRegex(ValueError,'runtime assets'):safe_output(HERE.parents[3]/'assets/characters/new-gear')
    def test_stale_candidate_cannot_be_exported(self):
        with tempfile.TemporaryDirectory()as t:
            p=Path(t);(p/'candidate.json').write_text(json.dumps({'item':{'fit_profile_sha256':'old'}}))
            with self.assertRaisesRegex(ValueError,'profile is stale'):bundle(p/'bad.zip',p)

if __name__=='__main__':unittest.main()
