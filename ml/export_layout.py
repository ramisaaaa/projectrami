"""Export the trained linear ranker without shipping a Python pickle to browsers."""
import json
from pathlib import Path
import joblib

folder = Path(__file__).resolve().parent
model = joblib.load(folder / "layout_ranker.joblib")
if (model.coef_.shape != (1, 4) or model.classes_.tolist() != [False, True]
        or model.intercept_[0] != 0):
    raise ValueError("Unexpected layout model. Check the browser feature mapping.")
target = folder.parent / "frontend/public/layout-ranker.json"
target.write_text(json.dumps({"version": 1, "weights": model.coef_[0].tolist()},
                             indent=2, allow_nan=False) + "\n")
