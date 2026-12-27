"""Run the same image preprocessing as ml/train.py, without training."""
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from threading import Lock

import joblib
import torch
from PIL import Image, ImageOps
from transformers import CLIPImageProcessor, CLIPModel

ML = Path(__file__).resolve().parents[1] / "ml"
inference_lock = Lock()


@lru_cache(maxsize=1)
def load_models():
    folder = ML / ".cache" / "clip"
    processor = CLIPImageProcessor.from_pretrained(folder, local_files_only=True)
    encoder = CLIPModel.from_pretrained(folder, local_files_only=True, use_safetensors=True)
    classifier = joblib.load(ML / "style_model.joblib")
    return processor, encoder.eval(), classifier


class InvalidPhoto(Exception):
    pass


@torch.inference_mode()
def predict_style(data):
    try:
        with Image.open(BytesIO(data), formats=["JPEG", "PNG"]) as image:
            if image.width * image.height > 20_000_000:
                raise InvalidPhoto("Use a photo up to 20 megapixels.")
            photo = ImageOps.exif_transpose(image).convert("RGB")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as error:
        raise InvalidPhoto("Send a readable JPEG or PNG photo.") from error

    with inference_lock:
        processor, encoder, classifier = load_models()
        pixels = processor(images=[photo], return_tensors="pt").pixel_values
        output = encoder.get_image_features(pixel_values=pixels)
        features = output if torch.is_tensor(output) else output.pooler_output
        vector = torch.nn.functional.normalize(features.float(), dim=1).numpy()
        scores = classifier.predict_proba(vector)[0]
        return {
            "style": str(classifier.classes_[scores.argmax()]),
            "scores": dict(zip(classifier.classes_.tolist(), scores.tolist())),
        }
