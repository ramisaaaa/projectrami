"""Synthetic route-length ranking experiment. Run after layout_examples.mjs."""
import json
from collections import defaultdict
from itertools import combinations
from pathlib import Path

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

folder = Path(__file__).resolve().parent
rooms = defaultdict(list)
for row in json.loads((folder / 'layout_examples.json').read_text()):
    rooms[row['room']].append(row)

# Split before pairing so layouts of one room never cross splits.
train, holdout = train_test_split(sorted(rooms), test_size=0.30, random_state=42)
val, test = train_test_split(holdout, test_size=0.5, random_state=42)
assert not (set(train) & set(val) or set(val) & set(test) or set(train) & set(test))


def features(row):
    # Furniture centres only. Walking steps are reserved for labels and evaluation.
    door_x = row['door'] - row['width'] / 2
    positions = row['positions']
    bed_x = positions['Bed'][0]
    table = positions.get('Bedside table')
    desk = positions.get('Desk')
    return np.array([
        abs(door_x - bed_x),
        abs(bed_x),
        int(table is not None and (table[0] - bed_x) * (door_x - bed_x) > 0),
        abs(desk[2] + row['depth'] / 2) if desk else 0,
    ])


def fit():
    X, y = [], []
    for key in train:
        for a, b in combinations(rooms[key], 2):
            if a['steps'] == b['steps']:
                continue
            diff = features(a) - features(b)
            # Include both orders to avoid learning which candidate appears first.
            X.extend([diff, -diff])
            y.extend([a['steps'] < b['steps'], b['steps'] < a['steps']])
    model = LogisticRegression(fit_intercept=False, max_iter=1000).fit(X, y)
    return model, len(y) // 2


def evaluate(model, keys):
    wins = baseline = nearest = 0
    for key in keys:
        plans = rooms[key]
        scores = model.decision_function(np.stack([features(p) for p in plans]))
        shortest = min(p['steps'] for p in plans)
        wins += int(plans[int(np.argmax(scores))]['steps'] == shortest)
        closest = min(plans, key=lambda p: features(p)[0])
        nearest += int(closest['steps'] == shortest)
        baseline += int(plans[0]['steps'] == shortest)
    return dict(rooms=len(keys), model_hits=wins, first_layout_hits=baseline,
                nearest_hits=nearest, nearest_accuracy=nearest / len(keys),
                model_accuracy=wins / len(keys), baseline_accuracy=baseline / len(keys))


if __name__ == '__main__':
    model, pairs = fit()
    target = folder / 'layout_ranker.joblib'
    joblib.dump(model, target)
    saved = joblib.load(target)
    assert np.array_equal(model.coef_, saved.coef_)
    report = dict(source='Synthetic, standard furniture, side doors, centred windows',
                  objective='Choose a shortest valid grid route among equally scored layouts',
                  train_rooms=len(train), train_pairs=pairs,
                  validation=evaluate(saved, val), test=evaluate(saved, test))
    print(json.dumps(report, indent=2))
    (folder / 'layout_metrics.json').write_text(json.dumps(report, indent=2))
