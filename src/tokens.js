// Module 3: toy tokenizer + hand-crafted embedding space.

const $ = (id) => document.getElementById(id);

/* ================================================================
   Widget 1: toy tokenizer (greedy longest-match against a mini vocab)
   ================================================================ */

// Common words + subword pieces, roughly ordered like a real BPE vocab
// (frequent whole words early, pieces later). Single characters are the
// fallback so *anything* can be tokenized.
const WORDS = [
  'the', 'and', 'was', 'for', 'that', 'with', 'this', 'have', 'from', 'not',
  'are', 'but', 'what', 'about', 'which', 'when', 'will', 'there', 'their',
  'would', 'could', 'should', 'people', 'time', 'year', 'good', 'some', 'them',
  'other', 'than', 'then', 'into', 'only', 'over', 'very', 'your', 'just',
  'think', 'know', 'take', 'see', 'come', 'work', 'life', 'world', 'day',
  'man', 'woman', 'child', 'cat', 'dog', 'robot', 'computer', 'model', 'word',
  'language', 'network', 'neural', 'token', 'learn', 'train',
];
const PIECES = [
  'ing', 'tion', 'sion', 'ment', 'ness', 'able', 'ible', 'ful', 'less', 'ous',
  'ally', 'est', 'ist', 'ism', 'ity', 'ate', 'ive', 'ize', 'ify', 'ship',
  'un', 're', 'in', 'dis', 'pre', 'mis', 'non', 'over', 'sub', 'inter',
  'er', 'ed', 'ly', 'es', 'al', 'en', 'an', 'ar', 'or', 'at', 'it', 'is',
  'on', 'st', 'th', 'ch', 'sh', 'ck', 'll', 'ss', 'ee', 'oo', 'ea', 'ou',
  'br', 'tr', 'cr', 'gr', 'str', 'situ', 'break', 'think', 'terest',
];
const CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('');

// vocab: index = token ID (longer/word entries get low IDs, chars at the end)
const VOCAB = [...WORDS, ...PIECES.filter((p) => !WORDS.includes(p)), ...CHARS];
const VOCAB_SET = new Map(VOCAB.map((t, i) => [t, i]));

// Greedy longest-match tokenization of a single lowercase word.
function tokenizeWord(word) {
  const tokens = [];
  let i = 0;
  while (i < word.length) {
    let best = null;
    for (let len = Math.min(word.length - i, 10); len >= 1; len--) {
      const cand = word.slice(i, i + len);
      if (VOCAB_SET.has(cand)) { best = cand; break; }
    }
    if (!best) best = word[i]; // unknown char: pass through, id -1
    tokens.push(best);
    i += best.length;
  }
  return tokens;
}

function tokenize(text) {
  const out = [];
  // split into word / non-word runs, keep punctuation as its own tokens
  for (const run of text.toLowerCase().match(/[a-z0-9]+|[^a-z0-9\s]+|\s+/g) ?? []) {
    if (/^\s+$/.test(run)) continue;
    if (/^[a-z0-9]+$/.test(run)) out.push(...tokenizeWord(run));
    else out.push(...run.split(''));
  }
  return out;
}

const CHIP_COLORS = ['#eef0fe', '#fdf1e0', '#e5f6ec', '#fde8e8', '#eaf3fd', '#f6e8fd'];
const CHIP_TEXT = ['#4f46e5', '#b96a10', '#15803d', '#b91c1c', '#1d6fb8', '#9333ea'];

function renderTokens() {
  const text = $('tok-input').value;
  const toks = tokenize(text);
  const strip = $('tok-strip');
  strip.innerHTML = '';
  const ids = [];
  toks.forEach((t, i) => {
    const id = VOCAB_SET.has(t) ? VOCAB_SET.get(t) : -1;
    ids.push(id);
    const chip = document.createElement('span');
    chip.className = 'token-chip';
    chip.style.background = CHIP_COLORS[i % CHIP_COLORS.length];
    chip.style.color = CHIP_TEXT[i % CHIP_TEXT.length];
    chip.innerHTML = `${t}<small>${id === -1 ? '?' : id}</small>`;
    strip.appendChild(chip);
  });
  $('tok-count').textContent = toks.length;
  $('char-count').textContent = text.length;
  const shown = ids.slice(0, 14).join(', ');
  $('tok-ids').textContent = `[${shown}${ids.length > 14 ? ', …' : ''}]`;
}

$('tok-input').addEventListener('input', renderTokens);
renderTokens();

/* ================================================================
   Widgets 2 & 3: embedding map + word math
   Hand-crafted 8-d vectors: [person, animal, food, vehicle, royal,
   gender(+m/−f), age(+adult/−young), size]
   ================================================================ */

