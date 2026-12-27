from unittest import TestCase
from unittest.mock import patch

import numpy as np
from PIL import Image
from layout_render import guided_inputs, render_matched
from photo_edit import NoImage
from reconstruct import fit


class GeometryTests(TestCase):
    def test_straight_view(self):
        y, x = np.mgrid[:512,:512]/512 - .5
        inverse = np.maximum.reduce([np.abs(x)*1.2/2, np.abs(y)*1.2/1.35, np.full_like(x, .25)])
        tags = np.where(np.abs(y)*1.2/1.35 >= inverse, np.where(y>0,2,3),1)
        pose, weak = fit(Image.new('RGB',(512,512)), (inverse-.25)/.2, tags, (4,5,2.7))
        self.assertTrue(weak)
        self.assertLess(abs(pose['yaw']), 3)
        self.assertLess(abs(pose['down']), 4)

    def setUp(self):
        self.source = Image.new('RGB',(128,128),'blue')
        self.color = Image.new('RGB',(128,128),'red')
        self.depth = Image.linear_gradient('L').resize((128,128))
        self.surfaces = Image.new('L',(128,128),25)
        self.surfaces.paste(100,(40,40,53,65))
        self.mask = Image.new('L',(128,128))
        self.mask.paste(255,(40,40,92,92))
        self.layers = (self.color,self.depth,self.source,self.depth,self.surfaces,self.mask)

    @patch('layout_render.render_layout')
    def test_mask_and_window(self, render):
        render.return_value = self.color
        for restyle in (True,False):
            output = render_matched({}, *self.layers, restyle)
            self.assertEqual(output.getpixel((44,44)),(0,0,255))
            self.assertEqual(output.getpixel((64,64)),(255,0,0))
            self.assertEqual(output.getpixel((2,2)),(255,0,0) if restyle else (0,0,255))

    def test_empty_view(self):
        self.mask.paste(0,(0,0,128,128))
        with self.assertRaises(NoImage):
            guided_inputs(*self.layers,False)

    def test_targeted_decor(self):
        self.surfaces.paste(50,(0,75,128,128))
        self.surfaces.paste(250,(60,60,80,100))
        self.mask.paste(48,(0,0,128,128))
        self.mask.paste(96,(0,0,32,128))
        _, _, alpha = guided_inputs(*self.layers, False)
        self.assertEqual(alpha.getpixel((15,15)), 0)
        self.assertEqual(alpha.getpixel((15,100)), 255)
        self.assertEqual(alpha.getpixel((90,20)), 255)
        self.assertEqual(alpha.getpixel((90,100)), 0)
        self.assertEqual(alpha.getpixel((45,44)), 0)
        self.assertEqual(alpha.getpixel((65,65)), 0)

    @patch('layout_render.render_layout')
    def test_existing_rug_keeps_its_footprint_and_shading(self, render):
        self.source.paste((150,140,130),(0,0,128,128))
        self.source.paste((75,70,65),(50,90,55,95))
        self.surfaces.paste(50,(0,65,128,128))
        self.surfaces.paste(60,(40,80,100,120))
        self.mask.paste(96,(0,0,128,128))
        image = render_matched({},*self.layers,False)
        render.assert_not_called()
        self.assertEqual(image.getpixel((10,90)),(150,140,130))
        self.assertEqual(image.getpixel((70,90)),(255,0,0))
        self.assertLess(image.getpixel((52,91))[0],160)

    def test_accessories_only_cross_their_own_surface(self):
        self.surfaces.paste(100,(0,0,128,40))
        self.surfaces.paste(250,(0,90,128,128))
        self.mask.paste(160,(5,22,30,56))
        self.mask.paste(180,(60,70,90,108))
        _,_,alpha=guided_inputs(*self.layers,False)
        self.assertEqual(alpha.getpixel((12,28)),255)
        self.assertEqual(alpha.getpixel((31,28)),0)
        self.assertEqual(alpha.getpixel((71,101)),255)
        self.assertEqual(alpha.getpixel((91,101)),0)
        self.assertEqual(alpha.getpixel((50,50)),0)
