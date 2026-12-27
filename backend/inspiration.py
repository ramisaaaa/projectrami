"""Search the local training set by desired style and text."""
from base64 import b64encode
from functools import lru_cache
from io import BytesIO

import numpy as np
from PIL import Image, ImageOps
import torch
from transformers import CLIPTokenizer

from palette import room_palette
from style_predictor import ML, inference_lock, load_models


@lru_cache(maxsize=1)
def search_assets():
    tokenizer = CLIPTokenizer.from_pretrained(ML / ".cache/clip", local_files_only=True)
    with np.load(ML / "bedroom_index.npz", allow_pickle=False) as index:
        return tokenizer, index["embeddings"], index["styles"], index["paths"]


def reference(path):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
        image.thumbnail((360, 420))
        buffer = BytesIO()
        image.save(buffer, format="JPEG", quality=86)
    return {"image": "data:image/jpeg;base64," + b64encode(buffer.getvalue()).decode("ascii"),
            "palette": room_palette(image)}


@torch.inference_mode()
def find_examples(dataset, style, instructions):
    with inference_lock:
        tokenizer, vectors, styles, paths = search_assets()
        _, encoder, _ = load_models()
        prompt = f"A photo of a {style} bedroom. {instructions.strip()}"
        tokens = tokenizer(prompt, return_tensors="pt", truncation=True, max_length=77)
        output = encoder.get_text_features(input_ids=tokens.input_ids, attention_mask=tokens.attention_mask)
        features = output if torch.is_tensor(output) else output.pooler_output
        query = torch.nn.functional.normalize(features.float(), dim=1)[0].numpy()

    # Both sides have unit length, so a dot product gives cosine similarity.
    candidates = np.flatnonzero(styles == style)
    scores = vectors[candidates] @ query
    ranked = candidates[np.argsort(-scores)[:3]]
    return [{"id": int(i), **reference(dataset / str(paths[i]))} for i in ranked]
