"""Run the pretrained InstructPix2Pix editor on this machine only."""
from base64 import b64encode
from model_memory import resident
from io import BytesIO
from pathlib import Path
from model_memory import inference_lock as edit_lock

from PIL import Image

MODEL = Path(__file__).resolve().parents[1] / "ml/.cache/instruct-pix2pix"
FILES = (
    "model_index.json", "scheduler/scheduler_config.json",
    "feature_extractor/preprocessor_config.json", "tokenizer/merges.txt",
    "tokenizer/vocab.json", "tokenizer/tokenizer_config.json",
    "text_encoder/config.json", "text_encoder/model.fp16.safetensors",
    "safety_checker/config.json", "safety_checker/model.fp16.safetensors",
    "unet/config.json", "unet/diffusion_pytorch_model.fp16.safetensors",
    "vae/config.json", "vae/diffusion_pytorch_model.fp16.safetensors",
)



class EditorBusy(Exception):
    pass


class NoImage(Exception):
    pass


def configured():
    return all((MODEL / name).is_file() for name in FILES)


@resident('edit')
def load_editor():
    import torch
    from diffusers import StableDiffusionInstructPix2PixPipeline

    device = "mps" if torch.backends.mps.is_available() else "cpu"
    pipe = StableDiffusionInstructPix2PixPipeline.from_pretrained(
        str(MODEL), local_files_only=True, use_safetensors=True, variant="fp16",
        torch_dtype=torch.float16 if device == "mps" else torch.float32,
    )
    pipe.set_progress_bar_config(disable=True)
    return pipe.to(device)


def prepare_photo(photo):
    # Retain the full field of view. The VAE works on multiples of eight.
    if max(photo.size) > 4 * min(photo.size):
        raise NoImage("Choose a less panoramic photo so the room details are visible.")
    scale = 512 / max(photo.size)
    size = tuple(round(side * scale / 8) * 8 for side in photo.size)
    return photo.resize(size, Image.Resampling.LANCZOS)


def render(brief, photo):
    import torch

    pipe = load_editor()
    prompt = f"Redesign this bedroom in {brief['style']} style. {brief['instructions'].strip()}"
    if len(pipe.tokenizer(prompt, truncation=False).input_ids) > pipe.tokenizer.model_max_length:
        raise NoImage("Shorten the instructions to one or two sentences and try again.")
    with torch.inference_mode():
        result = pipe(
            prompt=prompt, image=photo, num_inference_steps=16,
            image_guidance_scale=1.5, guidance_scale=7.5,
            generator=torch.Generator(device="cpu").manual_seed(42),
        )
    if result.nsfw_content_detected and result.nsfw_content_detected[0]:
        raise NoImage("The model filtered this result. Try another bedroom photo or description.")
    return result.images[0]


def edit_photo(brief, photo):
    return encode_edit(lambda: render(brief, prepare_photo(photo)))


def encode_edit(operation, *inputs):
    # Both diffusion pipelines share one GPU. Run only one job at a time.
    if not edit_lock.acquire(blocking=False):
        raise EditorBusy
    try:
        output = operation(*inputs)
        buffer = BytesIO()
        output.save(buffer, format="PNG")
        return "data:image/png;base64," + b64encode(buffer.getvalue()).decode("ascii")
    finally:
        edit_lock.release()
