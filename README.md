# AI Interior Designer

Explore five designs for the same empty bedroom. Compare the original room with a saved AI render, then open the 3D editor to try different furniture arrangements and colour palettes.

![Scandinavian bedroom preview](frontend/public/demo/scandinavian.png)

## Run the portfolio demo

With Node.js and npm installed, run

```sh
cd frontend
npm ci
npm run build:demo
npm run preview -- --outDir dist-demo
```

Open the URL printed by Vite. Choose **Watch demo** for the 36-second walkthrough. The static build runs in the browser and uses saved images. Editing the 3D layout leaves those images unchanged.

## Full studio

The React and Three.js frontend connects to a Python backend for photo analysis and image generation. The style classifier uses pretrained CLIP embeddings and a trained logistic regression model. Furniture planning uses separate layout logic and ranking.

The dataset, original Pinterest photos, local model weights and Python environment are excluded. The full studio requires additional local setup. See [Studio guide](STUDIO.md) and [Layout experiment](ml/LAYOUT_EXPERIMENT.md).

## Vercel

Use `frontend` as the project root. The included [Vercel configuration](frontend/vercel.json) builds the static portfolio demo.
