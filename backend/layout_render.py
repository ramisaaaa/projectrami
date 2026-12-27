"""Render aligned Three.js colour and near-white depth images on the local GPU."""
from model_memory import resident
from pathlib import Path

from photo_edit import NoImage, encode_edit

CACHE = Path(__file__).resolve().parents[1] / 'ml/.cache'
BASE = CACHE / 'sd15'
CONTROL = CACHE / 'depth-control'


def configured():
    return all(path.is_file() for path in (
        BASE / 'model_index.json', BASE / 'unet/diffusion_pytorch_model.fp16.safetensors',
        BASE / 'vae/diffusion_pytorch_model.fp16.safetensors',
        BASE / 'safety_checker/model.fp16.safetensors', BASE / 'text_encoder/model.fp16.safetensors',
        CONTROL / 'config.json', CONTROL / 'diffusion_pytorch_model.fp16.safetensors',
    ))


@resident('layout')
def load_renderer():
    import torch
    from diffusers import ControlNetModel, StableDiffusionControlNetImg2ImgPipeline, DPMSolverMultistepScheduler

    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    options = dict(local_files_only=True, variant='fp16', use_safetensors=True,
                   torch_dtype=torch.float16 if device == 'mps' else torch.float32)
    control = ControlNetModel.from_pretrained(str(CONTROL), **options)
    pipe = StableDiffusionControlNetImg2ImgPipeline.from_pretrained(
        str(BASE), controlnet=control, **options)
    pipe.scheduler = DPMSolverMultistepScheduler.from_config(
        pipe.scheduler.config, algorithm_type='dpmsolver++', solver_order=2,
        use_karras_sigmas=True)
    pipe.set_progress_bar_config(disable=True)
    return pipe.to(device)


@resident('layout')
def load_masked_renderer():
    from diffusers import StableDiffusionControlNetInpaintPipeline
    # Share the already loaded neural networks and safety checker.
    pipe = StableDiffusionControlNetInpaintPipeline.from_pipe(load_renderer())
    pipe.set_progress_bar_config(disable=True)
    return pipe


def render_layout(brief, color, depth, mask=None):
    import torch

    pipe = load_masked_renderer() if mask is not None else load_renderer()
    extra = {'mask_image': mask} if mask is not None else {}
    materials = {
        'industrial':'blackened steel frame, aged walnut, charcoal cotton, brass accents',
        'scandinavian':'pale matte oak, washed linen, ribbed wool, light airy Nordic styling',
        'modern':'tailored channel upholstery, smoked glass, brushed brass, satin lacquer',
        'minimalist':'low platform bed, warm white cotton, ash wood, clean negative space',
        'boho':'woven cane, layered flax, terracotta, kilim textiles, warm clay accents',
    }
    prompt = (f"Interior photograph of a {brief['style']} bedroom, "
              f"{brief['instructions'].strip()}, {materials[brief['style']]}, "
              "natural window light, fine fabric folds, contact shadows, architectural photography")
    tokens = pipe.tokenizer(prompt, truncation=False).input_ids
    if len(tokens) > pipe.tokenizer.model_max_length:
        prompt = pipe.tokenizer.decode(tokens[:pipe.tokenizer.model_max_length-1],skip_special_tokens=True)
    with torch.inference_mode():
        result = pipe(
            **extra, prompt=prompt, negative_prompt='illustration, CGI, plastic, toy, low poly, floating furniture, distortion, duplicates, text, watermark, people',
            image=color, control_image=depth, width=color.width, height=color.height,
            guidance_scale=6.5, controlnet_conditioning_scale=.8, control_guidance_end=.83,
            strength=.82 if mask is not None else .7,
            num_inference_steps=20, generator=torch.Generator(device='cpu').manual_seed(42),
        )
    if result.nsfw_content_detected and result.nsfw_content_detected[0]:
        raise NoImage('This render was filtered. Try another description or view.')
    return result.images[0]


def render_image(brief, color, depth):
    return encode_edit(render_layout, brief, color, depth)


def existing_rug(surfaces, silhouette):
    import numpy as np
    textile = np.asarray(surfaces) == 60
    labels = np.asarray(silhouette)
    if textile.mean() > .008 and (labels == 96).any():
        return textile & (labels < 128)
    return None


