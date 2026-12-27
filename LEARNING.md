# AI Interior Designer — Learning log

## Project inspection

The dataset contains 881 bedroom JPGs across five styles before duplicate checks. The CSV paths need remapping. The licence remains unverified.

## Phase 1, Step 1 — Check Node.js and npm

We checked that the terminal can run both tools before setting up the 3D room project. Node.js runs JavaScript outside the browser, including development tools like Vite. npm manages project packages and runs scripts.

To repeat the check, open Terminal and run each command separately.

| Command | Observed output |
| --- | --- |
| `node --version` | `v26.15.1` |
| `npm --version` | `11.21.3` |

Both commands succeeded. Only this log was created. No packages were installed and the dataset was untouched.

## Phase 1, Step 2 — Start the React frontend

Created frontend/ with Vite's React JavaScript template and installed dependencies with npm install. Vite serves the app locally and updates it when we save edits.

The browser loads index.html. Its root element is where src/main.jsx mounts the App component from src/App.jsx. The component remembers a count with useState and updates it when clicked. CSS files control appearance. package.json lists scripts and dependencies.

From projectrami, run `cd frontend` then `npm run dev` to restart. Open the printed URL and click “Count is 0” once. Expect “Count is 1”.

The sandbox blocked registry lookup. Retrying with network access worked. npm run build passed and the server returned the HTML and App module. Browser access was unavailable, so the click test remains unverified.

## Phase 1, Step 3 — Our first custom React component

Replaced the demo counter and logos with a static Scandinavian bedroom preview. In frontend/, src/App.jsx returns JSX describing the page. Each className connects an element to a CSS selector. src/index.css defines shared colours and src/App.css controls layout, switching to one column at 760px or below. index.html sets the tab title. public/favicon.svg is our house mark and public/bedroom.svg is a flat illustration for now.

Run npm run build and npm run lint inside frontend. Both passed, and the local server returned the new title. To test visually, open http://localhost:5173/ and narrow the window. The illustration should move below the text.

## Phase 1, Step 4 — Prepare for 3D

Ran `npm install three @react-three/fiber` in frontend. package.json lists the libraries and package-lock.json records resolved versions. The page still shows the illustration.

Three.js represents the scene and camera and renders the camera's view. React Three Fiber lets us describe the scene in JSX inside Canvas. We'll use one unit per metre, X for width, Y for height and Z for depth. A floor centred at the origin lies in the XZ plane at Y = 0.

Verify with `npm ls three @react-three/fiber --depth=0` in frontend. Installed three 0.188.0 and Fiber 9.8.2. Imports, empty Scene creation, build and lint passed. Browser rendering comes in Step 5. npm flagged an unapproved fsevents install script and Node warned about a deprecated CommonJS import in the dependency chain. Neither blocked the checks.

## Phase 1, Step 5 — First 3D floor

Added frontend/src/Room.jsx. Canvas provides the camera and lights illuminate a box with a pale oak colour. Its dimensions are [4, 0.16, 5] metres. The centre sits at Y = −0.08 so the top is exactly Y = 0. App.jsx now mounts Room and App.css sizes its pale blue preview.

Visit http://localhost:5173/ and check that the full slab appears from above. Lint, build, server response and camera framing checks passed. Vite warned about bundle size. Browser rendering remains visually unverified because the browser connection was unavailable.

## Phase 1, Step 6 — Bedroom walls

Added Walls in frontend/src/Room.jsx and aimed the camera higher to frame the room. Two chalk-white boxes stand outside the 4 × 5 m dark floor. The open sides let us see inside. Each wall is 2.7 m tall and 0.12 m thick. Its centre is at Y = 1.35, so its base meets Y = 0. The back wall extends 0.12 m to cover the left corner.

Lint, build, wall alignment and camera framing checks passed. Vite still warns about bundle size. At http://localhost:5173/ check for a continuous corner and both open sides at wide and narrow widths. Visual verification pending.

## Phase 1, Step 7 — Camera controls

Added CameraControls in frontend/src/Room.jsx using Three.js OrbitControls. useThree supplies the camera, renderer and redraw function. useEffect connects the controls and cleans up listeners when removed. The camera orbits a point one metre above the floor, zooms between 3 and 18 m and pans horizontally up to 2 m. Changes trigger a redraw on demand.

At http://localhost:5173/ drag to orbit, scroll to zoom and Shift-drag to pan. Reload to reset. Lint, build and programmatic camera checks passed. Browser gestures remain unverified. Vite still warns about bundle size.

## Phase 1, Step 8 — Editable room dimensions

App.jsx owns width, depth and height in React state. Three range inputs change them in 0.1 m increments. App.css styles the controls. Room.jsx receives the values as props, recalculates floor and wall geometry and widens the view for larger rooms. Area is derived from width × depth, so it needs no separate state.

Test at http://localhost:5173/ by changing width to 6 m with depth at 5 m. Expect 30 m². Changing height should leave area unchanged. Refresh restores 4 × 5 × 2.7 m. Lint and build passed. Checked alignment and default camera framing at 845 sizes programmatically. Browser gestures unverified. Existing bundle size and Node dependency warnings remain.

## Phase 1, Step 9A — Build a doorway

In frontend/src/Room.jsx, BackWall replaces the solid back wall with three Block components surrounding a gap. The group origin sits at the bottom centre of the doorway, 0.85 m from the right edge. Local coordinates keep the oak-coloured frame and fixed open blue door together. Two 5 cm side pieces leave 90 cm clear through the wall. The opening height is capped at 2.1 m and leaves at least 15 cm above it.

Orbit to see through the opening. Change width and depth to check alignment, then lower the ceiling to 2 m and check the 1.85 m opening. Lint and build passed with the existing bundle warning. Checked wall and frame geometry for 3,843 combinations. Browser appearance unverified.

## Phase 1, Step 9B — A window in the left wall

In frontend/src/Room.jsx, LeftWall uses four blocks around a centred opening. The window spans Z because the wall runs front to back. Its bottom is 0.85 m above the floor. The opening is up to 1.8 × 1.4 m, leaving at least 0.3 m on each side and 0.2 m above. A nested group holds the oak-coloured frame, centre divider and blue glass. The projecting sill sits below it. Transparent material with opacity 0.3 blends the glass with the view behind it.

Orbit around the left wall. Set depth and height to 2 m and check that the frame fits a 1.4 × 0.95 m opening. Lint and build passed with the existing bundle warning. Geometry checks passed for 3,843 combinations. Browser rendering remains unverified.

## Phase 1, Step 10A — Wood texture

frontend/src/wood.js generates a 1024 × 1024 RGBA tile with ten rows of walnut-coloured boards. frontend/src/Room.jsx maps it onto the top face only. UV coordinates locate pixels on the surface. Repeating the 2 m tile width / 2 and depth / 2 times keeps each board 20 cm wide. Roughness 0.68 gives a satin finish.

Zoom in at http://localhost:5173/ and change depth from 5 to 6 m. Expect 25 then 30 rows, with the same board width. Lint, build, face orientation and UV scale checks for 3,721 sizes passed. Vite still warns about bundle size. Visual rendering unverified.

## Phase 1, Step 10B — Daylight and shadows

In frontend/src/Room.jsx, Canvas enables shadows. Daylight combines diffuse hemisphere lighting with warm directional sunlight from the left. Solid blocks cast and receive shadows, the floor receives them and the glass stays out of the shadow map. This approximates daylight without simulating refraction or bounced light.

At http://localhost:5173/ use the default dimensions and orbit above the floor. Look for the window divider's shadow between two patches of light. The open door can intercept the beam in small rooms. Lint and build passed with the existing size warning. Ray and shadow camera checks passed for 27 window configurations. Browser appearance remains unverified.

## Phase 2, Step 11 — Bed frame

In frontend/src, Bed.jsx groups four legs, two rails, a footboard, a headboard and 14 slats. Block.jsx now supplies the reusable box for Room.jsx and Bed.jsx. Room positions the frame relative to the back wall. App.jsx checks a fixed placement rule and shows a message below 3.4 m width or 2.3 m depth. This is geometry, not a trained layout model.

At http://localhost:5173/ orbit around the default frame, reduce width to 3.3 m and restore it to 3.4 m. Repeat with depth at 2.2 and 2.3 m. Lint and build passed with the existing bundle warning. Programmatic checks covered visibility and frame bounds across 3,721 sizes. Browser rendering unverified.

## Phase 2, Step 12 — Rounded bedding

In frontend/src/Bed.jsx, SoftLayer uses RoundedBoxGeometry for a 22 cm ivory mattress, two pillows, a rose duvet, its fold and a blue throw. Bedding starts at the slat surface (0.33 m). Each position is local to that group. The fabric shapes are static.

