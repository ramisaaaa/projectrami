"""Local evaluation of SegFormer B0. This mask uses photo coordinates only."""
from base64 import b64encode
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from threading import Lock

import numpy as np
from PIL import Image, ImageColor
from scipy import ndimage
import torch
from transformers import SegformerForSemanticSegmentation, SegformerImageProcessorPil

FOLDER = Path(__file__).resolve().parents[1] / "ml/.cache/segformer"
COLORS = {"floor": "#b39885", "ceiling": "#ccbddb", "wall": "#6599c9", "window": "#37b99d", "door": "#ec8592"}
lock = Lock()


@lru_cache(maxsize=1)
def load_segmenter():
    processor = SegformerImageProcessorPil.from_pretrained(FOLDER, local_files_only=True)
    model = SegformerForSemanticSegmentation.from_pretrained(
        FOLDER, local_files_only=True, use_safetensors=True
    )
    return processor, model.eval()


def opening_center(mask):
    # Ignore specks and use only the largest connected opening region.
    groups, count = ndimage.label(mask)
    if not count:
        return None
    sizes = np.bincount(groups.ravel())[1:]
    largest = int(sizes.argmax())
    if sizes[largest] < mask.size * 0.01:
        return None
    _, columns = ndimage.find_objects(groups)[largest]
    return (columns.start + columns.stop) / (2 * mask.shape[1])


def render_mask(labels, names):
    rgba = np.zeros((*labels.shape, 4), dtype=np.uint8)
    regions = {}
    openings = {"door": [], "window": []}
    for index, label in names.items():
        name = {"windowpane": "window", "screen door": "door"}.get(label, label)
        if name not in COLORS:
            continue
        pixels = labels == int(index)
        if pixels.any():
            if name in openings:
                openings[name].append(index)
            regions[name] = COLORS[name]
            rgba[pixels] = (*ImageColor.getrgb(COLORS[name]), 140)
    buffer = BytesIO()
    Image.fromarray(rgba).save(buffer, format="PNG")
    centers = {f"{name}_center_x": opening_center(np.isin(labels, indices))
               for name, indices in openings.items()}
    return {**centers, "regions": regions, "mask": "data:image/png;base64," + b64encode(buffer.getvalue()).decode()}


@torch.inference_mode()
def segment_room(photo, brief=None):
    with lock:
        processor, model = load_segmenter()
        output = model(**processor(images=photo, return_tensors="pt"))
        # Bound memory even for large photos. The SVG scales this grid to the photo.
        labels = processor.post_process_semantic_segmentation(output, target_sizes=[(512, 512)])[0]
        labels = labels.cpu().numpy()
        names = {k: v.strip() for k, v in model.config.id2label.items()}
        structure = render_mask(labels, names)
        if brief is not None:
            try:
                from reconstruct import reconstruct
                brief['scene'] = reconstruct(photo, brief, labels, names)
            except Exception:
                import logging
                logging.exception("Depth or perspective fit failed")
        return structure
