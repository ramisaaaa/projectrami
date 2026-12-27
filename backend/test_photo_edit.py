from base64 import b64decode
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image
import photo_edit as editor


class PhotoEditTests(unittest.TestCase):
    def test_missing_files(self):
        with TemporaryDirectory() as folder, patch.object(editor, "MODEL", Path(folder)):
            self.assertFalse(editor.configured())

    def test_resize(self):
        for size, expected in [((120, 160), (384, 512)), ((900, 450), (512, 256))]:
            self.assertEqual(editor.prepare_photo(Image.new("RGB", size)).size, expected)
        with self.assertRaises(editor.NoImage):
            editor.prepare_photo(Image.new("RGB", (20, 200)))

    @patch("photo_edit.render")
    def test_instructions_and_pixels(self, render):
        brief = dict(style="boho", instructions="Add a rug")
        render.return_value = Image.new("RGB", (384, 512), "blue")
        result = editor.edit_photo(brief, Image.new("RGB", (120, 160), "red"))
        args = render.call_args.args
        self.assertEqual(args[0], brief)
        self.assertEqual(args[1].getpixel((0, 0)), (255, 0, 0))
        output = Image.open(BytesIO(b64decode(result.split(",")[1])))
        self.assertEqual(output.getpixel((0, 0)), (0, 0, 255))

    def test_editor_busy(self):
        with editor.edit_lock, self.assertRaises(editor.EditorBusy):
            editor.edit_photo({}, None)

    @patch("photo_edit.render", side_effect=editor.NoImage("filtered"))
    def test_filter_releases_lock(self, render):
        with self.assertRaises(editor.NoImage):
            editor.edit_photo({}, Image.new("RGB", (128, 128)))
        self.assertFalse(editor.edit_lock.locked())
