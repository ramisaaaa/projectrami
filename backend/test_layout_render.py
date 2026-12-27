from io import BytesIO
import unittest
from PIL import Image
from design_brief import read_brief


def png(image):
    stream = BytesIO()
    image.save(stream, 'PNG')
    return stream.getvalue()


def parse(depth):
    fields = dict(width=b'4', height=b'2.7', depth=b'5', style=b'boho',
                  instructions=b'Pink linen', photo=png(Image.new('RGB', (128, 128))),
                  depth_map=png(depth))
    body = b''.join(b'--room\r\nContent-Disposition: form-data; name="' + key.encode()
                    + b'"\r\n\r\n' + value + b'\r\n' for key, value in fields.items())
    return read_brief('multipart/form-data; boundary=room', body + b'--room--\r\n',
                      ['boho'], layout=True)


class LayoutTests(unittest.TestCase):
    def test_mismatch(self):
        with self.assertRaisesRegex(ValueError, 'same dimensions'):
            parse(Image.new('L', (256, 128)))

    def test_flat(self):
        with self.assertRaisesRegex(ValueError, 'depth variation'):
            parse(Image.new('L', (128, 128)))

    def test_pair(self):
        brief, color, depth = parse(Image.linear_gradient('L').resize((128, 128)))
        self.assertEqual(brief['instructions'], 'Pink linen')
        self.assertEqual(color.size, depth.size)
        self.assertLess(depth.getpixel((0, 0))[0], depth.getpixel((0, 127))[0])