Orbit around the bed at http://localhost:5173/ and check that the mattress rests on the slats. Change depth and check that all bedding follows the frame. Lint, build and six geometry bounds checks passed. The initial test confused the JSX registration with the Three.js constructor. Retesting with RoundedBoxGeometry passed. Browser rendering unverified. Existing bundle and Node dependency warnings remain.

## Phase 2, Step 13 — Bedside table

BedsideTable.jsx uses eight Block components for an oak-coloured table with a fixed blue drawer front. In frontend/src/Room.jsx the centre is 1.07 m left of the bed centre and 0.75 m toward the headboard. The 55 cm top matches the mattress height. App.jsx shows the table when the bed is visible and width is at least 3.9 m. This is a fixed placement rule.

At http://localhost:5173/ keep depth at 5 m and change width from 3.9 to 3.8 m. Only the table should disappear. Restore width to 4 m and vary depth to see both pieces move together. Lint and build passed with the existing bundle warning. Visibility and bounds checks passed for 3,721 sizes. Browser appearance unverified.

## Phase 2, Step 14A — Rotate a wardrobe

frontend/src/Wardrobe.jsx groups the oak base and cabinet, two fixed ivory doors and handles. Room.jsx passes Math.PI / 2 radians as rotationY. This turns the whole group from facing +Z to +X, into the room. App.jsx shows it at depths of 4.6 m or more to clear the window and sill.

Test at http://localhost:5173/ by orbiting to see both handles. Change depth from 4.6 to 4.5 m to hide the wardrobe and restore it to 5 m. Build and lint passed. Checked visibility and rotated bounds across 3,721 floor sizes. Existing bundle warning remains. Browser appearance unverified.

## Phase 2, Step 14B — Study desk

frontend/src/Desk.jsx builds a 1.2 × 0.6 × 0.75 m oak-coloured desk. A nested group keeps the fixed pink drawer front and pull together. Room.jsx rotates the desk by −π/2 around Y so the drawer faces inward from the right edge. App.jsx uses a fixed placement rule requiring width ≥ 2.4 m and depth ≥ 3.4 m.

Orbit toward the centre to see the drawer. At 4 m width, switch depth between 3.3 and 3.4 m to test visibility. Lint and build passed with the existing bundle warning. Checked visibility and rotated bounds across 3,721 floor sizes. Browser appearance unverified.

## Phase 2, Step 15 — Select furniture

frontend/src/Room.jsx holds one selected name or null. React Three Fiber raycasts clicks. A Selectable group handles clicks on nested parts, stops propagation to objects behind them and tints the item's meshes. Clicks with more than 2 pixels of displacement are ignored. frontend/src/App.css styles the selection label and Clear button.

Test at http://localhost:5173/ by clicking a pillow, then a desk handle. Orbit the camera and check that selection stays put. Click the floor or Clear to deselect. Shrinking the room until a selected item disappears should clear it. Lint, build and isolated ray, handler and tint checks passed. Browser interaction unverified. Existing bundle warning remains.

## Phase 2, Step 16 — Drag furniture

frontend/src/furnitureDrag.js uses a camera ray and a horizontal plane at the grab height. The grab offset keeps the item under the pointer. X and Z change while Y stays at zero. Pointer capture keeps the drag active outside the canvas, and releasing or cancelling restores OrbitControls. Room.jsx stores moved positions by furniture name in React state. The outer selectable group moves all its children. Floor bounds use the current fixed rotations.

Drag a pillow to move the bed, release, then drag empty space to orbit. Try the floor edges and Shift-drag to pan. Furniture can still overlap and refreshing resets positions. Build and lint passed with the existing size warning. Simulated pointer tests passed for all four types, including cancellation. Browser gestures unverified.

## Phase 2, Step 17A — Rotate selected furniture

Room.jsx stores clockwise quarter-turns per item. The toolbar shows degrees relative to each starting pose. The outer group rotates around Y by −count × π/2. furnitureDrag.js swaps the footprint margins on odd turns before clamping the centre to the room. App.css styles the toolbar.

Select a desk near an edge at http://localhost:5173/ and turn it four times. Check that it stays inside and returns to 0°. Clear deselects without resetting the angle. Lint, build and 128 programmatic corner/rotation checks passed. Browser interaction unverified. The bundle-size warning remains. Overlap prevention comes later.

## Phase 2, Step 17B — Resize selected furniture

Room.jsx stores dimensions per piece in centimetres. Each scale factor is requested size divided by original size. Scaling the furniture group around its floor-level origin keeps the legs grounded. furnitureDrag.js tracks original dimensions including handles, starting rotations and room limits. App.css styles the size panel. Sliders span 50–150% in whole centimetres, limited by ceiling height and space for either orientation.

Select the desk, change its width from 120 to 150 cm, rotate it, drag to an edge and use Reset size. Expect the original dimensions with rotation preserved. Lint, build and 7,200 programmatic placement checks passed. Browser gestures remain unverified. Bundle warning persists. Scaling stretches every part on the chosen axis. Furniture overlap and saved layouts are future steps.

### Step 17B follow-up — Finding the furniture controls

The original furniture panel only appeared below the preview after a canvas selection. App.jsx now labels the room sliders. Room.jsx provides an always-visible furniture picker and App.css puts it beside the desktop preview. Both the picker and 3D clicks update the same selected state.

Choose Desk under Furniture size and change Width from 120 to 150 cm. Reset size should restore 120 cm. Lint, build, local server response and simulated picker, slider and reset handlers passed. The original screen was inspected in Chrome, but the new interaction still needs visual confirmation.

## Phase 2, Step 18A — Furniture collisions during dragging

frontend/src/collision.js projects Three.js bounding boxes onto X and Z and limits travel along each axis separately. furnitureDrag.js measures visible furniture at drag start and applies these limits after checking the room bounds. Room.jsx names the floor so dragging can read its dimensions. This is rule-based. It allows edge contact and sliding. Gaps under desks count as occupied.

Drag the desk quickly towards the bed, then along its edge. From frontend run node --test tests/collision.test.js. Four tests and a separate simulated pointer drag passed, as did lint and build. Browser gestures unverified. Rotation, resizing, door clearance and walking space are outside this step.

## Phase 2, Step 18B — Validate furniture edits

frontend/src/collision.js predicts a floor rectangle from dimensions, offset handles, scale, rotation and position. Room.jsx checks the proposed final rectangle against visible furniture before committing a turn, resize or reset. Touching edges are allowed. A blocked edit keeps the previous state and names the obstacle.

In the default room, select Bed and try rotating it. Move the bedside table away and retry. At the original positions, 174 cm width touches the table and 175 cm overlaps. All seven tests in frontend/tests/collision.test.js, simulated handlers, lint and build passed. Browser interaction unverified. Changing room dimensions and doorway clearance are separate concerns.

## Phase 2, Step 18C — Door clearance

frontend/src/collision.js defines a 1 m square inside the back doorway. It conservatively covers the swing of the 90 cm door. furnitureDrag.js treats it as another obstacle. Room.jsx checks it on rotation, resize and reset. Selection reveals an amber square. If changing room dimensions creates a conflict, the square turns red and a message identifies the piece to move.

Drag the desk towards the doorway, then along its edge. Verify the square stays clear. All ten tests in frontend/tests/collision.test.js passed, along with lint, build and simulated edit and room-change checks. Browser appearance unverified. This is a geometric editing rule, not a building-code assessment.

## Phase 2, Step 18D — Walking space with breadth-first search

frontend/src/walking.js searches a 10 cm grid from the door to a side or the foot of the bed. Each step needs space for a 60 cm square. A queue explores four directions and parent links reconstruct the shortest grid route. Room.jsx displays the status and optional mint dots. This is a rule-based approximation and allows blocked layouts.

