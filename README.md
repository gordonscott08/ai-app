# How LLMs Work — an interactive introduction

A five-module interactive website that teaches the fundamentals of large language
models to students with basic coding knowledge but no CS background. Every demo
runs entirely in the browser with no libraries — the source is meant to be
readable by learners.

## Running it

```bash
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # static production build in dist/
```

## The modules

| Page | Concept | Interactive demo |
|---|---|---|
| `neurons.html` | Neural networks | Live single neuron with weight/bias sliders; a real 2-8-8-1 MLP you train in-browser to carve decision boundaries (blobs, XOR, circle, spiral — plus click to add your own points) |
| `training.html` | Training / gradient descent | A ball rolling down a two-valley loss curve: click to place, tune the learning rate, watch convergence or divergence |
| `tokens.html` | Tokens & embeddings | Toy subword tokenizer you can type into; a hand-crafted embedding map with nearest neighbors and word math (king − man + woman ≈ queen) |
| `attention.html` | Attention | Click words in a Winograd sentence ("…because it was too big/small") to see attention arcs flip between *trophy* and *suitcase* |
| `inference.html` | Inference / sampling | A trigram language model trained on page load; generate word-by-word with visible probability tables and a temperature slider |

## Code layout

- One HTML page per module at the repo root (Vite multi-page setup in `vite.config.js`)
- One JS file per module in `src/`, plus a shared `src/style.css`
- The "ML" implementations are intentionally tiny and dependency-free:
  backprop in ~60 lines (`src/neurons.js`), the n-gram model in ~40 (`src/inference.js`)
