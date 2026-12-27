from io import BytesIO
from unittest import TestCase
from unittest.mock import patch, Mock
from PIL import Image
from test_layout_render import png
from language import commands
from layout_render import render_matched
from server import Handler


class StudioTests(TestCase):
    def test_language_output_allowlist(self):
        self.assertEqual(commands("Add a desk by the window; keep my bed; add chair; add chair; nonsense"),
                         ["add desk by the window","keep bed","add chair"])
        self.assertEqual(commands("Give me a glass roof; remove house; delete all"),[])

    def test_render_request(self):
        fields = dict(width=b'4', height=b'2.7', depth=b'5', style=b'boho',
                      instructions=b'Pink linen', photo=png(Image.new('RGB',(128,128))),
                      depth_map=png(Image.linear_gradient('L').resize((128,128))),
                      source=png(Image.new('RGB',(512,512))), restyle=b'no')
        for name in ['relative','surfaces','silhouette']:
            fields[name]=png(Image.new('L',(128,128)))
        body = b''.join(b'--room\r\nContent-Disposition: form-data; name="' + key.encode()
                        + b'"\r\n\r\n' + value + b'\r\n' for key, value in fields.items())+b'--room--\r\n'
        from email.message import Message
        request=Mock(path='/api/layout-render',rfile=BytesIO(body),headers=Message())
        request.headers['Content-Type']='multipart/form-data; boundary=room'
        request.headers['Content-Length']=str(len(body))
        request.headers['X-Bedroom-Edit']='confirmed'
        with patch('layout_render.configured',return_value=True),patch('layout_render.matched_image',return_value='ready') as render:
            Handler.receive_brief(request)
            request.send_json.assert_called_once_with(200,{'image':'ready'})
            self.assertEqual(render.call_args.args[3].size,(512,512))

    @patch('layout_render.render_layout')
    def test_small_edit_uses_context_and_keeps_background(self,render):
        source=Image.new('RGB',(1024,768),'navy')
        size=(512,384)
        color=Image.new('RGB',size,'red')
        depth=Image.linear_gradient('L').resize(size)
        surfaces=Image.new('L',size,25)
        mask=Image.new('L',size)
        mask.paste(255,(40,60,96,160))
        render.return_value=Image.new('RGB',(512,512),'red')
        output=render_matched({},color,depth.convert('RGB'),source,depth,surfaces,mask,False)
        self.assertEqual(render.call_args.args[1].size,(512,512))
        self.assertEqual(output.size,source.size)
        self.assertEqual(output.getpixel((114,180)),(255,0,0))
        self.assertEqual(output.getpixel((90,30)),source.getpixel((90,30)))

    def test_cache_reuses_and_releases_model_families(self):
        import model_memory as memory
        with patch.object(memory,'_loaders',{}),patch.object(memory,'_expiry',None),patch.object(memory,'Timer'),patch.dict('sys.modules',{'torch':Mock()}):
            language=memory.resident('text')(object)
            renderer=memory.resident('image')(object)
            with memory.inference_lock:
                first=language()
                self.assertIs(first,language())
                image=renderer()
                self.assertIs(image,renderer())
                self.assertIsNot(first,language())
                memory._release_except(None)
                self.assertTrue(all(not item.cache_info().currsize for loaders in memory._loaders.values() for item in loaders))
