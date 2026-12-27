# %% Locate the original CSV splits and remap their paths
import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

import joblib
import numpy as np
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix

kaggle = Path('/kaggle/input')
if kaggle.exists():
    roots = [p.parent for p in kaggle.rglob('train_data.csv') if (p.parent / 'bedroom').is_dir()]
    if len(roots) != 1:
        raise ValueError('Attach one Interior Design Images & Metadata dataset')
    root = roots[0]
    out = Path('/kaggle/working')
else:
    out = Path(__file__).resolve().parent if '__file__' in globals() else Path.cwd()
    root = out.parent / 'Pinterest Interior Design Images and Metadata'

styles = ['boho', 'industrial', 'minimalist', 'modern', 'scandinavian']
splits = ['train', 'val', 'test']

def load_image(path):
    with Image.open(path) as image:
        return ImageOps.exif_transpose(image).convert('RGB')

# %% Keep the first copy of each exact RGB image, training first
seen = {}
rows = []
duplicates = []
counts = {}
for split in splits:
    labels = []
    with (root / f'{split}_data.csv').open(encoding='utf-8-sig') as stream:
        for row in csv.DictReader(stream):
            if row['room_type'] != 'bedroom':
                continue
            path = Path(row['image_path'].removeprefix('../data/raw/'))
            style = row['style']
            assert style in styles and path.parts == ('bedroom', style, path.name)
            image = load_image(root / path)
            key = hashlib.sha256(str(image.size).encode() + image.tobytes()).hexdigest()
            if key in seen:
                duplicates.append([split, str(path), *seen[key]])
                continue
            seen[key] = (split, str(path))
            rows.append((split, str(path), style))
            labels.append(style)
    counts[split] = dict(Counter(labels))
    print(split, len(labels), counts[split])
    assert set(labels) == set(styles)
print('Exact duplicates removed:', len(duplicates))
(out / 'duplicates.json').write_text(json.dumps(duplicates, indent=2))

# %% Freeze CLIP and extract one normalized 512-dimensional vector per photo
import torch
from transformers import CLIPModel, CLIPImageProcessor

repo = 'sentence-transformers/clip-ViT-B-32'
revision = '327ab6726d33c0e22f920c83f2ff9e4bd38ca37f'
local = out / '.cache' / 'clip'
source = str(local) if (local / 'model.safetensors').exists() else repo
options = {} if source != repo else dict(subfolder='0_CLIPModel', revision=revision)
device = 'cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu'
print('Using', device)
processor = CLIPImageProcessor.from_pretrained(source, **options)
encoder = CLIPModel.from_pretrained(source, use_safetensors=True, **options).eval().to(device)
vectors = []
with torch.inference_mode():
    for i in range(0, len(rows), 32):
        images = [load_image(root / path) for _, path, _ in rows[i:i+32]]
        pixels = processor(images=images, return_tensors='pt').pixel_values.to(device)
        output = encoder.get_image_features(pixel_values=pixels)
        features = output if torch.is_tensor(output) else output.pooler_output
        vectors.append(torch.nn.functional.normalize(features.float(), dim=1).cpu().numpy())
        if i % 160 == 0:
            print('Encoded', i + len(images), 'of', len(rows))
X = np.vstack(vectors)
assert X.shape == (len(rows), 512) and np.isfinite(X).all()
split_ids, paths, y = np.array(rows).T
train = split_ids == 'train'

# %% Train only the logistic regression weights
classifier = LogisticRegression(C=10, max_iter=2000, random_state=42)
classifier.fit(X[train], y[train])
report = dict(encoder=repo, revision=revision, normalized=True, counts=counts,
              duplicates_removed=len(duplicates), classes=styles)
for split in ['val', 'test']:
    mask = split_ids == split
    predictions = classifier.predict(X[mask])
    metrics = classification_report(y[mask], predictions, labels=styles, zero_division=0, output_dict=True)
    report[split] = dict(metrics=metrics, confusion_matrix=confusion_matrix(y[mask], predictions, labels=styles).tolist())
    print(split, 'accuracy', metrics['accuracy'], 'macro F1', metrics['macro avg']['f1-score'])
joblib.dump(classifier, out / 'style_model.joblib')
saved = joblib.load(out / 'style_model.joblib')
assert np.array_equal(saved.predict(X), classifier.predict(X))
(out / 'metrics.json').write_text(json.dumps(report, indent=2))
np.savez_compressed(out / 'bedroom_index.npz', embeddings=X[train], paths=paths[train], styles=y[train])
