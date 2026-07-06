// Module 2: gradient descent on a 1-D loss landscape.

const $ = (id) => document.getElementById(id);

// Loss landscape: a quartic with two valleys of different depth.
const f = (w) => 0.05 * w ** 4 - 0.55 * w ** 2 + 0.12 * w + 1.9;
const df = (w) => 0.2 * w ** 3 - 1.1 * w + 0.12;

const W_MIN = -4, W_MAX = 4;

const canvas = $('landscape');
const ctx = canvas.getContext('2d');
const chart = $('loss-steps');
const cctx = chart.getContext('2d');

// vertical range of f on the domain (computed once)
let F_MIN = Infinity, F_MAX = -Infinity;
for (let w = W_MIN; w <= W_MAX; w += 0.01) {
  F_MIN = Math.min(F_MIN, f(w));
  F_MAX = Math.max(F_MAX, f(w));
}
const PAD = 0.35;
F_MIN -= PAD; F_MAX += PAD;

const wToX = (w) => ((w - W_MIN) / (W_MAX - W_MIN)) * canvas.width;
const xToW = (x) => W_MIN + (x / canvas.width) * (W_MAX - W_MIN);
const fToY = (v) => canvas.height - ((v - F_MIN) / (F_MAX - F_MIN)) * canvas.height;

let w = 3.4;            // current weight (ball position)
let steps = 0;
let running = false;
let history = [f(w)];
let trail = [w];
let diverged = false;

const lr = () => Math.pow(10, parseFloat($('lr').value));

function drawLandscape() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fdfdfc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // axis hints
  ctx.fillStyle = '#8a8aa0';
  ctx.font = '12px sans-serif';
  ctx.fillText('loss (how wrong the model is)', 12, 18);
  ctx.fillText('weight value w →', canvas.width - 120, canvas.height - 10);

  // curve
  ctx.beginPath();
  for (let x = 0; x <= canvas.width; x += 2) {
    const y = fToY(f(xToW(x)));
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#1c1c28';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // trail of previous positions
  trail.slice(-40).forEach((tw, i, arr) => {
    ctx.beginPath();
    ctx.arc(wToX(tw), fToY(f(tw)), 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(79, 70, 229, ${0.08 + (i / arr.length) * 0.25})`;
    ctx.fill();
  });

  if (diverged) {
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('💥 diverged! (ball flew off the landscape — learning rate too high)', 60, 50);
    return;
  }

  const bx = wToX(w), by = fToY(f(w));

  // gradient arrow (points uphill; step goes the other way)
  const slope = df(w);
  const len = Math.max(-90, Math.min(90, slope * 40));
  ctx.beginPath();
  ctx.moveTo(bx, by - 22);
  ctx.lineTo(bx + len, by - 22);
  ctx.strokeStyle = '#ea8c1f';
  ctx.lineWidth = 3;
  ctx.stroke();
  // arrowhead
  const dir = Math.sign(len) || 1;
  ctx.beginPath();
  ctx.moveTo(bx + len, by - 22);
  ctx.lineTo(bx + len - 8 * dir, by - 27);
  ctx.lineTo(bx + len - 8 * dir, by - 17);
  ctx.fillStyle = '#ea8c1f';
  ctx.fill();
  ctx.fillStyle = '#ea8c1f';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('uphill', bx + len / 2 - 14, by - 30);

  // ball
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#4f46e5';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
}

function drawChart() {
  const cw = chart.width, ch = chart.height;
  cctx.clearRect(0, 0, cw, ch);
  cctx.fillStyle = '#fdfdfc';
  cctx.fillRect(0, 0, cw, ch);
  cctx.fillStyle = '#8a8aa0';
  cctx.font = '11px sans-serif';
  cctx.fillText('loss after each step', 10, 16);
  if (history.length < 2) return;
  const shown = history.slice(-120);
  const max = Math.max(...shown), min = Math.min(...shown);
  const span = Math.max(max - min, 0.01);
  cctx.beginPath();
  shown.forEach((v, i) => {
    const x = 10 + (i / (shown.length - 1)) * (cw - 20);
    const y = ch - 12 - ((v - min) / span) * (ch - 38);
    i === 0 ? cctx.moveTo(x, y) : cctx.lineTo(x, y);
  });
  cctx.strokeStyle = '#4f46e5';
  cctx.lineWidth = 2;
  cctx.stroke();
}

function readout() {
  $('steps').textContent = steps;
  $('w-val').textContent = diverged ? '—' : w.toFixed(3);
  $('loss-val').textContent = diverged ? '∞' : f(w).toFixed(3);
  $('grad-val').textContent = diverged ? '—' : df(w).toFixed(3);
}

function step() {
  if (diverged) return;
  w = w - lr() * df(w);
  steps++;
  if (!Number.isFinite(w) || Math.abs(w) > 12) {
    diverged = true;
    stopRun();
  } else {
    trail.push(w);
    history.push(f(w));
  }
  drawLandscape();
  drawChart();
  readout();
}

let timer = null;
function stopRun() {
  running = false;
  clearInterval(timer);
  $('run-btn').textContent = '▶ Run';
  $('run-btn').classList.add('primary');
  $('run-btn').classList.remove('toggled');
}
function startRun() {
  running = true;
  $('run-btn').textContent = '⏸ Pause';
  $('run-btn').classList.remove('primary');
  $('run-btn').classList.add('toggled');
  timer = setInterval(() => {
    step();
    // auto-stop when settled at a flat point
    if (!diverged && Math.abs(df(w)) < 1e-4) stopRun();
  }, 120);
}

function reset(newW = 3.4) {
  stopRun();
  w = newW;
  steps = 0;
  diverged = false;
  trail = [w];
  history = [f(w)];
  drawLandscape();
  drawChart();
  readout();
}

$('step-btn').addEventListener('click', () => { stopRun(); step(); });
$('run-btn').addEventListener('click', () => (running ? stopRun() : startRun()));
$('reset-btn').addEventListener('click', () => reset());
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
  reset(xToW(x));
});

const lrOut = () => { $('lr-out').textContent = lr().toFixed(3); };
$('lr').addEventListener('input', lrOut);
lrOut();

reset();