Test with Show path in the default room. Turn the desk across the entrance just beyond the amber zone and move it back. From frontend run node --test tests/*.test.js. The five new walking tests and ten collision tests passed. Lint and build passed with the existing size warning. Browser rendering unverified.

## Phase 2, Step 19 — Save and restore one layout

App.jsx now owns both room and furniture state and passes it to Room.jsx. layoutStorage.js converts the layout to JSON for localStorage and checks stored values before restoring them. App.css styles the status in the header. Autosave waits 200 ms after the last edit and flushes pending edits on pagehide. Selection, camera and path visibility are temporary. Storage is local to this browser profile and origin.

Move the desk and change room height. Wait for Saved in this browser, refresh at the same address and check both values. Tests in frontend/tests/layoutStorage.test.js cover round trips, invalid JSON, invalid values and unavailable storage. All 19 tests, lint, build and a simulated autosave/remount passed. A live browser reload was not verified.

## Phase 3, Step 20 — Theme previews

frontend/src/themes.js maps the five dataset style names to hand-picked palettes for walls, bedding, accents and wood. App.jsx stores the chosen key in state and renders options and swatches with Object.entries(). App.css styles the swatches. layoutStorage.js restores the saved choice and defaults older layouts to Scandinavian while retaining furniture. The 3D materials are unchanged until Step 21.

Choose Boho in Palette preview, check the swatches, wait for autosave and refresh. All 20 tests including tests/layoutStorage.test.js passed along with lint, build and five simulated palette round trips. Existing bundle warning remains. Browser interaction unverified.

## Phase 3, Step 21 — Apply palettes to 3D materials

App.jsx now selects a style and one of its five palettes. Room.jsx supplies the colours through PaletteContext from paletteContext.js. Block, Bed, BedsideTable, Desk and Wardrobe consume them without changing geometry. App.css styles the selectors. The dark floor, glass and interaction indicators stay independent. layoutStorage.js saves the palette ID and picks the first palette of the style for older layouts.

Choose Boho and Jungle, then Scandinavian and Rose & Sky. Check the duvet, frames, door and drawer colours. Refresh after autosave. All 22 tests passed including layoutStorage.test.js, plus lint, build and a headless React Three Fiber check of all 25 palettes. Final browser appearance unverified. Colours are hand-picked.

## Phase 3, Step 22 — Live furniture placement advice

frontend/src/placementAdvice.js turns current furniture footprints, heights, bed rotation and the existing door and route checks into suggestions. Room.jsx recalculates them during rendering. App.css styles Placement tips. No furniture moves automatically. The 15 cm wall gap, 25 cm bedside gap and 50 cm window zone are hand-written preferences. The bed window check uses the headboard only.

Move the table from the pillow end to the foot of the bed, then back again. The table tip should appear and disappear. All 27 tests passed, including five in frontend/tests/placementAdvice.test.js. Lint and build passed with the existing size warning. Browser appearance unverified.

## Phase 3, Step 23A — Lighting recommendations

frontend/src/lighting.js defines three artistic colour presets and a hand-written recommendation per style. App.jsx offers Auto and manual choices. Room.jsx applies the colours to hemisphere and directional lights while retaining intensities and shadow direction. App.css styles the control. layoutStorage.js saves the mode and defaults older layouts to Auto.

Compare Scandinavian and Industrial on Auto, then switch to Neutral and change styles. Neutral should persist across changes and reloads. All 29 tests passed, including lighting.test.js and layoutStorage.test.js. Lint, build and a headless 3D light check passed. Browser appearance unverified. The presets approximate colour temperature without calibrated Kelvin values.

## Phase 3, Step 23B — Wall finishes

frontend/src/finishes.js maps each style to a finish and generates 80 cm repeating tiles from palette colours. WallSection.jsx applies them to interior faces only. Room.jsx shares the tile across sections with aligned UV offsets. App.jsx adds Wall finish and Apply to. layoutStorage.js saves both settings. Auto on the back wall is the default.

Try Nordic sprigs on the left wall, inspect the window edges, then switch to Plain paint and refresh. All 33 tests passed, including finishes.test.js and layoutStorage.test.js. Lint, build and headless material switching passed. Browser appearance unverified. Existing bundle warning remains.

## Phase 3, Step 24 — Keep, Move or Replace

frontend/src/placementAdvice.js associates each issue with a furniture item. recommendations.js checks the visible pieces and uses walkingRoute on copies of a blocked layout. A 20% narrower desk is suggested only when it restores the 60 cm route. The original layout stays untouched. Room.jsx and App.css display the reasons beside each decision.

Move a wardrobe in front of the window and check its Move reason. Move it away and check for Keep. Run node --test tests/*.test.js from frontend. All 37 tests passed including tests/recommendations.test.js, plus lint and build. Browser appearance unverified. Replacement trials cover desks only.

## Phase 3, Step 25 — Live layout score

placementAdvice.js tags issues by rule. layoutScore.js totals passed weights and divides by available points. Room.jsx and App.css show the breakdown. These are hand-picked preferences. Door and route together carry 50 points. Without a table the maximum is 95 before scaling. Without a bed there is no score.

Move the table from the pillows to the foot and look for a five-point drop when other checks stay unchanged. All 41 tests including layoutScore.test.js, lint and build passed. Browser unverified. Existing bundle warning remains.

## Phase 3, Step 26 — Improve one placement

Room.jsx projects trial positions using the same room limits as manual edits. improveLayout.js tries wall, corner and bedside positions on copies, rejects collisions for the moved piece and preserves an existing route. It applies only the highest scoring improvement found in one move. This rule-based search can miss better layouts requiring rotation or multiple moves.

Move the table to the foot of the bed and click Improve layout. Check the selected piece and score. The test initially imported from tests instead of src. After correcting the path in tests/layoutScore.test.js all 42 tests passed. Lint and build passed with the existing bundle size warning. Browser interaction unverified.

## Phase 3, Step 27 — Undo an automatic move

Room.jsx saves the previous positions in React state and creates a new positions object for each automatic move. Undo restores the previous object, including default positions. canUndoMove in improveLayout.js compares object identity and room settings so undo cannot overwrite later manual layout edits. Only the latest automatic move is remembered, until a layout edit or reload.

Move the table away from the pillows, click Improve layout, compare scores and click Undo move. Repeat and drag furniture instead to see Undo disappear. All 43 tests passed including the guard in tests/layoutScore.test.js. Lint and build passed with the existing bundle warning. Browser interaction unverified.

## Phase 4, Step 28 — Front page and navigation

Home.jsx reuses public/bedroom.svg and App.css styles the links. App.jsx listens for hashchange and chooses Home or the studio based on #studio. The cleanup removes the listener when App unmounts. Keeping layout state in App preserves edits while switching pages. Leaving the studio unmounts Room, clearing its temporary undo snapshot.

Open the base URL, click Open the studio, move a chair or desk if visible, then use Home and browser Back. Check that the layout remains. Lint, build and 43 existing tests passed. Browser navigation and appearance unverified. Existing bundle size warning remains. Animation and assistant contact are future steps.

## Step 29 — Local Python backend and bedroom inventory

Front-page work paused after Step 28. Continue with the backend, Kaggle style training, model integration and dataset matching before resuming the front page. The assistant will combine style predictions and matching examples with the existing rule-based designer. Layout learning requires separate data.

Run python3 backend/server.py from the project root and open http://127.0.0.1:8000/api/bedrooms. A GET request asks Python for data. backend/server.py counts files in the five bedroom folders and replies with JSON. No images are served. The sandbox initially blocked binding the port. The approved local run returned 200 with 881 raw files and an unknown path returned 404.

No style_model.joblib found. CSV remapping, duplicate removal across splits and model training remain pending. No local licence found. The Kaggle page https://www.kaggle.com/datasets/galinakg/interior-design-images-and-metadata did not expose readable licence terms. Verify before training or publishing images.

## Step 30 — Train the bedroom style classifier

Kaggle's public metadata at https://www.kaggle.com/api/v1/datasets/view/galinakg/interior-design-images-and-metadata lists MIT. Individual Pinterest image redistribution rights remain unverified. No Kaggle credentials were configured. Training ran locally on Apple MPS after sandbox restrictions blocked native initialization. ml/bedroom_style.ipynb contains the same workflow for Kaggle and was validated structurally, not run there.

ml/train.py remaps ../data/raw/ to the dataset root. It checks decoded RGB pixels across the three bedroom splits. Of 881 rows, 33 extra copies were excluded, including 18 across splits. 32 copies had conflicting labels. The first occurrence wins in train, validation, test order. ml/duplicates.json records exclusions. Crops and recompressed copies can remain. No original files changed.

Frozen sentence-transformers/clip-ViT-B-32 converts each photo into 512 normalized features. LogisticRegression with C=10 learned five style labels from 548 training images. Validation scored 78/131 (59.54% accuracy, 0.568 macro F1). Test scored 114/169 (67.46%, 0.663 macro F1). ml/metrics.json includes confusion matrices. This model recognizes style only.

From project root run ml/.venv/bin/python ml/train.py to retrain and overwrite outputs. The script reloads ml/style_model.joblib and verifies identical predictions. Checked ml/bedroom_index.npz has 548 unit-length vectors and matching image files. Use scikit-learn 1.9.0 and joblib 1.5.3 for the saved model. Backend integration is pending.

## Step 31 — Predict a bedroom style over HTTP

Start from the project root with ml/.venv/bin/python backend/server.py so the ML packages are available. backend/server.py accepts raw JPEG or PNG bytes at POST /api/style (10 MiB, 20 megapixels maximum). backend/style_predictor.py loads local CLIP and the saved classifier once, applies the training preprocessing and returns the top style and all five scores. Photos stay in memory. Every readable photo gets a style even if it is not a bedroom.

Try this from the project root while the server runs.

```sh
curl -H 'Content-Type: image/jpeg' --data-binary '@Pinterest Interior Design Images and Metadata/bedroom/industrial/bedroom_industrial_187.jpg' http://127.0.0.1:8000/api/style
```

Two requests returned industrial (46.56% model score). All five scores summed to one within rounding. Corrupt JPEG data returned 400, text returned 415 and GET /api/bedrooms still reported 881. The score ranks predictions and is not a measured accuracy. Frontend uploads and matching are pending.

## Step 32 — Upload a bedroom photo from React

frontend/src/App.jsx places StyleUpload.jsx above Design style. App.css styles the file input and keyboard focus. Selecting a JPEG or PNG immediately sends its bytes with fetch to POST /api/style. frontend/vite.config.js forwards local /api requests to Python. React state disables the picker while waiting and displays the top score or an error. The room stays unchanged.

Open http://localhost:5173/#studio, select Analyse a bedroom photo and choose bedroom/industrial/bedroom_industrial_187.jpg. Expect industrial at 46.6%. A direct request through Vite confirmed the result and invalid data returned an error. Browser picker unverified. Lint, build and 43 existing tests passed. The existing bundle size warning remains.

## Step 33 — Collect a design brief

Replaced frontend/src/StyleUpload.jsx with DesignBrief.jsx. App.jsx passes the existing dimension sliders and desired theme selector as React children so the brief and 3D room share the same settings. App.css styles the form. React state holds the selected photo and instructions. A temporary browser URL previews the photo and useEffect releases it on replacement or unmount. preventDefault keeps the review on the same page.

Open /#studio, choose a JPEG or PNG of an empty or furnished room, set dimensions and desired style, enter a request and click Review design brief. Check the summary and edit a field to hide it. The frontend no longer calls /api/style. Leaving the studio clears the photo and notes. Detection and instruction-based generation are pending. Lint, build and 43 existing tests passed. Browser interaction unverified. Existing bundle size warning remains.

## Step 34 — Send the full design brief

frontend/src/DesignBrief.jsx uses FormData to send the photo, width, depth, height, desired style and instructions together. The browser sets the multipart boundary so Python can separate the fields. App.css styles the fieldset that disables edits during the request. backend/server.py routes POST /api/design-brief to backend/design_brief.py for image and field validation. The server returns a receipt and stores nothing. Detection and generation are pending.

At /#studio choose a room photo, set dimensions and desired theme, add instructions, review and send. Confirm the receipt shows the photo resolution. Through Vite a real JPEG and Unicode notes returned 200 with all requested values. Invalid height and corrupt photo returned 400. Lint, build and 43 existing tests passed. Existing bundle warning remains. Browser controls unverified.

## Step 35 — Detect possible furniture in a photo

backend/design_brief.py returns an orientation-corrected RGB photo with the validated brief. backend/server.py passes the photo to backend/furniture_detector.py. Pretrained YOLOS Tiny returns class names, scores above 0.60 and rectangles in pixels (left, top, right, bottom). frontend/src/DesignBrief.jsx lists distinct types because overlapping boxes can describe the same item. An empty list means nothing supported was found. Null means the detector failed. Neither proves the room is empty.

The local cache ml/.cache/yolos-tiny contains config.json, preprocessor_config.json and model.safetensors from https://huggingface.co/hustvl/yolos-tiny/tree/95a90f3c189fbfca3bcfc6d7315b9e84d95dc2de (Apache-2.0 per repository metadata). Restore those three files there on a new machine. No changes to style_model.joblib.

In /#studio choose bedroom/scandinavian/bedroom_scandinavian_0.jpg, review and send. The local API detected bed (0.8521). Five real photos produced three positive and two empty results. A blank control returned no items. These are smoke tests, not accuracy measurements. Lint, build and 43 existing tests passed. Existing bundle warning remains. Browser interaction unverified. No 3D placement or photo corrections yet.

## Step 36 — Mark detected furniture on the room photo

frontend/src/DesignBrief.jsx draws an SVG above the photo. Each box starts at the left and top coordinates. Subtract left from right for width and top from bottom for height. The SVG viewBox uses the original photo dimensions. frontend/src/App.css centres and scales both layers together.

At /#studio send bedroom_scandinavian_0.jpg and look for a bed label near 85%. Select another photo to clear the boxes. Rendering the Step 35 sample in Node confirmed a 144 × 145 rectangle and bed 85% label. Lint, build and all 43 existing tests passed. Browser alignment unverified. The existing bundle warning remains.

Planned next steps are correcting detections (36B) and generating a first rule-based 3D design (37). Photo pixels alone cannot establish furniture positions in metres.

## Step 36B — Correct the room inventory

DesignBrief.jsx numbers detected boxes and displays a matching list styled in App.css. React useReducer passes each action to furnitureReview.js to calculate the next list. Renaming preserves the box and drops the old score. Manual items have no guessed coordinates. Edits require fresh confirmation, including when the last item is removed. The confirmed list is local and resets when changing or rechecking the photo or leaving the studio.

Try renaming a detection, removing it, confirming an empty room and adding a wardrobe. Confirm again. tests/furnitureReview.test.js checks these transitions. Browser interaction unverified. No 3D changes yet.

## Step 37 — Generate an editable bedroom

DesignBrief.jsx passes confirmed items to App.jsx. generateDesign.js tries three bed anchors and both bedside table sides. It uses existing geometry, collision, walkingRoute and layoutScore checks. Each additional placed piece counts 101 points so fitting more requested items takes priority over a score difference of at most 100. The chosen theme controls appearance. This is a rule-based search, with standard sizes and orientations, no text interpretation or reconstruction from photo coordinates.

Every plan includes a bed. An empty room requests all four models. A furnished room adds up to one of each confirmed supported type. Omitted pieces are listed. layoutStorage.js remembers the selection. Restore reverts furniture and dimensions until reload, including any edits made since generation.

At /#studio try 4 × 5 m, confirm bed and desk only, click Generate my design, edit the desk and restore. Try an empty room and a 3 m wide room. tests/generateDesign.test.js and tests/layoutStorage.test.js cover generation, access, collisions and reload. All 49 tests, lint and build passed. Browser controls unverified. Existing bundle warning remains.

## Step 38 — Apply simple written instructions

frontend/src/instructions.js uses regular expressions to recognise keep, remove and add commands for the four supported pieces. DesignBrief.jsx previews the resulting list and flags unsupported phrases. App.jsx passes the list to the placement engine, applies Rose & Sky for Scandinavian pink and blue requests and restores the prior palette and theme with the previous layout. These are handwritten rules. Keep means include a standard model, without reconstructing its original size or location.

Try a 4 × 5 m Scandinavian bedroom with Sage Mist, confirm bed and wardrobe, then enter “Keep my bed, remove the wardrobe, add a study desk and use muted pink and blue colours.” Generate and expect bed, desk and Rose & Sky. Restore the previous design. A desk by the window adds a desk with a placement warning. All 53 tests passed including tests/instructions.test.js. Lint and build passed with the existing bundle size warning. Browser interaction unverified.

## Step 39 — Find local bedroom inspiration

frontend/src/DesignBrief.jsx includes Inspiration.jsx and App.css styles the scrollable references. Find bedroom inspiration posts the desired theme and notes to /api/inspiration in backend/server.py. No upload required. Changing the brief text or style hides outdated results.

backend/inspiration.py filters ml/bedroom_index.npz by known training labels. Pretrained CLIP maps the prompt to a unit vector. The dot product with each normalized image embedding gives cosine similarity. Return the three highest ranked local JPEG previews. The trained logistic classifier does not rank these images. The CLIP tokenizer uses vocab.json, merges.txt, tokenizer_config.json and special_tokens_map.json in ml/.cache/clip from the same 0_CLIPModel revision as training. The prompt is truncated to 77 tokens including the style prefix and special tokens.

In /#studio choose Scandinavian, enter “muted pink and blue bedding” and click Find bedroom inspiration. Compare with “oak desk and plants”. Live Vite tests returned IDs 24, 179, 10 and 24, 179, 94 respectively. Industrial returned 149, 539, 319 for “concrete and brick walls”. Verified three distinct IDs per query, style labels, JPEG decoding and rejection of unknown styles. All 53 existing frontend tests, lint and build passed. Existing bundle warning remains. Browser appearance unverified. Examples do not change the 3D design yet. Individual image republication rights remain unverified.

## Step 40 — Apply a reference photo’s colours

backend/palette.py runs K-Means on a small RGB copy. Pixels join the nearest centre, then each group’s average becomes its new centre. A brightness rule maps the four shades to walls, bedding, wood and accent. This does not identify surfaces. backend/inspiration.py includes a palette with each reference. Inspiration.jsx and App.css show swatches. DesignBrief.jsx passes the choice to App.jsx. layoutStorage.js validates and saves the colours. The photo palette overrides written colour preferences until a preset is selected.

Try Find bedroom inspiration, then Use colours from photo 1. Check the 3D room and refresh. Switch back using Colour palette. The first combined scikit-learn and CLIP request crashed the local server (502). The exact native cause is unknown. Replacing clustering with NumPy K-Means passed a single-colour control and three consecutive live searches. All 54 frontend tests including layoutStorage.test.js passed, as did lint and build. Existing bundle warning remains. Browser appearance unverified.

## Step 41 — Semantic segmentation of the room photo

backend/room_structure.py runs pretrained NVIDIA SegFormer B0 (ADE20K) locally. Semantic segmentation assigns one class to each pixel on a grid. The 512 × 512 transparent PNG marks possible walls blue, windows green and doors pink. backend/server.py includes this in the brief separately from furniture. frontend/src/DesignBrief.jsx stretches the mask to the original photo coordinates in the same SVG as the furniture boxes. App.css styles the key.

Use bedroom_scandinavian_0.jpg, submit the brief and toggle Hide room structure. The local API returned all three classes for that photo and only wall for bedroom_scandinavian_10.jpg. Both masks decoded and furniture responses remained available. These checks do not measure accuracy. No geometry changes yet. Browser alignment unverified. All 54 existing frontend tests, lint and build passed. Existing bundle warning remains.

Cache config.json, preprocessor_config.json and model.safetensors under ml/.cache/segformer from https://huggingface.co/nvidia/segformer-b0-finetuned-ade-512-512/tree/489d5cd81a0b59fab9b7ea758d3548ebe99677da. Local research/evaluation only. Review https://github.com/NVlabs/SegFormer/blob/master/LICENSE before deployment.

## Step 42A — Position the left-wall window

backend/room_structure.py uses SciPy (ml/requirements.txt) to find the largest connected window region covering at least 1% of the image. For a straight-on photo showing the full left wall, the right edge is the back corner. placementAdvice.js converts the region’s horizontal centre x to depth × (1 − x), keeping 30 cm beyond both frame edges. DesignBrief.jsx offers a manual slider, reset and optional estimate. App.jsx, Room.jsx, generateDesign.js and layoutStorage.js share the position for rendering, scoring and saving.

At 5 m depth try bedroom_scandinavian_0.jpg. The API returned x = 0.958, so the 1.8 m opening needs a centre at least 1.20 m from the corner. This tests the limit, not measurement accuracy. Image 10 returned no estimate. Compare with a tape measurement, adjust and centre again. tests/windowPlacement.test.js covers mapping, limits and advice. All 56 tests, lint and build passed. Existing bundle warning remains. Browser unverified. Door placement and perspective correction are still pending.

## Step 42B — Move the back-wall door

backend/room_structure.py estimates the largest connected door or screen-door region covering at least 1% of the image. For a straight-on full back wall, multiply its horizontal centre fraction by room width. DesignBrief.jsx offers an optional estimate, manual slider and reset. App.jsx and layoutStorage.js keep the measurement. collision.js constrains the 1 m opening to leave 30 cm on either side. Room.jsx, furnitureDrag.js, walking.js, recommendations.js, improveLayout.js and generateDesign.js share the position. The generator now tries both sides for the bed.

Try a 4 × 5 m room with the bed at the back left. Move the door centre to 1 m from the left and check for an obstruction. Generate again and inspect the route. Reset to 85 cm from the right. tests/doorPlacement.test.js covers bounds, obstruction and rerouting. All 58 tests, lint and build passed with the existing bundle warning. A synthetic mask returned the expected 0.2 door and 0.7 window centres. Neither real sample produced a large enough door region. Browser interaction and real-world accuracy remain unverified.

## Step 43 — Personalised furniture recommendations

frontend/src/instructions.js records confirmed, requested and replacement types. App.jsx keeps this summary with the generated design and layoutStorage.js saves it locally without the photo or free text. recommendations.js compares the summary with live placement checks. Room.jsx and App.css display actions and reasons. A blocked route takes priority over buying suggestions. Dimensions come from the editable model. Finish ideas are handwritten theme rules. The editor supports one model per type.

Try a 4 × 5 m Scandinavian room. Confirm a bed, wardrobe and bedside table. Enter “Keep my bed, replace the wardrobe, remove the nightstand and add a desk.” Generate and inspect Furniture recommendations. Expect Keep, Replace, Remove and Purchase if placement checks pass. Move a piece into a problem area and check the updated advice. A requested replacement uses the same 3D placeholder. No shopping or product lookup occurs.

All 62 tests passed including tests/personalAdvice.test.js and tests/layoutStorage.test.js. Lint and build passed with the existing bundle size warning. Browser interaction unverified.

## Step 44 — Connect reference matching to 3D generation

DesignBrief.jsx starts a search when furniture is confirmed. Its React effect waits 350 ms after edits and cancels stale requests. Inspiration.jsx displays the matching photos. designPipeline.js chooses colours in priority order: locked palette, supported written preference, first CLIP match, current colours if search failed. App.jsx applies the choice only when a valid layout is found. Manual selections lock colours until unchecked or the theme changes. Restore includes the previous palette and lock.

Test in /#studio with a 4 × 5 m Scandinavian room. Confirm a bed, enter “Keep my bed and add a study desk”, leave Keep my current palette unchecked and generate. Check reference 1 against the colour swatches. Live local API and frontend function test using bedroom_scandinavian_0.jpg returned three references, four colours and a bed plus desk. Browser controls unverified. All 65 tests including tests/designPipeline.test.js passed, lint and build passed with the existing bundle warning. CLIP ranks references and K-Means extracts colours. Layout and instruction handling remain rule-based.

## Step 45 — Compare generated furniture layouts

frontend/src/generateDesign.js collects candidate layouts in a Map keyed by centimetre-rounded positions. Sorting puts more pieces and higher scores first. Up to three distinct arrangements with the winning furniture set are kept. LayoutOptions.jsx draws each floor plan in SVG, including the door clearance. App.css styles the choices. App.jsx uses the selected positions for the live 3D view and autosave, keeping the pre-generation restore point. Editing the layout or room measurements ends comparison so switching cannot discard manual edits. Only the active layout persists across reloads.

Try a 4 × 5 m empty room with default openings. Generate, switch between previews, check the 3D room, then drag the bed. Restore previous design to return to the starting room. A bed-only brief produced two options. All 67 tests passed including tests/generateDesign.test.js. Node rendered three previews with one selected. Lint and build passed with the existing bundle warning. Browser interactions unverified. Ranking is rule-based.

## Step 46A — Choose training data for layout ranking

The Pinterest CSV has image_path, room_type, style and encoded_label. It cannot tell us which of two arrangements someone prefers. The current generator already offers up to three layouts with the same furniture.

[3D-FRONT](https://arxiv.org/abs/2011.09127) has professionally designed layouts, but its [published agreement](https://gw.alicdn.com/bao/uploaded/TB1ZJUfK.z1gK0jSZLeXXb9kVXa.pdf) sections 3.2 and 3.3.3 limit use to scientific research and exclude external services using derived results. [Structured3D](https://structured3d-dataset.org/) provides structural annotations and object boxes. Its data requires an agreement separate from the MIT code licence. Deployment rights unverified.

Recommended first dataset: explicit local preferences among layouts created by our editor with manually entered room dimensions. Record a comparison ID, room dimensions and openings in metres, furniture types, sizes, positions and rotations, all displayed candidates and the explicitly chosen candidate. Exclude photos, private notes, and third-party reference data. Skip single-option cases, previews and automatic defaults. No tracking implemented.

Example: choosing B over A and C yields B preferred to A and B preferred to C. It gives no ordering between A and C. Keep all comparisons for a room in the same split. Later, compare held-out top-choice accuracy against the existing rule ranker. Keep clearance and collision checks in place. No training or downloads in this step.

## Step 46B — Request 3D-FRONT research access

The official project now links to https://docs.google.com/forms/d/e/1FAIpQLSeWaz8yasG91BdnLMNTBuwBWK0FogdyidtqaNBGnWI1Xy738A/viewform . The researcher must provide their identity, institution, email, PI name and institutional email, research purpose, request date and personal agreement confirmations. No application submitted and no dataset downloaded. See https://gw.alicdn.com/bao/uploaded/TB1ZJUfK.z1gK0jSZLeXXb9kVXa.pdf section 3.3.3 on external services.

Prepared ml/data/3d-front/ with a local .gitignore to exclude dataset files from ordinary Git commits. Keep approved data outside the frontend and public hosting. Start with scene layout JSON. Check furniture metadata requirements after inspecting the first scene. No training yet.

## Step 46C — Offline synthetic ranking experiment for the university deadline

Skipped gated 3D-FRONT data. ml/layout_examples.mjs generates paired alternatives with equal rule scores. ml/train_layout.py uses room-level splits and pairwise logistic regression. See ml/LAYOUT_EXPERIMENT.md for reproduction commands, results and limitations. The saved ranker matched the shortest route in 78/78 synthetic test rooms. Computing the minimum directly is equally effective. No human preferences were collected and the website still uses its existing rules.

## Step 47 — Connect the learned layout ranker

ml/export_layout.py exports the four learned coefficients to frontend/public/layout-ranker.json. App.jsx loads them and calls layoutRanker.js after rule generation. The model learned on feature differences. Because w · (a − b) = w · a − w · b, scoring each candidate separately gives the same preference order. LayoutOptions.jsx explains the first choice when a tie is ranked. A missing model or a unique winner preserves the rule ordering.

Try an empty 4 × 5 m bedroom with the default openings. Confirm empty, generate and compare. Three layouts tied at 100 and the model moved the second original candidate into first place. The 3D editor still allows any choice. Browser controls unverified. JS matched Python on 520/520 synthetic choices and all 1,540 scores within 1e-10. All 69 tests including layoutRanker.test.js, lint and build passed with the existing bundle warning. The model estimates a route preference, not user taste. See ml/LAYOUT_EXPERIMENT.md.

## Step 48 — Animated bedroom examples and assistant entry

frontend/src/Home.jsx uses useState for the selected style and play state. useEffect advances every six seconds and clears the timer when paused or unmounted. BedroomScene.jsx draws original SVG rooms with the studio's actual palette colours. Home.css animates the pendant, sun and transitions. Reduced-motion mode starts paused. App.jsx shares the theme selection handler with the homepage. index.html uses the existing studio logo as favicon.

Open http://localhost:5173/ and browse with the arrows. Manual browsing pauses playback. Try a style in 3D to select its default palette, which changes the saved theme. Open studio and Contact the AI assistant open the existing studio without selecting a new theme. The assistant uses the photo-and-instructions form.

All 69 tests, lint and build passed with the existing bundle size warning. Server rendering verified five scenes and the reduced-motion start state. The sandbox blocked a test-only live reload socket. No live browser preview was available to verify motion, mobile layout or clicks.

## Step 48 revision — Static bedroom gallery

Home.jsx now maps five selected dataset photos to studio style links. Home.css uses a responsive grid without animation. Removed the slideshow timer, playback controls and animated scene from the homepage. The five original JPGs copied to frontend/public/bedrooms come from bedroom_scandinavian_3.jpg, bedroom_minimalist_17.jpg, bedroom_boho_32.jpg, bedroom_modern_8.jpg and bedroom_industrial_57.jpg. Selected visually from local CLIP matches. No dataset originals changed.

Check the homepage and click a photo to open its theme. All five images are in the build. Lint and all 69 tests passed. Existing bundle warning remains. Browser layout unverified. Confirm individual photo rights before public deployment.

## Step 49 — Redesign a photograph separately from the editable 3D layout

Open /#studio and expand See a pre-generated example below the instructions. The minimalist gallery photo was edited with the built-in image tool to demonstrate a Scandinavian redesign. The sample is independent of uploaded photos. PhotoEdit.jsx shows this pair and, when configured, a separate cloud edit button. DesignBrief.jsx shares form creation. App.css styles the comparison. backend/server.py validates the request and backend/photo_edit.py sends the oriented photo, measurements, style and notes to the OpenAI Images edits endpoint only on explicit submission. ml/requirements.txt includes requests. Reference https://developers.openai.com/api/docs/guides/image-generation/

Live editing requires an API key with image access and billing. The current server has no key. Stop the existing server before restarting. In zsh from project root use these commands to enter a key without echoing it or putting it in command history. Never place it in frontend files or commit it.

```sh
read -rs 'OPENAI_API_KEY?API key: '
OPENAI_API_KEY="$OPENAI_API_KEY" ml/.venv/bin/python backend/server.py
unset OPENAI_API_KEY
```

Reload the studio. Use only a photo you have permission to share. This local prototype has no user authentication or billing controls and must not expose the paid endpoint publicly. The generated image is a concept and may change geometry. No automatic 3D reconstruction.

Verified the disabled status and example image through Vite. Two backend tests including a mocked API call and 69 frontend tests passed. Lint and build passed with the existing bundle warning. Live paid edits and browser interaction remain unverified.

## Step 49B — Live local Stable Diffusion photo editing

Option B supersedes the cloud configuration in Step 49. No API key is required. ml/download_editor.py downloads the half-precision weights of timbrooks/instruct-pix2pix revision 31519b5cb02a7fd89b906d88731cd4d6a7bbf88d in resumable ranges under ml/.cache and verifies the weight checksums. See https://huggingface.co/timbrooks/instruct-pix2pix for model information. ml/requirements.txt includes Diffusers and Accelerate.

backend/photo_edit.py loads the pretrained pipeline once with local_files_only. It fits the complete photo to 512 pixels on the long side, rounds dimensions to multiples of eight and uses the desired style and written instructions. Apple MPS runs 16 denoising steps. A lock limits generation to one at a time. backend/server.py reports model readiness and returns errors separately for busy, filtered or invalid prompts. frontend/src/PhotoEdit.jsx shows the actual input and output together with a download link. This is a standalone concept image. It does not enforce room dimensions or update 3D geometry.

To restart from the project root, use HF_HUB_OFFLINE=1 ml/.venv/bin/python backend/server.py and run npm run dev from frontend in another terminal. On a fresh installation run ml/.venv/bin/python ml/download_editor.py once before starting offline. Reload /#studio and choose a JPEG or PNG, style and short request, then Redesign my photo.

Local API checks through Vite used frontend/public/bedrooms/minimalist.jpg. See ml/local_previews for before.jpg and the two results. Scandinavian prompt “Add a wooden desk and a blue rug beside the bed” produced a blue rug and low wooden furniture. Boho prompt “Add hanging green plants, a woven wall hanging and a terracotta bedspread” added woven decor but missed the green plants and terracotta bedspread. These are examples, not accuracy measurements. The original sliced-attention run took about 412 s. Native attention with 16 steps took 10.84 s on the first request and 4.82 s on the second. Long input returned 422 and a missing confirmation header returned 403. Filter exception handling tested with a mock. Browser controls unverified.

## Step 50 — Generate a concept from the editable bedroom

Moving a bed should affect the generated image. In frontend/src/App.jsx and DesignBrief.jsx the instructions now share one React state. Room.jsx and LayoutRender.jsx pass the current scene, style and instructions to the preview. App.css styles the dialog.

captureRoom.js draws the same camera twice. One image carries colour and the other carries distance from the camera. Near surfaces are brighter. The interior view temporarily adds a ceiling and right wall to the open model. The editor view uses the orbit camera. Capture hides selection and route guides and restores the scene even if capture fails.

backend/design_brief.py checks resolution, matching sizes and depth variation. server.py sends /api/layout-render to layout_render.py. Pretrained Stable Diffusion 1.5 starts with the colour image and pretrained ControlNet uses depth to guide shapes. photo_edit.py shares one generation lock between both modes. The Pinterest style classifier does not generate these pixels. The original photo is separate. Generated images cannot update the editable geometry and may invent details.

For a fresh install run ml/.venv/bin/python ml/download_renderer.py once. The pinned model sources are https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-v1-5 and https://huggingface.co/lllyasviel/control_v11f1p_sd15_depth. See their model cards for the respective CreativeML Open RAIL-M and OpenRAIL terms. Start the offline server and Vite as in Step 49B.

Test in /#studio by choosing Scandinavian and entering “oak bed with dusty pink linen, soft blue accents”. Choose Render my layout, inspect the two previews, generate and download. Close, drag the bed, reopen and repeat with the same camera. Compare the headboards.

Tests in frontend/tests/captureRoom.test.js and backend/test_layout_render.py cover pixel alignment, cleanup and input validation. All 71 frontend and 8 backend tests passed. Lint and build passed with a bundle size warning. In ml/local_previews/layout, L and R are synthetic Three.js raycast fixtures with the bed moved from x = -0.8 m to 0.5 m. Both API calls through Vite succeeded (15.84 and 7.35 seconds). The generated bed moved accordingly. The left window became panelling and wardrobe details changed. This checks the local pipeline, leaving live browser WebGL capture unverified.

## Step 51 — Compare the last successful render

frontend/src/LayoutRender.jsx uses React state to keep the last successful concept together with its colour capture, depth map, style and camera mode. Opening another preview moves that result into the comparison section. A preview without a successful generation leaves the prior result available. Refreshing or leaving the studio clears this in-memory history. No model training changed.

To test, generate a local render, close the dialog, move the bed, reopen Render my layout and expand Compare with previous render. Compare the two headboards using the same camera mode. Generate again to compare concepts.

Chrome returned a generated concept and download link for Layout 1. Switching from 1.35 m to 0.85 m from the left wall exposed both preview pairs and the previous result in the dialog. Layout 1 was restored. The browser accessibility tree confirmed the controls and images, but the screenshot did not show the dialog, so pixel alignment was not visually verified. All 71 frontend tests, lint and production build passed with the existing bundle size warning.

## Step 52 — Add furniture to a marked part of a photograph

The previous prompt asked InstructPix2Pix to restyle the whole bedroom. It could recolour existing pieces and omit additions. In frontend/src/PhotoEdit.jsx a simple rule recognises add, insert, place or put. You can also choose Add furniture manually. Check the one-item description, drag a rectangle where it belongs, then generate. Coordinates are fractions of the displayed photo so the server can map them to original pixels. Keep this result and add another item sends the last PNG as the next input. DesignBrief.jsx resets the editor for a new upload. App.css styles the selection.

backend/server.py routes a marked photo to backend/furniture_insert.py. Pretrained Stable Diffusion 1.5 uses a mask to fill the region with a new image. Only the selected pixels are pasted back. The model can replace objects inside the box and miss requested details. No new training or automatic placement is involved. Whole-photo restyling and 3D generation remain separate. frontend/src/instructions.js also recognises side table as bedside table for the 3D plan.

Test with frontend/public/bedrooms/minimalist.jpg and “Add a tall oak wardrobe with two doors and brass handles”. Mark the left area from 2% to 48% across and 9% to 70% down. The real local API output in ml/local_previews/wardrobe-insert.png added a wardrobe and replaced the vase. Comparing decoded pixels confirmed changes were confined to the selected rectangle. backend/test_furniture_insert.py checks invalid boxes and outside pixels. frontend/tests/instructions.test.js checks the alias. Browser dragging and consecutive edits still need manual verification.

## Step 53 — Relative depth from the uploaded photograph

ml/download_depth.py verifies the pinned [Depth Anything V2 Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf) checkpoint. Its metadata lists Apache-2.0. This is a pretrained relative-depth model. In backend/reconstruct.py the image is resized to a multiple of 14 and normalised for inference. Brighter values in the preview indicate nearer surfaces. They are not metres. Test by opening the depth preview under Adjust camera and openings.

## Step 54 — Room surfaces and boundaries

backend/room_structure.py now includes the floor and ceiling in the local SegFormer overlay. backend/reconstruct.py groups semantic labels and finds the largest connected window and door, plus furniture regions. The server provides a surface map alongside the depth estimate. Check the regions against the photo and correct missed or mislabelled items.

## Step 55 — Camera fitting

OpenCV in ml/requirements.txt provides edge and line detection. backend/reconstruct.py fits the projected walls of a rectangular box to the dimensions, visible surfaces, inverse depth and line directions. SciPy tries three yaw starting points. The confidence warning indicates sparse evidence. The model assumes an upright image with no camera roll. Check an upright straight-ahead room in backend/test_reconstruct.py.

## Step 56 — Photo-angle 3D editor

frontend/src/photoScene.js converts the fitted pose to a Three.js camera. Room.jsx and PhotoShell.jsx display the measured box with surface markers for the openings. The same field of view and aspect ratio are used for capture. App.jsx and DesignBrief.jsx keep the photo session in memory and offer a local sample. Toggle Orbit 3D and Photo angle and compare the overlay.

## Step 57 — Furniture projection

photoScene.js merges overlapping detections. For each supported item, it projects candidate boxes into the photograph and minimises differences from the detected bounds. Depth influences the camera fit. Standard sizes and a search over floor positions and quarter turns estimate furniture geometry. Hidden dimensions remain uncertain. The sample had three overlapping bed detections, which now become one. Tests are in frontend/tests/photoScene.test.js.

## Step 58 — Manual corrections

CameraFit.jsx and App.css provide photo opacity, camera position, height, pan, tilt, field of view and opening corrections. furnitureDrag.js uses the projected door clearance. Refit after camera corrections and before manual placement. The standard walking score is hidden in photo mode because its original route solver assumes a back-wall door.

## Step 59 — Design in photo view

instructions.js handles short add and move requests. The existing synthetic route ranker can suggest preferred positions. The photo planner uses explicit geometric rules to keep pieces within bounds and avoid overlapping footprints, blocking doors or dominating the foreground. It can narrow new desks or wardrobes and reports skipped items. A test with the portrait sample produced an intrusive foreground desk. The stricter search now skips it when it cannot find an acceptable wall position. Test against a wide room with visible free floor. This is not a model trained on photographed floor plans.

## Step 60 — Masked, depth-guided rendering

captureRoom.js, LayoutRender.jsx and softwareView.js project furniture from the same camera. When WebGL capture is unavailable the software path casts rays against simplified boxes. backend/design_brief.py checks layer dimensions. backend/layout_render.py combines the original, surface labels, estimated depth, layout and silhouette, runs the pretrained Stable Diffusion 1.5 ControlNet inpainting pipeline and pastes the result through a feathered mask. Detected door and window pixels are protected. Only add new pieces excludes existing furniture from the planned edit. The optional surface toggle expands the edit area. Test with Render my layout and download before leaving.

Three sample photos returned camera fits. Chrome showed the sample, camera controls and fitted bed and bedside table. Chrome reported a missing canvas reference during capture. The active camera now exposes its renderer directly and the software fallback was added. Browser controls became unavailable after reload, leaving the final click-through unverified. A real local API run using the fallback produced ml/local_previews/matched-final.png at 328 × 576. The window and room viewpoint remained visible, with artifacts by the bed. Earlier matched-test.png and matched-addition.png document pre-adjustment failures. No general accuracy claim follows from these samples.

Final checks passed for 78 frontend and 13 backend tests, lint, production build and local launcher health check. Vite still warns about the bundle size. See STUDIO.md and start-studio.command. This version runs locally and was not deployed.

## Step 61 — Identify furniture immediately on upload

DesignBrief.jsx starts a local analysis when a valid file or sample is selected. A React effect watches the photo and retry counter. Cleanup aborts the old request and a signal check ignores late results. Changing notes or dimensions does not restart detection. The existing pretrained YOLOS and SegFormer models supply the boxes and labels. Overlapping same-item predictions are merged.

The photo now shows a scanning message, labelled boxes and editable furniture list before the 3D build. furnitureReview.js preserves corrections and confirmation if the camera needs recalculation. Unchanged dimensions reuse the initial fit. STUDIO.md explains the updated flow.

Test with Try a sample bedroom. The local API returned a bed and a bedside table after deduplication. Rename an item, change width, build and verify the edit persists. Select another image during scanning to check that only the newest list appears. The reducer test in frontend/tests/furnitureReview.test.js covers fit reuse and edits. Browser replacement during scanning was not tested.

## Step 62 — Draw a placement area or let a trained model choose

The existing style classifier identifies themes and the layout ranker estimates route preferences. Neither learned the locations of furniture in Pinterest photos. ml/train_photo_placement.py now uses the pretrained SegFormer network on 548 indexed training bedroom photos and fits diagonal Gaussian mixture models to normalised centres of detected regions. frontend/src/photoPlacement.json contains learned weights and detection counts. The new model learns visual placement preferences, not floor plans or physical measurements. The generic table label is a proxy for a bedside table. There were only six desk detections. Labels with fewer than ten examples in a style pool their examples across styles. No held-out layout accuracy was measured.

Run HF_HUB_OFFLINE=1 ml/.venv/bin/python ml/train_photo_placement.py --collect and then ml/.venv/bin/python ml/train_photo_placement.py from the project root. The stages run separately because the initial combined runtime crashed. backend/room_structure.py and backend/reconstruct.py trim class names so the pretrained label with a space after bed is recognised.

frontend/src/placementModel.js evaluates the mixtures and chooses starter furniture. The bed requirement, one accessory minimum and 8% detection frequency threshold for additional pieces are design rules. photoScene.js scores projected 3D candidates and checks occupied space, height, doorway clearance and visibility. FurniturePlacement.jsx supports freehand outlines and automatic placement. Manual mode tests a grid over the projected bounding rectangle. App.jsx and DesignBrief.jsx connect additions and empty-room proposals. PhotoEdit.jsx labels the independent retouch tool separately. App.css styles the choices. The fit check is an estimate using the editable room and detected objects. Failure to find a candidate is not proof of a physical impossibility.

Test with ml/local_previews/empty-before.png, an artificial 4 × 5 × 2.7 metre room. The detection endpoint returned no pieces. The Scandinavian automatic planner selected a bed, bedside table and wardrobe. The local ControlNet endpoint returned ml/local_previews/empty-furnished.png using the software projection. The wardrobe edge is imperfect. Check both placement modes with a furnished room. Try a small outline and a larger one. The automated tests in frontend/tests/photoPlacement.test.js cover all five themes, freehand limits, occupied space and keeping the bed in place. All 82 frontend and 13 backend tests passed, as did lint and build with the existing bundle size warning. Browser drawing was not exercised.

## Step 63 — Simplify the bedroom studio

Home.jsx links the five styles to the studio. App.jsx and DesignBrief.jsx show one group of controls at a time. React keeps the form mounted so changes of panel preserve the photo and request. Building the room now confirms the reviewed list. Removing the photo ends the photo session.

Studio.css places the 3D preview alongside desktop controls and stacks it above them on narrow screens. Room.jsx uses the existing furniture bounds for position sliders. AreaControls.jsx shares keyboard rectangle input between FurniturePlacement.jsx and PhotoEdit.jsx. LayoutRender.jsx folds away technical previews. These changes affect the interface only. Model training and placement rules are unchanged.

Test by opening a style, trying the sample, reviewing furniture and building the room. Switch panels, check the photo is retained, move a piece with arrow keys and open the render dialog. Check keyboard focus at phone width. Remove the photo and generate a layout without one.

## Step 64 — Furniture, surface finishes and rendering

The original catalog only supported four 3D pieces. decor.js now describes geometry shared by Room.jsx and softwareView.js. Chair, bench, floor lamp, plant and bookshelf use geometric placement and collision checks. No new placement profiles were trained. Rugs are floor coverings so they can sit under furniture. The instruction parser handles a limited set of commands. Try “Add a chair, a plant and a rug. Use striped wallpaper on the left wall.”

LayoutRender.jsx separates direct 3D export from the optional diffusion result. captureRoom.js marks visible objects, rugs and selected walls separately. reconstruct.py retains the existing rug label after fitting the floor. layout_render.py restricts changes to the corresponding detected surfaces. When an existing rug is detected, colour transfer preserves its texture and footprint. This is deterministic. New objects still use pretrained depth-guided diffusion. Model output may change details.

Test the built-in sample with a woven rug and Keep existing furniture enabled. Check the bed, bench and original rug edge. Compare the 3D view download against the AI version. Test each new piece on a wider room, rotate and resize it, then test a blocked area. The initial sample plant placement conflicted with the bed and window. The planner now rejects that spot. The live rug test used the software camera fallback and local backend.

## Step 65 — Test an empty bedroom

DesignBrief.jsx now offers two thumbnail buttons in Room. The new generated empty.png passes through the regular upload and vision pipeline. It has no preset furniture. Studio.css styles the buttons. instructions.js keeps the automatic theme selection as the starting furniture list when applying a request, without marking those items as user-owned.

Select Empty room, change Desired style and compare the automatic 3D layouts. Use Render my layout and Generate AI version for a final image. The detector found one window and zero furniture in the sample. All five theme plans included a bed and bedside table. A local Scandinavian test with the software camera also rendered a wardrobe. The geometry was recognisable, though some surfaces remained blocky.

## Step 66 — Design proposals, rendering and language

- proposals.js and LayoutOptions.jsx compare floor plans from the existing ranker and camera fitter. A variant changes target positions and still runs collision checks. Lighting and palette choices distinguish proposals when existing furniture constrains positions.
- Furnishings.jsx builds original parametric meshes. Bed.jsx uses different headboards and a repeating fabric bump map. decor.js supplies the dimensions and simplified software geometry for a sideboard and ottoman.
- useCommands.js handles ambiguous instructions after a pause. backend/language.py loads pretrained Qwen locally. Only recognised actions pass to the rule parser. The user can dismiss suggestions. No language model was trained here.
- renderBrief.js prepares the selected inventory and protected classes. layout_render.py uses the existing pretrained diffusion and depth models with style prompts, local crops, contact shading and higher-resolution compositing. Comparison.jsx uses a range input and CSS clipping for before and after.
- Check both sample bedrooms, switch proposals, lock the palette, try a reading nook request, and compare a final render against the source. The layout cards are plans. Each diffusion image is generated separately. The local model can distort fine details.

## Step 67 — Style, accessories, preferences and faster rendering

**Goal.** Make the five styles feel different in 3D and in the final image. Keep edits aligned with visible surfaces and honour exclusions.

- frontend/src/styling.js and Accents.jsx select and place curtains, abstract artwork, a decorative mirror, cushions, books and a vase. The curtains use the estimated window. Soft accessories move and turn with their supporting furniture. The wall search skips doors, windows and tall furniture. The mirror is a stylised surface without live reflections.
- preferences.js extracts colour, lighting and decor requests. intentChecks.js filters unrelated LLM suggestions. This combines a pretrained model with explicit rules. Furniture placement and styling are separate.
- grain.js, Bed.jsx and Wardrobe.jsx refine surfaces. captureRoom.js and softwareView.js send accessory labels to backend/layout_render.py. The renderer combines depth guidance, a 20-step DPM solver, contact shading and broader shadows directed away from windows. New details still depend on the local diffusion model.
- backend/model_memory.py limits large model families in memory and schedules release after 120 seconds. LayoutRender.jsx can reuse unchanged results from this tab's recent renders.

**Check.** Open the empty sample, switch themes and select Furniture → Decor & accessories. Move the bed and check cushion alignment. Try “Keep my bed, give me a reading nook with warm lighting, blue cushions and sage curtains but no wardrobe or mirror.” Review the proposed actions. Render the design and compare the window with the original. Reopen an unchanged render to check reuse.

**Measurements.** The previous endpoint timed out at 240 seconds under high swap usage. The updated endpoint completed the same empty-room test in 23.9 seconds. Two decorated sample runs took 64.1 and 51.8 seconds. These local tests used the software camera and included endpoint overhead. Memory pressure and model loading affect timing. No controlled speedup ratio was established. The saved example is ml/local_previews/scandinavian-decor-67.png.

## Step 68 — A portfolio demo that works while the Mac sleeps

A browser can display saved images and run the 3D editor using its own graphics hardware. New AI renders still need a running server. Website.jsx and demoMode.js choose the demo if the local API fails at startup. Demo.jsx and DemoEditor.jsx keep each style's edits in memory until refresh. Room.jsx uses the sample window and skips checks for an assumed door.

In frontend, run npm run build:demo. Vite packages only the demo assets into dist-demo. Open /#demo on the development server, compare five styles, move a chair or bed, switch styles and return. Check that reset affects only the active style and the downloaded render stays unchanged.

## Step 69 — On-demand video walkthrough

WatchDemo.jsx and WatchDemo.css add a native dialog to Home, App and Demo. Only the button click assigns tour.mp4 and requests playback. Closing the dialog unloads the clip. Website.jsx keeps the normal studio open if the AI check fails. Vite includes the clip in both builds.

Test by entering room dimensions, opening Watch demo, then pressing Escape. Confirm the same dimensions remain and that reopening starts at the beginning. The standalone portfolio still uses saved examples.

## Step 70 — From the 3D plan to the AI render

Updated frontend/public/tour.mp4, WatchDemo.jsx and STUDIO.md. The walkthrough uses an offline orbit rendered from the Scandinavian layout's simplified 3D geometry, the sample's estimated photo camera and the saved AI output. Playback does not submit a request or change the active design.

Click Watch demo. Check the orbit at 13 seconds, camera view at 19, AI reveal at 23 and empty-room comparison at 29. Escape should close the player.

## Step 71 — Prepare for GitHub

Added a root .gitignore to keep local datasets, model files, credentials and generated archives out of Git. The portfolio includes the walkthrough, empty room and five saved renders. Before the first commit, review git status --short and git diff --cached --stat. Use frontend as the Vercel project root.

## Step 72 — Prepare the first Git commit

Initialized main and added a root README with the demo instructions. Tested a copy of the staged source using the installed dependencies. The portfolio build succeeded without the dataset or model caches. Git staging is local. A GitHub push needs account authorization.

## Step 73 — Document the complete system

Expanded README.md with the portfolio and full studio workflows, technology stack, computer vision pipeline, training methods, evaluation, local setup and API routes. Checked the relative links and compared the reported classification and ranking results with ml/metrics.json and ml/layout_metrics.json. The synthetic route experiment measures a different objective from image classification.
