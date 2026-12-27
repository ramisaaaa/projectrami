"""Fit per-style distributions of visible furniture centres on the training index."""
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import label, find_objects


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'backend'))


GROUPS = {'Bed': ['bed'], 'Bedside table': ['table', 'night table', 'nightstand'],
          'Desk': ['desk'], 'Wardrobe': ['wardrobe']}


def collect():
    from room_structure import load_segmenter
    import torch
    torch.set_num_threads(1)
    torch.set_grad_enabled(False)
    processor, network = load_segmenter()
    ids = {name: [int(i) for i,v in network.config.id2label.items() if v.strip() in labels]
           for name,labels in GROUPS.items()}
    rows = []
    with np.load(ROOT/'ml/bedroom_index.npz', allow_pickle=False) as data:
        paths, styles = data['paths'], data['styles']
    for n, (path,style) in enumerate(zip(paths,styles)):
        with Image.open(ROOT/'Pinterest Interior Design Images and Metadata'/path) as f:
            photo = ImageOps.exif_transpose(f).convert('RGB')
        scores = network(**processor(images=photo, return_tensors='pt')).logits[0]
        grid = scores.argmax(0).numpy()
        row = {'style': str(style)}
        for name, group in ids.items():
            labels, count = label(np.isin(grid,group))
            if not count:
                continue
            counts = np.bincount(labels.ravel())[1:]
            best = counts.argmax()
            if counts[best] < grid.size*.006:
                continue
            y,x = find_objects(labels)[best]
            row[name] = [(x.start+x.stop)/(2*grid.shape[1]),(y.start+y.stop)/(2*grid.shape[0])]
        rows.append(row)
        if n%50==0:
            print(n, flush=True)
    return rows


def train(rows):
    from sklearn.mixture import GaussianMixture
    result = {}
    for style in sorted({r['style'] for r in rows}):
        subset = [r for r in rows if r['style']==style]
        model = {}
        for name in GROUPS:
            points = [r[name] for r in subset if name in r]
            # Pool sparse labels across styles. No invented examples for missing classes.
            sample = points if len(points)>=10 else [r[name] for r in rows if name in r]
            components = []
            if len(sample)>=2:
                fit = GaussianMixture(n_components=2 if len(sample)>=16 else 1,
                    covariance_type='diag',reg_covar=.008,random_state=42).fit(sample)
                components = [[float(w),*m.tolist(),*v.tolist()] for w,m,v in
                              zip(fit.weights_,fit.means_,fit.covariances_)]
            model[name] = dict(count=len(points), total=len(subset), pooled=len(points)<10,
                               components=components)
        result[style] = model
    return result


if __name__=='__main__':
    dataset = ROOT/'ml/.cache/training-centres.json'
    if '--collect' in sys.argv:
        dataset.write_text(json.dumps(collect()))
        sys.exit(0)
    result = train(json.loads(dataset.read_text()))
    for key,group in result.items():
        print(key,{name:v['count'] for name,v in group.items()})
    (ROOT/'frontend/src/photoPlacement.json').write_text(json.dumps(result,indent=2)+'\n')
