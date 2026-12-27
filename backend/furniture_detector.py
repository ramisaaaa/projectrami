"""Local YOLOS Tiny inference. Boxes use photo pixels, not room coordinates."""
from functools import lru_cache
from pathlib import Path
from threading import Lock

import torch
from transformers import YolosForObjectDetection, YolosImageProcessorPil

FOLDER = Path(__file__).resolve().parents[1] / "ml/.cache/yolos-tiny"
FURNITURE = {"bed", "chair", "couch", "bench", "dining table"}
lock = Lock()


@lru_cache(maxsize=1)
def load_detector():
    processor = YolosImageProcessorPil.from_pretrained(FOLDER, local_files_only=True)
    model = YolosForObjectDetection.from_pretrained(
        FOLDER, local_files_only=True, use_safetensors=True
    )
    return processor, model.eval()


@torch.inference_mode()
def detect_furniture(photo):
    with lock:
        processor, model = load_detector()
        output = model(**processor(images=photo, return_tensors="pt"))
        results = processor.post_process_object_detection(
            output, threshold=0.6, target_sizes=[(photo.height, photo.width)]
        )[0]

    items = []
    for label, score, box in zip(results["labels"], results["scores"], results["boxes"]):
        name = model.config.id2label[int(label)]
        if name in FURNITURE:
            bounds = [max(0, min(limit, round(value))) for value, limit in zip(box.tolist(), photo.size * 2)]
            items.append({"name": name, "score": round(float(score), 4), "box": bounds})
    return sorted(items, key=lambda item: item["score"], reverse=True)