def guided_inputs(color, depth, source, relative, surfaces, silhouette, restyle):
    """Keep the original perspective outside replaced objects and protect detected openings."""
    import cv2
    import numpy as np
    from PIL import Image
    classes = np.rint(np.asarray(surfaces)/25).astype(int)
    protected = np.isin(classes, [4, 5, 10])
    old = (classes >= 6) & (classes < 10)
    labels = np.asarray(silhouette)
    # Curtains and soft furnishings may cover their own supporting surface only.
    protected[(labels == 160) & (classes == 4)] = False
    protected[(labels == 180) & (classes == 10)] = False
    furniture = labels > 128
    wall = (labels == 48) & (classes == 1)
    rug = existing_rug(surfaces, silhouette)
    if rug is None:
        rug = (labels == 96) & (classes == 2)
    new = furniture | wall | rug
    if not new.any() and not old.any() and not (restyle and np.isin(classes, [1, 2, 3]).any()):
        raise NoImage('No furniture in this camera view. Adjust the angle or layout.')
    if (furniture & protected).sum() > .35 * furniture.sum():
        raise NoImage('Furniture covers a detected opening. Check the camera and room layout.')
    surfaces_to_edit = wall | rug
    if restyle:
        surfaces_to_edit |= np.isin(classes, [1, 2, 3])
    def gray(values):
        return Image.fromarray(np.clip(values, 0, 255).astype('uint8'))
    dilated = cv2.dilate((furniture | old).astype('uint8'), np.ones((7, 7), 'uint8'))
    alpha = cv2.GaussianBlur(dilated*255, (7, 7), 1.4)
    alpha[surfaces_to_edit] = 255
    alpha[protected] = 0
    # Fit the 3D depth range to the visible architecture in the photograph.
    z = np.asarray(depth.convert('L'), dtype=float)
    measured = np.asarray(relative, dtype=float)
    background = (classes > 0) & (classes < 4) & ~new & (z > 0)
    if background.sum() > 100:
        za, zb = np.percentile(z[background], [5, 95])
        ma, mb = np.percentile(measured[background], [5, 95])
        z = (z-za)*np.clip((mb-ma)/max(1,zb-za), .5, 2) + ma
    guide = gray(np.where((furniture | old) & ~protected, z, measured)).convert('RGB')
    # Remove traces of previous furniture using the empty-room surfaces from the 3D view.
    fill = Image.composite(color, source, gray((old | new)*255))
    if restyle:
        fill = Image.blend(fill, color, .22)
    return fill, guide, gray(alpha)


def detail_crop(mask):
    """Include context around small edits while preserving the camera projection."""
    bounds = mask.getbbox()
    if not bounds:
        return None
    w,h = mask.size
    x,y,r,b = bounds
    span = max(144,round(max(r-x,b-y)*1.55))
    if span >= min(w,h)*.95:
        return None
    left = min(w-span,max(0,(x+r-span)//2))
    top = min(h-span,max(0,(y+b-span)//2))
    return left,top,left+span,top+span


def render_matched(brief, color, depth, source, relative, surfaces, silhouette, restyle):
    from PIL import Image
    import numpy as np
    from PIL.Image import Resampling
    output = source.copy()
    source = source.resize(color.size,Resampling.LANCZOS)
    fill, guide, mask = guided_inputs(color, depth, source, relative, surfaces, silhouette, restyle)
    textile = existing_rug(surfaces, silhouette)
    if textile is not None:
        selection = Image.fromarray(textile).resize(output.size,Resampling.NEAREST)
        pixels = np.array(output)
        region = np.asarray(selection,dtype=bool)
        if region.any():
            shade = np.asarray(output.convert('L'), dtype=float)[region]
            tint = np.median(np.asarray(color)[np.asarray(silhouette)==96], axis=0)
            pixels[region] = np.clip(tint * (shade[:,None]/max(1,np.median(shade))),0,255)
            output = Image.fromarray(pixels)
        mask = Image.fromarray(np.where(textile,0,np.asarray(mask)).astype('uint8'))
    if not mask.getbbox():
        return output
    # Derive a narrow contact shadow from each visible lower edge, only on floor pixels.
    import cv2
    solid = (np.asarray(silhouette)>220) & (np.asarray(mask)>0)
    feet = solid & ~np.vstack([solid[1:],np.zeros_like(solid[:1])])
    floor = np.asarray(surfaces)==50
    if feet.any() and floor.any():
        # Narrow ambient occlusion plus a wider penumbra cast away from the window.
        support = feet.astype('uint8')
        windows = np.nonzero(np.asarray(surfaces)==100)[1]
        direction = -1 if windows.size and windows.mean()>color.width/2 else 1
        contact = cv2.dilate(support,np.ones((7,5),'uint8')).astype('float32')
        contact = cv2.GaussianBlur(contact,(11,11),2.2)
        diffuse = cv2.dilate(support,np.ones((11,17),'uint8')).astype('float32')
        diffuse = cv2.warpAffine(diffuse,np.float32([[1,0,7*direction],[0,1,4]]),color.size)
        diffuse = cv2.GaussianBlur(diffuse,(39,39),8)
        shadow = (contact*88+diffuse*68)*floor
        shade = Image.fromarray(np.uint8(shadow)).resize(output.size,Resampling.BILINEAR)
        output = Image.composite(Image.new('RGB',output.size,'#23190f'),output,shade)
    bounds = detail_crop(mask)
    if bounds:
        def enlarge(layer):
            return layer.crop(bounds).resize((512,512),Resampling.BILINEAR)
        generated = render_layout(brief, enlarge(fill), enlarge(guide), enlarge(mask))
        x,y,r,b = bounds
        scale_x, scale_y = output.width/color.width, output.height/color.height
        area = round(x*scale_x),round(y*scale_y),round(r*scale_x),round(b*scale_y)
        size = area[2]-area[0],area[3]-area[1]
        output.paste(generated.resize(size,Resampling.LANCZOS),area,
                     mask.crop(bounds).resize(size,Resampling.BILINEAR))
    else:
        generated = render_layout(brief,fill,guide,mask)
        output.paste(generated.resize(output.size,Resampling.LANCZOS),(0,0),
                     mask.resize(output.size,Resampling.BILINEAR))
    return output


def matched_image(*inputs):
    return encode_edit(render_matched, *inputs)
