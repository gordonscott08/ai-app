// Module 1: interactive single neuron + decision-boundary playground.

const $ = (id) => document.getElementById(id);
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/* ================================================================
   Widget 1: one neuron, live
   ================================================================ */

const SVG_NS = 'http://www.w3.org/2000/svg';
const svg = $('neuron-svg');

function el(name, attrs, text) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
}

// Static layout: inputs at left, neuron body center, output right.
const P = {
  x1: [70, 70],
  x2: [70, 170],
  body: [250, 120],
  out: [400, 120],
};

const edges = {}; // name -> line element
const labels = {};

function buildNeuronSvg() {
  svg.innerHTML = '';
  // connections first (under nodes)
  for (const name of ['x1', 'x2']) {
    edges[name] = el('line', {
      x1: P[name][0] + 24, y1: P[name][1],
      x2: P.body[0] - 34, y2: P.body[1],
      stroke: '#4f46e5', 'stroke-width': 3, 'stroke-linecap': 'round',
    });
    svg.appendChild(edges[name]);
  }
  edges.out = el('line', {
    x1: P.body[0] + 34, y1: P.body[1], x2: P.out[0] - 26, y2: P.out[1],
    stroke: '#b3b3c6', 'stroke-width': 3, 'stroke-linecap': 'round',
  });
  svg.appendChild(edges.out);

  // input nodes
  for (const name of ['x1', 'x2']) {
    svg.appendChild(el('circle', { cx: P[name][0], cy: P[name][1], r: 24, fill: '#fff', stroke: '#c9c9d8', 'stroke-width': 2 }));
    labels[name] = el('text', { x: P[name][0], y: P[name][1] + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#1c1c28' });
    svg.appendChild(labels[name]);
    svg.appendChild(el('text', { x: P[name][0], y: P[name][1] - 32, 'text-anchor': 'middle', 'font-size': 12, fill: '#8a8aa0' }, name === 'x1' ? 'input x₁' : 'input x₂'));
  }

  // weight labels along edges
  for (const [name, frac, dy] of [['w1', 0.45, -10], ['w2', 0.45, 20]]) {
    const src = name === 'w1' ? P.x1 : P.x2;
    const mx = src[0] + (P.body[0] - src[0]) * frac;
    const my = src[1] + (P.body[1] - src[1]) * frac + dy;
    labels[name] = el('text', { x: mx, y: my, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#4f46e5' });
    svg.appendChild(labels[name]);
  }

  // neuron body
  svg.appendChild(el('circle', { cx: P.body[0], cy: P.body[1], r: 34, fill: '#eef0fe', stroke: '#4f46e5', 'stroke-width': 2.5 }));
  svg.appendChild(el('text', { x: P.body[0], y: P.body[1] - 4, 'text-anchor': 'middle', 'font-size': 12, fill: '#55556b' }, 'Σ + b'));
  labels.z = el('text', { x: P.body[0], y: P.body[1] + 14, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#1c1c28' });
  svg.appendChild(labels.z);
  svg.appendChild(el('text', { x: P.body[0], y: P.body[1] - 46, 'text-anchor': 'middle', 'font-size': 12, fill: '#8a8aa0' }, 'weighted sum + bias'));

  // output node
  labels.outCircle = el('circle', { cx: P.out[0], cy: P.out[1], r: 26, fill: '#4f46e5', stroke: 'none' });
  svg.appendChild(labels.outCircle);
  labels.out = el('text', { x: P.out[0], y: P.out[1] + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#fff' });
  svg.appendChild(labels.out);
  svg.appendChild(el('text', { x: P.out[0], y: P.out[1] - 34, 'text-anchor': 'middle', 'font-size': 12, fill: '#8a8aa0' }, 'output σ(z)'));
}

function styleWeightEdge(line, w) {
  line.setAttribute('stroke', w >= 0 ? '#4f46e5' : '#dc2626');
  line.setAttribute('stroke-width', Math.max(1, Math.min(10, Math.abs(w) * 3)));
  line.setAttribute('opacity', Math.abs(w) < 0.05 ? 0.25 : 0.9);
}

function updateNeuron() {
  const v = {};
  for (const id of ['x1', 'x2', 'w1', 'w2', 'b']) {
    v[id] = parseFloat($(id).value);
    $(id + '-out').textContent = v[id].toFixed(2);
  }
  const z = v.w1 * v.x1 + v.w2 * v.x2 + v.b;
  const a = sigmoid(z);

  labels.x1.textContent = v.x1.toFixed(2);
  labels.x2.textContent = v.x2.toFixed(2);
  labels.w1.textContent = 'w₁=' + v.w1.toFixed(1);
  labels.w2.textContent = 'w₂=' + v.w2.toFixed(1);
  labels.w1.setAttribute('fill', v.w1 >= 0 ? '#4f46e5' : '#dc2626');
  labels.w2.setAttribute('fill', v.w2 >= 0 ? '#4f46e5' : '#dc2626');
  labels.z.textContent = z.toFixed(2);
  labels.out.textContent = a.toFixed(2);
  styleWeightEdge(edges.x1, v.w1);
  styleWeightEdge(edges.x2, v.w2);
  // output node color tracks activation strength
  const t = Math.round(a * 255);
  labels.outCircle.setAttribute('fill', `rgb(${79 + (234 - 79) * (1 - a)}, ${70 + (140 - 70) * (1 - a)}, ${229 - (229 - 31) * (1 - a)})`);
  labels.outCircle.setAttribute('fill', a > 0.5 ? '#4f46e5' : '#9c9cb8');

  $('neuron-formula').innerHTML =
    `z = <span class="hl">${v.w1.toFixed(1)}</span>·${v.x1.toFixed(2)} + ` +
    `<span class="hl">${v.w2.toFixed(1)}</span>·${v.x2.toFixed(2)} + ` +
    `<span class="hl">${v.b.toFixed(1)}</span> = <b>${z.toFixed(2)}</b>` +
    `&nbsp;&nbsp;→&nbsp;&nbsp;output = σ(${z.toFixed(2)}) = <span class="hl2">${a.toFixed(3)}</span>`;
}

buildNeuronSvg();
for (const id of ['x1', 'x2', 'w1', 'w2', 'b']) $(id).addEventListener('input', updateNeuron);
updateNeuron();

/* ================================================================
   Widget 2: trainable MLP playground
   ================================================================ */

// --- tiny MLP: layers of {W, b}, tanh hidden activations, sigmoid output ---
function makeNet(sizes) {
  const layers = [];
  for (let l = 1; l < sizes.length; l++) {
    const fanIn = sizes[l - 1];
    layers.push({
      W: Array.from({ length: sizes[l] }, () =>
        Array.from({ length: fanIn }, () => (Math.random() * 2 - 1) / Math.sqrt(fanIn))),
      b: Array.from({ length: sizes[l] }, () => 0),
    });
  }
  return { sizes, layers };
}

function forward(net, x) {
  // returns activations for every layer (needed for backprop)
  const acts = [x];
  let a = x;
  net.layers.forEach((layer, li) => {
    const last = li === net.layers.length - 1;
    const next = layer.W.map((row, j) => {
      let z = layer.b[j];
      for (let i = 0; i < row.length; i++) z += row[i] * a[i];
      return last ? sigmoid(z) : Math.tanh(z);
    });
    acts.push(next);
    a = next;
  });
  return acts;
}

// One full-batch gradient step with binary cross-entropy loss. Returns loss.
function trainStep(net, points, lr) {
  const L = net.layers.length;
  const gW = net.layers.map((l) => l.W.map((r) => r.map(() => 0)));
  const gb = net.layers.map((l) => l.b.map(() => 0));
  let loss = 0;

  for (const p of points) {
    const acts = forward(net, [p.x, p.y]);
    const out = acts[L][0];
    const y = p.label;
    loss += -(y * Math.log(out + 1e-9) + (1 - y) * Math.log(1 - out + 1e-9));

    // delta for sigmoid + BCE simplifies to (out - y)
    let delta = [out - y];
    for (let l = L - 1; l >= 0; l--) {
      const aPrev = acts[l];
      for (let j = 0; j < delta.length; j++) {
        gb[l][j] += delta[j];
        for (let i = 0; i < aPrev.length; i++) gW[l][j][i] += delta[j] * aPrev[i];
      }
      if (l > 0) {
        const newDelta = aPrev.map((av, i) => {
          let s = 0;
          for (let j = 0; j < delta.length; j++) s += net.layers[l].W[j][i] * delta[j];
          return s * (1 - av * av); // tanh'
        });
        delta = newDelta;
      }
    }
  }

  const n = points.length;
  net.layers.forEach((layer, l) => {
    layer.W.forEach((row, j) => {
      layer.b[j] -= (lr * gb[l][j]) / n;
      for (let i = 0; i < row.length; i++) row[i] -= (lr * gW[l][j][i]) / n;
    });
  });
  return loss / n;
}

// --- datasets (coordinates in [-1, 1]) ---
const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.66;

const presets = {
  blobs() {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      pts.push({ x: -0.5 + gauss() * 0.35, y: -0.45 + gauss() * 0.35, label: 1 });
      pts.push({ x: 0.5 + gauss() * 0.35, y: 0.45 + gauss() * 0.35, label: 0 });
    }
    return pts;
  },
  xor() {
    const pts = [];
    for (let i = 0; i < 100; i++) {
      const x = rand(-1, 1), y = rand(-1, 1);
      if (Math.abs(x) < 0.08 || Math.abs(y) < 0.08) continue;
      pts.push({ x, y, label: x * y > 0 ? 1 : 0 });
    }
    return pts;
  },
  circle() {
    const pts = [];
    for (let i = 0; i < 55; i++) {
      const t = rand(0, Math.PI * 2), r = rand(0, 0.38);
      pts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r, label: 1 });
    }
    for (let i = 0; i < 55; i++) {
      const t = rand(0, Math.PI * 2), r = rand(0.62, 0.95);
      pts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r, label: 0 });
    }
    return pts;
  },
  spiral() {
    const pts = [];
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 60; i++) {
        const t = (i / 60) * 3.2 + arm * Math.PI;
        const r = 0.08 + (i / 60) * 0.85;
        pts.push({
          x: Math.cos(t) * r + gauss() * 0.03,
          y: Math.sin(t) * r + gauss() * 0.03,
          label: arm,
        });
      }
    }
    return pts;
  },
};

// --- playground state & rendering ---
const board = $('board');
const bctx = board.getContext('2d');
const lossCanvas = $('loss-chart');
const lctx = lossCanvas.getContext('2d');

let net = makeNet([2, 8, 8, 1]);
let points = presets.xor();
let running = false;
let steps = 0;
let lossHistory = [];
let clickLabel = 1; // 1 = blue

const BLUE = [79, 70, 229];
const ORANGE = [234, 140, 31];

// low-res heatmap scaled up for the boundary background
const heat = document.createElement('canvas');
heat.width = 70; heat.height = 52;
const hctx = heat.getContext('2d');

const toPx = (p) => [(p.x + 1) / 2 * board.width, (1 - (p.y + 1) / 2) * board.height];

function drawBoard() {
  // boundary heatmap
  const img = hctx.createImageData(heat.width, heat.height);
  for (let r = 0; r < heat.height; r++) {
    for (let c = 0; c < heat.width; c++) {
      const x = (c / (heat.width - 1)) * 2 - 1;
      const y = (1 - r / (heat.height - 1)) * 2 - 1;
      const out = forward(net, [x, y]).at(-1)[0];
      // blend orange (out=0) -> white (0.5) -> blue (out=1)
      const t = out * 2 - 1; // -1..1
      const base = t > 0 ? BLUE : ORANGE;
      const s = Math.abs(t) * 0.55;
      const k = (r * heat.width + c) * 4;
      img.data[k] = 255 + (base[0] - 255) * s;
      img.data[k + 1] = 255 + (base[1] - 255) * s;
      img.data[k + 2] = 255 + (base[2] - 255) * s;
      img.data[k + 3] = 255;
    }
  }
  hctx.putImageData(img, 0, 0);
  bctx.imageSmoothingEnabled = true;
  bctx.drawImage(heat, 0, 0, board.width, board.height);

  // points
  for (const p of points) {
    const [px, py] = toPx(p);
    bctx.beginPath();
    bctx.arc(px, py, 5, 0, Math.PI * 2);
    bctx.fillStyle = p.label === 1 ? 'rgb(79,70,229)' : 'rgb(234,140,31)';
    bctx.fill();
    bctx.lineWidth = 1.5;
    bctx.strokeStyle = '#fff';
    bctx.stroke();
  }
}

function drawLossChart() {
  const w = lossCanvas.width, h = lossCanvas.height;
  lctx.clearRect(0, 0, w, h);
  lctx.fillStyle = '#fdfdfc';
  lctx.fillRect(0, 0, w, h);
  lctx.fillStyle = '#8a8aa0';
  lctx.font = '11px sans-serif';
  lctx.fillText('loss over training steps', 10, 16);
  if (lossHistory.length < 2) return;
  const max = Math.max(...lossHistory, 0.75);
  lctx.beginPath();
  lossHistory.forEach((v, i) => {
    const x = (i / (lossHistory.length - 1)) * (w - 20) + 10;
    const y = h - 10 - (v / max) * (h - 34);
    i === 0 ? lctx.moveTo(x, y) : lctx.lineTo(x, y);
  });
  lctx.strokeStyle = '#4f46e5';
  lctx.lineWidth = 2;
  lctx.stroke();
}

function currentLr() {
  return Math.pow(10, parseFloat($('lr').value));
}

function frame() {
  if (running && points.length > 0) {
    let loss = 0;
    for (let i = 0; i < 10; i++) loss = trainStep(net, points, currentLr());
    steps += 10;
    lossHistory.push(loss);
    if (lossHistory.length > 300) lossHistory.shift();
    $('epoch').textContent = steps;
    $('loss').textContent = Number.isFinite(loss) ? loss.toFixed(4) : 'diverged!';
    drawBoard();
    drawLossChart();
  }
  requestAnimationFrame(frame);
}

function resetNet() {
  net = makeNet([2, 8, 8, 1]);
  steps = 0;
  lossHistory = [];
  $('epoch').textContent = '0';
  $('loss').textContent = '—';
  drawBoard();
  drawLossChart();
}

// --- wiring ---
$('train-btn').addEventListener('click', () => {
  running = !running;
  $('train-btn').textContent = running ? '⏸ Pause' : '▶ Train';
  $('train-btn').classList.toggle('primary', !running);
  $('train-btn').classList.toggle('toggled', running);
});
$('reset-btn').addEventListener('click', resetNet);
$('preset').addEventListener('change', (e) => {
  points = presets[e.target.value]();
  resetNet();
});
$('class-blue').addEventListener('click', () => {
  clickLabel = 1;
  $('class-blue').style.cssText = 'background:#4f46e5;border-color:#4f46e5;color:#fff;';
  $('class-orange').style.cssText = '';
});
$('class-orange').addEventListener('click', () => {
  clickLabel = 0;
  $('class-orange').style.cssText = 'background:#ea8c1f;border-color:#ea8c1f;color:#fff;';
  $('class-blue').style.cssText = '';
});
board.addEventListener('click', (e) => {
  const rect = board.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = (1 - (e.clientY - rect.top) / rect.height) * 2 - 1;
  points.push({ x, y, label: clickLabel });
  drawBoard();
});
const lrOut = () => { $('lr-out').textContent = currentLr().toFixed(3); };
$('lr').addEventListener('input', lrOut);
lrOut();

drawBoard();
drawLossChart();
frame();
