// Module 4: attention visualization on a Winograd-style sentence.

const $ = (id) => document.getElementById(id);
const SVG_NS = 'http://www.w3.org/2000/svg';

const TOKENS = ['The', 'trophy', 'didn’t', 'fit', 'in', 'the', 'suitcase', 'because', 'it', 'was', 'too', 'BIG'];
const N = TOKENS.length;

// Hand-set "interesting" attention pairs per variant: from -> {to: strength}.
// Everything else falls back to mild locality (attend to nearby words).
const SPECIAL = {
  big: {
    1: { 3: 2.0, 11: 1.6 },          // trophy -> fit, big
    3: { 1: 2.4, 6: 1.8 },           // fit -> trophy, suitcase
    6: { 4: 1.6, 3: 1.4 },           // suitcase -> in, fit
    8: { 1: 3.2, 6: 0.7, 11: 1.5 },  // it -> TROPHY (plus the adjective)
    11: { 8: 2.4, 1: 1.8 },          // big -> it, trophy
  },
  small: {
    1: { 3: 2.0, 11: 0.8 },
    3: { 1: 2.4, 6: 1.8 },
    6: { 4: 1.6, 3: 1.4 },
    8: { 6: 3.2, 1: 0.7, 11: 1.5 },  // it -> SUITCASE
    11: { 8: 2.4, 6: 1.8 },          // small -> it, suitcase
  },
};

let variant = 'big';
let selected = 8; // start on "it" — the payoff

// Build the full attention row for token i: locality + special boosts, softmax'd.
function attentionRow(i) {
  const special = SPECIAL[variant][i] || {};
  const scores = [];
  for (let j = 0; j < N; j++) {
    let s = -Math.abs(i - j) * 0.55;          // locality prior
    if (j === i) s = 0.4;                      // a bit of self-attention
    if (special[j] != null) s = special[j];    // hand-set boosts win
    scores.push(s);
  }
  const m = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

const displayTokens = () => TOKENS.map((t, i) => (i === 11 ? (variant === 'big' ? 'big' : 'small') : t));

/* ---------- arcs + clickable words, all inside one SVG ---------- */
function renderArcs() {
  const svg = $('arc-svg');
  svg.innerHTML = '';
  const W = 940, H = 190;
  const ARC_Y = 128;   // baseline the arcs sit on
  const WORD_Y = 158;  // text baseline
  const toks = displayTokens();
  // x position for each token: spread evenly, weighted by word length
  const lens = toks.map((t) => t.length + 2.5);
  const total = lens.reduce((a, b) => a + b, 0);
  const xs = [];
  let acc = 0;
  for (let i = 0; i < N; i++) {
    xs.push(((acc + lens[i] / 2) / total) * (W - 40) + 20);
    acc += lens[i];
  }

  const row = attentionRow(selected);
  row.forEach((wgt, j) => {
    if (j === selected || wgt < 0.02) return;
    const x1 = xs[selected], x2 = xs[j];
    const lift = Math.min(105, Math.abs(x2 - x1) * 0.32 + 22);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', `M ${x1} ${ARC_Y} Q ${(x1 + x2) / 2} ${ARC_Y - lift} ${x2} ${ARC_Y}`);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', '#4f46e5');
    path.setAttribute('stroke-width', Math.max(1, wgt * 22));
    path.setAttribute('opacity', Math.max(0.18, Math.min(0.9, wgt * 2.2)));
    path.setAttribute('stroke-linecap', 'round');
    svg.appendChild(path);
    // endpoint dot
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', x2);
    dot.setAttribute('cy', ARC_Y);
    dot.setAttribute('r', Math.max(2.5, wgt * 9));
    dot.setAttribute('fill', '#4f46e5');
    dot.setAttribute('opacity', 0.85);
    svg.appendChild(dot);
  });

  // marker under the selected word
  const marker = document.createElementNS(SVG_NS, 'circle');
  marker.setAttribute('cx', xs[selected]);
  marker.setAttribute('cy', ARC_Y);
  marker.setAttribute('r', 5);
  marker.setAttribute('fill', '#ea8c1f');
  svg.appendChild(marker);

  // clickable words
  toks.forEach((t, i) => {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('cursor', 'pointer');
    const wBox = lens[i] / total * (W - 40) - 4;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', xs[i] - wBox / 2);
    rect.setAttribute('y', WORD_Y - 18);
    rect.setAttribute('width', wBox);
    rect.setAttribute('height', 27);
    rect.setAttribute('rx', 7);
    rect.setAttribute('fill', i === selected ? '#4f46e5' : '#ffffff');
    rect.setAttribute('stroke', i === selected ? '#4f46e5' : '#e4e4ec');
    rect.setAttribute('stroke-width', 1.5);
    g.appendChild(rect);
    const text = document.createElementNS(SVG_NS, 'text');
    text.setAttribute('x', xs[i]);
    text.setAttribute('y', WORD_Y);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-family', 'ui-monospace, Menlo, monospace');
    text.setAttribute('font-size', 15);
    text.setAttribute('font-weight', i === selected ? 800 : 500);
    text.setAttribute('fill', i === selected ? '#ffffff' : '#1c1c28');
    text.textContent = t;
    g.appendChild(text);
    g.addEventListener('click', () => { selected = i; renderAll(); });
    svg.appendChild(g);
  });
}

/* ---------- bar chart ---------- */
function renderBars() {
  const row = attentionRow(selected);
  const toks = displayTokens();
  $('bars-title').textContent = `Where “${toks[selected]}” is looking`;
  const ranked = row.map((w, j) => [j, w]).filter(([j]) => j !== selected).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const holder = $('attn-bars');
  holder.innerHTML = '';
  for (const [j, wgt] of ranked) {
    const bar = document.createElement('div');
    bar.className = 'prob-bar';
    bar.innerHTML =
      `<span class="w">${toks[j]}</span>` +
      `<span class="track"><span class="fill" style="width:${(wgt * 100).toFixed(1)}%"></span></span>` +
      `<span class="pct">${(wgt * 100).toFixed(0)}%</span>`;
    holder.appendChild(bar);
  }
}

function renderAll() {
  renderArcs();
  renderBars();
}

$('v-big').addEventListener('click', () => {
  variant = 'big';
  $('v-big').classList.add('toggled');
  $('v-small').classList.remove('toggled');
  renderAll();
});
$('v-small').addEventListener('click', () => {
  variant = 'small';
  $('v-small').classList.add('toggled');
  $('v-big').classList.remove('toggled');
  renderAll();
});

renderAll();