const E = {
  king:     [1, 0, 0, 0,  1,  1,  1,  0.4],
  queen:    [1, 0, 0, 0,  1, -1,  1,  0.3],
  prince:   [1, 0, 0, 0,  1,  1, -1,  0.1],
  princess: [1, 0, 0, 0,  1, -1, -1,  0.1],
  man:      [1, 0, 0, 0,  0,  1,  1,  0.4],
  woman:    [1, 0, 0, 0,  0, -1,  1,  0.3],
  boy:      [1, 0, 0, 0,  0,  1, -1, -0.2],
  girl:     [1, 0, 0, 0,  0, -1, -1, -0.2],
  cat:      [0, 1, 0, 0,  0,  0,  1, -0.4],
  kitten:   [0, 1, 0, 0,  0,  0, -1, -0.7],
  dog:      [0, 1, 0, 0,  0,  0,  1, -0.2],
  puppy:    [0, 1, 0, 0,  0,  0, -1, -0.6],
  lion:     [0, 1, 0, 0,  0.4, 0, 1,  0.5],
  mouse:    [0, 1, 0, 0,  0,  0,  1, -0.9],
  horse:    [0, 1, 0, 0,  0,  0,  1,  0.7],
  apple:    [0, 0, 1, 0,  0,  0,  0, -0.5],
  banana:   [0, 0, 1, 0,  0,  0,  0, -0.4],
  bread:    [0, 0, 1, 0,  0,  0,  0, -0.3],
  cake:     [0, 0, 1, 0,  0,  0,  0, -0.3],
  pizza:    [0, 0, 1, 0,  0,  0,  0, -0.2],
  car:      [0, 0, 0, 1,  0,  0,  0,  0.5],
  truck:    [0, 0, 0, 1,  0,  0,  0,  0.9],
  bicycle:  [0, 0, 0, 1,  0,  0,  0,  0.1],
  big:      [0, 0, 0, 0,  0,  0,  0,  1.0],
  small:    [0, 0, 0, 0,  0,  0,  0, -1.0],
};
const WORDS_E = Object.keys(E);

// 2-D projection for drawing: categories fan out at fixed angles;
// gender/age/size spread words *within* a cluster.
const ANGLES = { person: 90, animal: 205, food: 330, vehicle: 25 };
function project(vec, word = '') {
  const [person, animal, food, vehicle, royal, gender, age, size] = vec;
  let x = 0, y = 0;
  const add = (mag, deg) => {
    x += mag * Math.cos((deg * Math.PI) / 180);
    y += mag * Math.sin((deg * Math.PI) / 180);
  };
  add(person * 1.0, ANGLES.person);
  add(animal * 1.0, ANGLES.animal);
  add(food * 1.0, ANGLES.food);
  add(vehicle * 1.0, ANGLES.vehicle);
  // within-cluster spread
  x += gender * 0.22 + size * 0.42;
  y += age * 0.22 + royal * 0.38;
  // deterministic per-word jitter so near-identical vectors don't stack
  let h = 0;
  for (const ch of word) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  x += ((h % 100) / 100 - 0.5) * 0.42;
  y += ((Math.floor(h / 100) % 100) / 100 - 0.5) * 0.42;
  return [x, y];
}

const cos = (a, b) => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9);
};

const neighborsOf = (vec, exclude = []) =>
  WORDS_E.filter((w) => !exclude.includes(w))
    .map((w) => [w, cos(vec, E[w])])
    .sort((a, b) => b[1] - a[1]);

// --- draw the map ---
const map = $('embed-map');
const mctx = map.getContext('2d');
let hovered = null;
let mathResult = null; // {point:[x,y], word}

const positions = {}; // word -> canvas px
{
  // compute projected extent, then fit to canvas with margins
  let xs = [], ys = [];
  for (const w of WORDS_E) { const [x, y] = project(E[w], w); xs.push(x); ys.push(y); }
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const M = 56;
  for (const w of WORDS_E) {
    const [x, y] = project(E[w], w);
    positions[w] = [
      M + ((x - minX) / (maxX - minX)) * (map.width - 2 * M),
      map.height - M - ((y - minY) / (maxY - minY)) * (map.height - 2 * M),
    ];
  }
  // relaxation pass: nudge apart any points too close to read
  const MIN_D = 46;
  for (let iter = 0; iter < 60; iter++) {
    for (let a = 0; a < WORDS_E.length; a++) {
      for (let b = a + 1; b < WORDS_E.length; b++) {
        const pa = positions[WORDS_E[a]], pb = positions[WORDS_E[b]];
        let dx = pb[0] - pa[0], dy = pb[1] - pa[1];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < MIN_D) {
          const push = (MIN_D - d) / 2;
          dx /= d; dy /= d;
          if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) { dx = 1; dy = 0; }
          pa[0] -= dx * push; pa[1] -= dy * push;
          pb[0] += dx * push; pb[1] += dy * push;
        }
      }
    }
  }
}

const CLUSTER_COLOR = (w) => {
  const v = E[w];
  if (v[0]) return '#4f46e5';       // people
  if (v[1]) return '#ea8c1f';       // animals
  if (v[2]) return '#16a34a';       // food
  if (v[3]) return '#0e88c9';       // vehicles
  return '#9333ea';                 // adjectives
};

