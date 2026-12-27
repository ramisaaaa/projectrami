# Ranking bedroom layouts by walking distance

## Research question

Can a linear model select a short route to the bed among valid arrangements with equal design scores?

## Method

The existing rule-based generator produced 1,540 candidates in 520 synthetic rectangular rooms. Widths ranged from 3.9 to 6.4 m and depths from 4.6 to 6.5 m at 0.1 m intervals. The window was centred. The back door was 0.85 m from either corner. Furniture came from the editor’s standard bedroom set. The experiment used no 3D-FRONT data or human preferences.

The existing breadth-first search on a 10 cm grid measured a route for a 60 cm wide walker. For each pair with unequal route lengths, the shorter route was labelled preferable. A logistic regression model learned from differences in four features: horizontal bed-to-door separation, bed offset from the room centreline, bedside table on the door side, and desk distance from the back wall. Each comparison was included in both directions. At inference, the largest linear score wins.

Rooms were split before pairing with random seed 42. Training used 364 rooms and 806 distinct comparisons. A hit means the selected layout attained the minimum route length among the candidates, including ties.

| Selection method | Validation | Test |
|---|---:|---:|
| First layout in original rule ranking | 37/78 | 39/78 |
| Smallest horizontal bed-to-door separation | 51/78 | 47/78 |
| Learned pairwise ranker | 78/78 | 78/78 |
| Direct minimum of computed route lengths | 78/78 | 78/78 |

The nearest-bed baseline was added after observing the initial model results. The direct minimum is exact by construction and already available from the route calculation.

## Interpretation and limitations

The model reproduced a narrow synthetic objective within this generator. The splits share the same furniture, placement templates and rules. No conclusion about real user satisfaction, visual quality or performance in unfamiliar homes follows. The direct minimum is sufficient for this objective. Future work could replace route-derived labels with explicit preferences from consenting participants. The website runs the exported model locally to break ties among the highest-ranked valid layouts. The visible scores still come from the design rules. The original order is preserved when the weights are unavailable or there is a unique winner. The app also allows rooms beyond the synthetic training range, where performance is unverified.

The JavaScript and Python implementations agreed on the first choice in all 520 synthetic rooms. Across 1,540 candidates the maximum absolute score difference was below 1e-10. This checks implementation consistency only.

## Reproduction

From the project root, with frontend dependencies and the project ML environment installed, run:

```sh
node ml/layout_examples.mjs
ml/.venv/bin/python ml/train_layout.py
ml/.venv/bin/python ml/export_layout.py
```

This regenerates layout_examples.json, layout_ranker.joblib and layout_metrics.json in ml/. The script reloads the saved weights before evaluation.
