import unittest
from unittest.mock import patch
from PIL import Image
from furniture_insert import insert, selection, NoImage


class FurnitureInsertTests(unittest.TestCase):
    def test_invalid_boxes(self):
        for raw in ['1,0,0,1', '-1,0,1,1', '0,0,.01,.01', '0,0,nan,1', 'bad']:
            with self.assertRaises(NoImage):
                selection(raw, (128, 128))

    @patch('furniture_insert.generate')
    def test_preserve_outside(self, generate):
        original = Image.new('RGB', (128, 128), 'blue')
        generate.return_value = Image.new('RGB', original.size, 'red')
        output = insert(dict(style='modern', instructions='desk'), original, '.25,.25,.75,.75')
        self.assertEqual(generate.call_args.args[1].getbbox(), (32, 32, 96, 96))
        self.assertEqual(output.getpixel((64, 64)), (255, 0, 0))
        output.paste('blue', (32, 32, 96, 96))
        self.assertEqual(output.tobytes(), original.tobytes())
