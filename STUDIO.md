# Bedroom studio

On this Mac, double-click **start-studio.command** in the project folder. The app uses the existing Python environment, model caches, Node dependencies and dataset. Leave its terminal open. If the services are already running, visit [the studio](http://localhost:5173/#studio).

## Photo to design

1. In **Room**, upload a JPEG or PNG or choose **Empty room** or **Furnished room** under **Sample bedrooms**. Set dimensions in metres and select a style. For a room without a photo, choose **Design room**.
2. Check detected furniture and correct any mistakes before **Build 3D room**. Building confirms the list. Rebuilding resets furniture edits. **Camera & openings** contains the alignment controls.
3. In **Design**, enter a request such as “Keep my bed. Add a desk by the window.” Choose **Create proposals**. The planner understands a limited set of commands.
4. In **Furniture**, add pieces to a fitted photo, select existing pieces, drag them or adjust the position and size sliders. Use **Adjust rectangle** for keyboard selection of an area.
5. Return to **Photo angle** for photo rendering. Choose **Render my layout**, select the surfaces and furniture to change, then **Generate AI version**. Download before leaving the photo session. **Edit original photo** in Design works independently of the 3D layout.

## Add furniture

Select a photo and set the dimensions. If the scan finds no furniture, the app proposes an editable layout in the selected style. Check the detection list because a missed item can look like an empty room to the model. If measurements change, rebuild from the photo. For a furnished bedroom, confirm detections and choose **Build 3D room from photo**.

In **Add furniture**, select an item and one of two methods.

- **AI placement** uses a model trained on bedroom photos. Click **Find a place** to add the piece without moving your existing 3D furniture.
- **Draw a shape** lets you trace a freehand outline on the photo using a finger or mouse. Include the full height and width of the item and its floor contact. Release to close the outline, then select **Fit inside shape**. The outline limits placement. It does not change the 3D mesh into a custom shape.

**Not enough space** means no candidate passed the checks in the current view. Check the measurements, choose a larger region or move another piece. The editor supports one of each modelled type. Use **Render my layout** in photo angle to make a downloadable image. Direct photo retouching is separate and does not check dimensions.

## What is estimated

The editor assumes an upright rectangular room with one principal door and one principal window. Opening markers show their estimated position. The photo session supports one bed, one bedside table, one wardrobe and one desk. Existing geometry is fitted with standard sizes. A hidden wall, slanted ceiling, exact camera calibration, large mirrors and partly hidden items cannot be reliably inferred. Inspect the preview for clipping, scale and actual walking space. A single view is not a measured floor plan.

The depth estimator, detector, segmentation, diffusion and ControlNet weights are pretrained. The project's trained style classifier recognises styles. Its separate layout ranker estimates a walking-route preference from synthetic layouts. The placement model learns style-specific furniture frequencies and visible image positions from detector outputs. Photo fitting combines those preferences with geometry and rules, with ranked layout candidates as a preference when available. The final image uses generative inpainting. Seams, duplicated edges, missed pieces and changed details are possible.

## Local operation

The Python server listens on 127.0.0.1:8000. Vite proxies requests on localhost:5173. The launcher uses existing local files and runs Python offline. It does not deploy, upload a dataset or install packages. The photo workflow requires these services and is not a standalone static Vercel deployment. Check model terms and image rights before any public release.

For the additions in this version, use the existing project environment and run `ml/.venv/bin/python -m pip install -r ml/requirements.txt` and `ml/.venv/bin/python ml/download_depth.py` if missing. The existing renderer is installed by `ml/.venv/bin/python ml/download_renderer.py`. See LEARNING.md for the earlier detector, segmenter and training setup. To run tests, use `ml/.venv/bin/python -m unittest discover -s backend` from the project root and `node --test tests/*.test.js`, `npm run lint` and `npm run build` inside frontend.

## Furniture and finishes

Use **Furniture** to add a chair, bench, plant, floor lamp or bookshelf. With a fitted photograph choose **Auto placement** or **Draw a shape**. The added catalog entries use geometry checks. Use **Design** for **Rug** and **Wallpaper & paint**. Rugs are centred in the 3D view. In photo edits, a detected rug retains its original shape and receives the chosen tint.

**Render my layout** offers **Download 3D view** and **Generate AI version**. Use **Keep existing furniture** for additions. The current image model can change details inside edited areas. The software fallback represents wallpaper as a flat finish.

## Empty bedroom sample

Choose **Room → Empty room**. This AI-generated reference runs through the same detection and automatic furnishing steps as a user upload. Try changing **Desired style** before manual edits. Choose **Render my layout → Generate AI version** to render the current layout. The default test dimensions are 4 × 5 × 2.7 m and are estimates.

## Design proposals and rendering

Open **Design** after the scan. For an empty room, choose **Compare designs**. Selecting a proposal updates the editable room. To change a plan, enter a request and choose **Create proposals**. The three alternatives use the same furniture inventory. Where the room limits placement, they vary lighting and finishes. **Keep my current palette** applies across the alternatives.

Basic commands run directly. More conversational requests use the local Qwen2.5-1.5B-Instruct checkpoint. Review suggested actions and dismiss unwanted ones before generating. A short command such as “Add a chair” also works offline without the checkpoint. Restore the pinned model on another computer with `ml/.venv/bin/python ml/download_language.py`. Its Apache 2.0 license is downloaded beside the weights. The model runs locally without a cloud key.

Select **Render my layout** and **Generate AI version** for each chosen proposal. Drag the divider or focus it and use the arrow keys. Reopening the dialog keeps two previous renders for the current camera session. Download before replacing the photo or leaving the editor. The largest output dimension for a photo is 2048 pixels. New details are generated at a smaller resolution, then blended into the source.

## Verification

Run `ml/.venv/bin/python -m unittest discover -s backend` from the project root. In frontend run `node --test tests/*.test.js`, `node tests/studio-smoke.mjs`, `npm run lint` and `npm run build`. The smoke test checks React markup, while the unit tests check geometry, instructions, model output validation and compositing.

## Decor and preferences

In **Design** or **Furniture**, open **Decor & accessories**. The empty-room sample uses the current theme's accessory set. A furnished photo starts with optional accessories off. **Reset to theme** clears manual accessory and fabric-colour overrides. Artwork and mirrors need clear space on the back wall. Curtains need a window. Books and a vase require a desk or bedside table.

Try “Add a desk by the window and curtains. Use sage curtains, blue cushions and warm lighting. No mirror.” The preview uses approximate geometry. Mirrors are decorative. An exclusion can suppress a planned accessory but cannot guarantee removal of an object already in a photograph.

The renderer retains two recent versions in the open session. **View saved render** reuses an exact match. Avoid changing the camera or lighting if you want to reuse a result. The first request after an idle period may take longer while model weights reload.

## Portfolio demo

Use frontend as the Vercel project root. Its vercel.json selects npm run build:demo and dist-demo. This build always opens the demo. It does not connect to the Mac or accept uploads. For a local static preview run npm run build:demo then npm run preview -- --outDir dist-demo from frontend.

Use /#demo or /#demo/boho during local development. The normal app stays open when AI is unavailable. Watch demo opens a 36-second silent walkthrough including a 3D orbit, photo camera view and saved AI render on demand. The five saved designs and approximate 3D layouts are independent. Editing a layout leaves the saved PNG unchanged. Refresh clears edits.
