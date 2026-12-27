"""Fit an upright rectangular bedroom to semantic regions and relative inverse depth."""
from base64 import b64encode
from functools import lru_cache
from io import BytesIO
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy.optimize import least_squares


@lru_cache(maxsize=1)
def depth_model():
    from transformers import DepthAnythingForDepthEstimation
    folder = Path(__file__).resolve().parents[1] / 'ml/.cache/depth-small'
    return DepthAnythingForDepthEstimation.from_pretrained(
        folder, local_files_only=True, use_safetensors=True).eval()


def depth_map(photo):
    import torch
    w, h = photo.size
    size = tuple(max(14, round(n * 518 / max(w, h) / 14) * 14) for n in (w, h))
    pixels = np.array(photo.resize(size, Image.Resampling.BICUBIC)) / 255.
    pixels = (pixels - [.485, .456, .406]) / [.229, .224, .225]
    with torch.inference_mode():
        raw = depth_model()(pixel_values=torch.tensor(pixels, dtype=torch.float32)
                            .permute(2, 0, 1).unsqueeze(0)).predicted_depth[0].numpy()
    lo, hi = np.percentile(raw, [1, 99])
    return cv2.resize(np.clip((raw-lo)/max(hi-lo, 1e-6), 0, 1), (512, 512))


def png(array):
    buf = BytesIO()
    Image.fromarray(array.astype('uint8')).save(buf, 'PNG')
    return 'data:image/png;base64,' + b64encode(buf.getvalue()).decode()


def line_samples(photo):
    # Long non-vertical architectural edges should converge toward one of two vanishing points.
    small = photo.copy()
    small.thumbnail((800, 800))
    w, h = small.size
    edges = cv2.Canny(np.asarray(small.convert('L')), 50, 140)
    lines = cv2.HoughLinesP(edges, 1, np.pi/360, 30, minLineLength=max(w,h)*.14, maxLineGap=8)
    if lines is None:
        return np.empty((0, 4))
    rows = lines.reshape(-1, 4) / h
    a, b, c, d = rows.T
    rows = rows[np.abs(d-b) < np.abs(c-a)*1.6][:45]
    return rows - [w/(2*h), .5, w/(2*h), .5]


def fit(photo, depth, classes, dimensions):
    width, length, height = dimensions
    aspect = photo.width/photo.height
    grid = np.s_[4::10, 4::10]
    label = classes[grid]
    y, x = np.mgrid[4:512:10, 4:512:10]
    keep = (label > 0) & (label < 4)
    sparse = keep.sum() < 80
    if sparse:
        keep[:] = True
    u, v = (x[keep]/512-.5)*aspect, .5-y[keep]/512
    measured = depth[grid][keep]
    tags = label[keep]
    a, b, c, d = line_samples(photo).T
    line_angle = np.arctan2(d-b, c-a)
    start = [0, .34, min(1.45, height*.65), 0, 10, 60 if aspect > 1 else 75]
    bounds = ([-.48, -.48, .55, -65, -28, 32], [.48, .485, height-.12, 65, 48, 104])

    def error(params):
        px, pz, eye, yaw, down, fov = params
        yaw, down, fov = np.deg2rad([yaw, down, fov])
        f = .5/np.tan(fov/2)
        sy, cy, sp, cp = np.sin(yaw), np.cos(yaw), np.sin(down), np.cos(down)
        forward = cp + v/f*sp
        dx, dy, dz = cy*u/f + sy*forward, cp*v/f-sp, sy*u/f - cy*forward
        # Largest reciprocal intersection distance gives the first wall hit.
        walls = np.maximum.reduce([dx/((.5-px)*width), -dx/((.5+px)*width),
                                   dz/((.5-pz)*length), -dz/((.5+pz)*length)])
        floor, ceiling = -dy/eye, dy/(height-eye)
        inv = np.maximum.reduce([walls, floor, ceiling])
        expected = np.select([tags == 1, tags == 2, tags == 3], [walls, floor, ceiling], default=inv)
        delta = inv-inv.mean()
        scale = max(0, delta @ (measured-measured.mean()) / (delta @ delta + 1e-6))
        residual = scale*delta + measured.mean()-measured
        def vanishing(horizontal, forward_axis):
            vx = f*horizontal - a*cp*forward_axis
            vy = -f*sp*forward_axis - b*cp*forward_axis
            return np.abs(np.sin(line_angle - np.arctan2(vy, vx)))
        edges = np.minimum(vanishing(-sy, cy), vanishing(cy, sy))
        prior = (params-start) / [.35, .28, .5, 40, 25, 22]
        return np.r_[residual, 2.5*(inv-expected), 3*edges, np.repeat(.11*prior, 12)]

    fits = [least_squares(error, [*start[:3], angle, *start[4:]], bounds=bounds,
                          loss='soft_l1', f_scale=.09, max_nfev=45) for angle in (-32, 0, 32)]
    best = min(fits, key=lambda fit: fit.cost)
    pose = {key: round(float(value), 4) for key, value in zip(
        ['x', 'z', 'eye', 'yaw', 'down', 'fov'], best.x)}
    return pose, sparse or len(a) < 3


def reconstruct(photo, brief, labels, names):
    depth = depth_map(photo)
    classes = np.zeros_like(labels, dtype=np.uint8)
    groups = [('wall',), ('floor', 'rug'), ('ceiling',), ('windowpane','window'),
              ('door','screen door'), ('bed',), ('wardrobe',), ('desk',), ('night table','table')]
    for i, group in enumerate(groups, 1):
        classes[np.isin(labels, [int(k) for k,v in names.items() if v.strip() in group])] = i
    pose, weak = fit(photo, depth, classes, [brief[k] for k in ('width','depth','height')])
    regions = {}
    for index, name in enumerate(['window','door','bed','wardrobe','desk','bedside table'], 4):
        n, _, stats, _ = cv2.connectedComponentsWithStats((classes == index).astype('uint8'))
        if n < 2:
            continue
        x,y,w,h,area = stats[1:][np.argmax(stats[1:,4])].tolist()
        if area < 512**2 * .006:
            continue
        box = [x/512,y/512,(x+w)/512,(y+h)/512]
        regions[name] = box
        if index >= 6 and brief['furniture'] is not None and not any(i['name']==name for i in brief['furniture']):
            brief['furniture'].append(dict(name=name, score=None, box=[
                round(value*dim) for value,dim in zip(box, photo.size*2)]))
    # A rug is a floor plane for camera fitting, but an existing textile for editing.
    encoded = classes*25
    encoded[np.isin(labels,[int(k) for k,v in names.items() if v.strip()=='rug'])] = 60
    return dict(pose=pose, weak=weak, regions=regions, depth=png(32+depth*223),
                surfaces=png(encoded), aspect=photo.width/photo.height)
