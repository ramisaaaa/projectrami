# An AI Interior Designer · Bedroom Studio

Turn a bedroom photo, room measurements and a written brief into design proposals you can explore in 3D. Adjust furniture placement, check the camera angle and compare a generated design with the original photo.

**[Watch the 36-second walkthrough](frontend/public/tour.mp4)** · [Run the demo](#run-the-portfolio-demo) · [Model results](#training-and-evaluation) · [Studio guide](STUDIO.md)

| Empty bedroom | Scandinavian design |
| --- | --- |
| ![Empty bedroom with a window on the left](frontend/public/bedrooms/empty.png) | ![Saved Scandinavian design with the bed on the back wall and wardrobe on the right](frontend/public/demo/scandinavian.png) |

The sample uses an AI-generated empty bedroom and estimated dimensions of **4 × 5 × 2.7 m**. The image on the right is a saved AI render.

## What can I try?

| Feature | Static portfolio | Full local studio |
| --- | --- | --- |
| Five styles, before-and-after comparison and video | Yes | Yes, via `/#demo` |
| Move, rotate and resize furniture in 3D | Sample layouts | Custom rooms and fitted photos |
| Upload a photo and review detections | — | Yes |
| Interpret instructions and compare three proposals | — | Yes |
| Retrieve reference bedrooms and generate new images | — | Requires local data and models |

Choose **Scandinavian**, **Boho**, **Industrial**, **Minimalist** or **Modern**. The portfolio runs in the visitor's browser even when the development computer is off. Its 3D edits stay in memory until refresh. The saved images remain unchanged.

## From a photo to a design

> Give me a Scandinavian bedroom with warm lighting, blue cushions and a reading nook. Keep my bed and leave the window clear.

1. **Scan the room.** Upload an empty or furnished bedroom and enter its width, depth and height. Detection starts on upload. Review the furniture labels, opening positions and estimated camera before building the room.
2. **Review the brief.** Choose a style and describe what to keep, add or change. Review proposed actions and optionally lock the current colour palette.
3. **Compare three proposals.** The planner checks candidate positions against the room boundaries, furniture and door clearance. In tight rooms the options may differ mainly in finishes and lighting.
4. **Edit in 3D.** Drag, rotate or resize pieces. Try automatic placement or draw a region on the photo to constrain a new item. Add a rug, curtains, artwork, mirrors, plants or cushions.
5. **Render and compare.** Orbit the scene or return to the estimated photo angle. Download the 3D view or generate an AI version, then drag the comparison slider to inspect the changes.

## Technology stack

| Layer | Technologies | Role |
| --- | --- | --- |
| Interface | React 19, JavaScript, CSS, Vite | Photo upload, editable brief, design controls and comparison slider |
| 3D graphics | Three.js, React Three Fiber, WebGL | Parametric furniture, lighting, materials, camera controls and scene capture |
| Local API | Python, `http.server.ThreadingHTTPServer` | Upload validation, JSON responses and local inference |
| Computer vision | PyTorch, Hugging Face Transformers, OpenCV, Pillow | Detection, segmentation, depth estimation and image processing |
| Geometry and ML | NumPy, SciPy, scikit-learn, Joblib | Camera fitting, similarity search, model training and serialization |
| Image generation | Hugging Face Diffusers, Accelerate, Safetensors | Depth-guided rendering, masked inpainting and instruction-based edits |
| Testing and delivery | Node.js test runner, Python unittest, Oxlint, Vite, Vercel configuration | Automated checks and static portfolio builds |

## Computer vision and 3D reconstruction

The backend extracts several different kinds of evidence from one photograph. The frontend combines them with the measurements supplied by the user.

| Stage | Implementation | Output |
| --- | --- | --- |
| Object detection | [YOLOS Tiny](backend/furniture_detector.py) | Pixel bounding boxes and confidence scores for supported objects such as beds, chairs and benches |
| Semantic segmentation | [SegFormer B0 trained on ADE20K](backend/room_structure.py) | Pixel labels for walls, floor, ceiling, doors, windows and other scene regions |
| Relative depth | [Depth Anything V2 Small](backend/reconstruct.py) | A map of which surfaces appear nearer or farther away |
| Camera fitting | [OpenCV and SciPy](backend/reconstruct.py) | Canny edges, Hough line segments and scene evidence help estimate camera position, rotation and field of view |
| Room fitting | [Three.js projection and geometry](frontend/src/photoScene.js) | Camera rays intersect the rectangular room to position openings and fit editable furniture |

All three vision networks are **pretrained**. Depth is relative. The user's measurements provide scale. A hidden corner, an occluded door or a mirror can lead to an incorrect fit, so the studio exposes corrections before rendering.

## How the AI makes design decisions

| Component | Origin | Responsibility |
| --- | --- | --- |
| CLIP ViT-B/32 | Pretrained, frozen | Encodes photos and text into a shared feature space |
| Bedroom style classifier | Trained in this project | Logistic regression predicts one of five styles from a 512-dimensional CLIP image vector |
| Photo placement model | Fitted in this project | Furniture frequencies and Gaussian mixtures estimate where pieces tend to appear in images of each style |
| Layout ranker | Trained in this project | Pairwise logistic regression ranks eligible layouts by a learned preference for shorter walking routes |
| Instruction parser | Handwritten rules and pretrained Qwen2.5-1.5B-Instruct | Handles simple commands directly and translates conversational requests into reviewable actions |
| Layout generator | Geometry and handwritten rules | Proposes positions, rejects collisions and checks clearances |
| Stable Diffusion 1.5 + ControlNet Depth | Pretrained | Uses the scene view, depth and masks to guide image generation and inpainting |
| InstructPix2Pix | Pretrained | Provides a separate path for editing the original photograph from text |

**Reference matching.** [The retrieval service](backend/inspiration.py) filters the training index by the requested style, embeds the written brief with CLIP and ranks images by cosine similarity. The top three references supply examples and colour palettes. The style classifier alone cannot place furniture.

**Placement.** [The photo placement model](ml/train_photo_placement.py) learns from automatically extracted image regions. Its coordinates describe where objects appear in a photograph. [The placement code](frontend/src/placementModel.js) combines those preferences with camera projection and space checks. “Not enough space” means the search found no valid candidate under the current constraints.

**Rendering.** [The editor](frontend/src/LayoutRender.jsx) captures the camera view, depth map and masks. [The renderer](backend/layout_render.py) uses these to guide diffusion. The editable geometry remains available separately from the generated pixels. A render can change details, duplicate edges or miss objects.

## Training and evaluation

### Bedroom style recognition

Source: [Interior Design Images & Metadata on Kaggle](https://www.kaggle.com/datasets/galinakg/interior-design-images-and-metadata), a collection of Pinterest-sourced images. This experiment uses bedrooms only.

[Training script](ml/train.py) · [Kaggle notebook](ml/bedroom_style.ipynb) · [Classification reports and confusion matrices](ml/metrics.json)

The pipeline remaps the original CSV paths, corrects image orientation and compares decoded RGB pixels across training, validation and test splits. It keeps the first occurrence, prioritizing training, and removes **33 exact duplicates**. Resized or cropped copies can still remain.

CLIP produces normalized embeddings. Only the scikit-learn logistic regression classifier is fitted on the 548 training examples. The script saves `style_model.joblib` and a training-only retrieval index, `bedroom_index.npz`.

| Split | Bedrooms | Accuracy | Macro F1 |
| --- | ---: | ---: | ---: |
| Training | 548 | — | — |
| Validation | 131 | 59.54% | 0.568 |
| Test | 169 | 67.46% | 0.663 |

Industrial had the strongest test F1 (0.907) and Minimalist the weakest (0.500). These scores measure agreement with dataset style labels. They do not measure the quality of generated rooms.

### Furniture layout ranking

[Experiment design](ml/LAYOUT_EXPERIMENT.md) · [Training code](ml/train_layout.py) · [Saved results](ml/layout_metrics.json)

The rule-based generator produced **1,540 candidates across 520 synthetic rooms**. A breadth-first search measured routes to the bed on a 10 cm grid for a 60 cm wide walker. Rooms were split before creating training pairs. The ranker learned from 806 comparisons across 364 training rooms.

| Selection method | Validation, 78 rooms | Test, 78 rooms |
| --- | ---: | ---: |
| First eligible layout | 37/78 | 39/78 |
| Nearest-distance baseline | 51/78 | 47/78 |
| Trained ranker | 78/78 | 78/78 |

A hit means the chosen candidate tied for the shortest valid route among equally scored layouts. The experiment used standard furniture and constrained opening positions. It does not establish performance in real homes or measure human design preferences.

## Run the portfolio demo

With Node.js and npm installed, run these commands from the repository root.

```sh
cd frontend
npm ci
npm run build:demo
npm run preview -- --outDir dist-demo
```

Open the URL printed by Vite. Choose **Watch demo** to start the video or **Edit in 3D** to explore the room. No Python server, dataset or model download is required for this build.

For **Vercel**, import the repository with `frontend` as the project root. [vercel.json](frontend/vercel.json) selects `npm run build:demo` and publishes `dist-demo`. This configuration serves the static portfolio only.

## Full local studio

The full workflow needs additional assets. The repository excludes the original dataset, model caches, local Python environment and trained Joblib files. The exported browser ranking and placement parameters are included.

1. Run `npm ci` inside `frontend`. From the repository root, create the Python environment.

   ```sh
   python3 -m venv ml/.venv
   source ml/.venv/bin/activate
   python -m pip install -r ml/requirements.txt
   ```

2. For training and retrieval, place the three CSV files and `bedroom/<style>/` folders under `Pinterest Interior Design Images and Metadata/` at the project root. Run `python ml/train.py` or use the Kaggle notebook and copy the exported classifier and index into `ml/`.
3. Restore the YOLOS, SegFormer and CLIP model folders in `ml/.cache/` using the checkpoint details in [LEARNING.md](LEARNING.md). The [depth](ml/download_depth.py), [language](ml/download_language.py), [photo editor](ml/download_editor.py) and [renderer](ml/download_renderer.py) scripts fetch additional weights for their respective features. Review model terms and storage requirements before downloading.
4. On a configured Mac, run [start-studio.command](start-studio.command). Alternatively, start `python backend/server.py` in the activated environment and `npm run dev` inside `frontend` in a second terminal. Open [the studio](http://localhost:5173/#studio). Vite proxies API requests to `127.0.0.1:8000`.

The full homepage and furnished sample also use local reference photos excluded from Git. The empty sample is included. See [STUDIO.md](STUDIO.md) for editing controls and known limitations.

## API and tests

[The local server](backend/server.py) exposes the following routes.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/bedrooms` | Count locally available bedrooms by style |
| POST | `/api/design-brief` | Validate inputs and analyze the room photo |
| POST | `/api/interpret` | Interpret a written design request |
| POST | `/api/style` | Classify a bedroom image |
| POST | `/api/inspiration` | Retrieve matching references |
| GET / POST | `/api/photo-edit` | Check availability or edit a photo |
| POST | `/api/layout-render` | Generate an image from the fitted layout |

Run the checks from the repository root after installing dependencies.

```sh
ml/.venv/bin/python -m unittest discover -s backend
cd frontend
node --test tests/*.test.js
node tests/studio-smoke.mjs
npm run lint
npm run build
npm run build:demo
```

## Data and model attribution

The original Pinterest images and pretrained weights are excluded from this repository. Each dataset, image and model has its own usage terms. Review the source permissions before redistributing assets or hosting inference publicly. The local Python server is intended for development.