function drawMap() {
  mctx.clearRect(0, 0, map.width, map.height);
  mctx.fillStyle = '#fdfdfc';
  mctx.fillRect(0, 0, map.width, map.height);
  mctx.fillStyle = '#b8b8c8';
  mctx.font = '11px sans-serif';
  mctx.fillText('each word = a point · distance ≈ difference in meaning', 12, 18);

  // lines from hovered word to its top neighbors
  if (hovered) {
    const top = neighborsOf(E[hovered], [hovered]).slice(0, 3);
    for (const [w, sim] of top) {
      mctx.beginPath();
      mctx.moveTo(...positions[hovered]);
      mctx.lineTo(...positions[w]);
      mctx.strokeStyle = `rgba(79, 70, 229, ${Math.max(0.15, sim * 0.5)})`;
      mctx.lineWidth = 2;
      mctx.stroke();
    }
  }

  for (const w of WORDS_E) {
    const [x, y] = positions[w];
    const active = hovered === w;
    mctx.beginPath();
    mctx.arc(x, y, active ? 8 : 5.5, 0, Math.PI * 2);
    mctx.fillStyle = CLUSTER_COLOR(w);
    mctx.globalAlpha = hovered && !active ? 0.55 : 1;
    mctx.fill();
    mctx.globalAlpha = 1;
    mctx.font = `${active ? 'bold ' : ''}13px sans-serif`;
    mctx.fillStyle = active ? '#1c1c28' : '#55556b';
    mctx.fillText(w, x + 9, y + 4);
  }

  // word-math result marker
  if (mathResult) {
    const [x, y] = mathResult.point;
    mctx.beginPath();
    mctx.arc(x, y, 11, 0, Math.PI * 2);
    mctx.strokeStyle = '#dc2626';
    mctx.lineWidth = 3;
    mctx.stroke();
    mctx.fillStyle = '#dc2626';
    mctx.font = 'bold 12px sans-serif';
    mctx.fillText('result lands here', x + 14, y - 8);
  }
}

map.addEventListener('mousemove', (e) => {
  const rect = map.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * map.width;
  const my = ((e.clientY - rect.top) / rect.height) * map.height;
  let best = null, bestD = 28 ** 2;
  for (const w of WORDS_E) {
    const [x, y] = positions[w];
    const d = (x - mx) ** 2 + (y - my) ** 2;
    if (d < bestD) { best = w; bestD = d; }
  }
  if (best !== hovered) {
    hovered = best;
    drawMap();
    const panel = $('neighbors');
    if (hovered) {
      const rows = neighborsOf(E[hovered], [hovered]).slice(0, 5)
        .map(([w, s]) => `<div>${w.padEnd(10, ' ')} <span style="color:#8a8aa0">sim ${s.toFixed(2)}</span></div>`)
        .join('');
      panel.innerHTML = `<div style="font-weight:700; margin-bottom:6px;">${hovered}</div>${rows}`;
    } else {
      panel.innerHTML = '<em style="color:#8a8aa0;">hover a word…</em>';
    }
  }
});
map.addEventListener('mouseleave', () => { hovered = null; drawMap(); $('neighbors').innerHTML = '<em style="color:#8a8aa0;">hover a word…</em>'; });

// --- word math ---
for (const [sel, def] of [['wm-a', 'king'], ['wm-b', 'man'], ['wm-c', 'woman']]) {
  const s = $(sel);
  for (const w of WORDS_E) {
    const o = document.createElement('option');
    o.value = o.textContent = w;
    if (w === def) o.selected = true;
    s.appendChild(o);
  }
}

$('wm-go').addEventListener('click', () => {
  const a = $('wm-a').value, b = $('wm-b').value, c = $('wm-c').value;
  const target = E[a].map((v, i) => v - E[b][i] + E[c][i]);
  const ranked = neighborsOf(target, [a, b, c]);
  const [winner, sim] = ranked[0];
  const runnersUp = ranked.slice(1, 3).map(([w]) => w).join(', ');
  $('wm-result').innerHTML =
    `<span class="hl">${a}</span> − <span class="hl">${b}</span> + <span class="hl">${c}</span> ` +
    `≈ <span class="hl2" style="font-size:17px;">${winner}</span> ` +
    `<span style="color:#8a8aa0;">(similarity ${sim.toFixed(2)}; runners-up: ${runnersUp})</span>`;
  // show where the target point lands on the map
  // (reuse the same fit as `positions` by projecting and re-fitting against known words)
  const [tx, ty] = project(target, ranked[0][0]);
  let xs = [], ys = [];
  for (const w of WORDS_E) { const [x, y] = project(E[w], w); xs.push(x); ys.push(y); }
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const M = 56;
  mathResult = {
    point: [
      M + ((tx - minX) / (maxX - minX)) * (map.width - 2 * M),
      map.height - M - ((ty - minY) / (maxY - minY)) * (map.height - 2 * M),
    ],
  };
  drawMap();
});

drawMap();
