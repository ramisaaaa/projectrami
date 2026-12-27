"""Local masked furniture insertion with SD 1.5."""
from model_memory import resident
from PIL import Image, ImageFilter
from layout_render import BASE
from photo_edit import FILES, NoImage, encode_edit


def configured():
    return all((BASE / name).is_file() for name in FILES)


def selection(raw, size):
    try:
        x, y, right, bottom = map(float, raw.split(','))
        if 0 <= x < right <= 1 and 0 <= y < bottom <= 1:
            w, h = size
            box = tuple(map(round, (x*w, y*h, right*w, bottom*h)))
            if min(box[2]-box[0], box[3]-box[1]) >= 16:
                return box
    except ValueError:
        pass
    raise NoImage('Draw a larger box around the space for one item.')


@resident('insert')
def load_inpaint():
    import torch
    from diffusers import StableDiffusionInpaintPipeline
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    pipe = StableDiffusionInpaintPipeline.from_pretrained(
        str(BASE), local_files_only=True, variant='fp16', use_safetensors=True,
        torch_dtype=torch.float16 if device == 'mps' else torch.float32)
    pipe.set_progress_bar_config(disable=True)
    return pipe.to(device)


def insert(brief, photo, raw):
    box = selection(raw, photo.size)
    item = brief['instructions'].strip()
    if not item or len(item) > 120:
        raise NoImage('Describe one furniture item in a short phrase.')
    mask = Image.new('L', photo.size)
    mask.paste(255, box)
    generated = generate(photo, mask, item, brief['style'])
    # Keep the original resolution and prevent any changes beyond the selection.
    patch = generated.resize(photo.size, Image.Resampling.LANCZOS).crop(box)
    alpha = mask.filter(ImageFilter.GaussianBlur(max(1, min(photo.size)/250))).crop(box)
    output = photo.copy()
    output.paste(patch, box, alpha)
    return output


def generate(photo, mask, item, style):
    import torch
    pipe = load_inpaint()
    prompt = f'Interior photograph of {item}, {style} bedroom furniture, natural lighting, realistic shadows'
    if len(pipe.tokenizer(prompt, truncation=False).input_ids) > pipe.tokenizer.model_max_length:
        raise NoImage('Shorten the item description.')
    with torch.inference_mode():
        result = pipe(prompt=prompt, image=photo, mask_image=mask,
                      padding_mask_crop=64, height=512, width=512, strength=1.0,
                      negative_prompt='empty space, people, text, illustration, blurry',
                      num_inference_steps=24, guidance_scale=8,
                      generator=torch.Generator(device='cpu').manual_seed(42))
    if result.nsfw_content_detected and result.nsfw_content_detected[0]:
        raise NoImage('This result was filtered. Try another description.')
    return result.images[0]


def edit(brief, photo, raw):
    return encode_edit(insert, brief, photo, raw)
