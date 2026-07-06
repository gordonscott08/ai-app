// Module 5: trigram language model with backoff, trained on an embedded
// storybook corpus, generating one token at a time with temperature sampling.

const $ = (id) => document.getElementById(id);

/* ================================================================
   The training corpus: ~100 simple sentences with heavy word reuse,
   so bigram/trigram statistics are rich enough to be fun.
   ================================================================ */
const CORPUS = `
the cat sat on the mat . the cat saw a bird in the tree . the bird sang a little song .
the dog chased the cat around the garden . the cat ran up the old tree . the dog barked at the tree .
the sun was warm and bright . the cat slept in the warm sun . the dog slept on the mat .
a bird flew over the garden . the cat watched the bird from the tree . the dog watched the cat .
the old wizard lived in a tall tower . the wizard had a black cat . the cat followed the wizard everywhere .
the wizard read a big book of spells . the book was old and dusty . the wizard cast a spell on the dragon .
the dragon slept on a pile of gold . the dragon woke up and roared . the knight ran away from the dragon .
the brave knight rode a white horse . the horse ran across the green field . the knight found the tower .
the wizard gave the knight a magic sword . the sword glowed with a blue light . the knight thanked the wizard .
the dragon flew over the tower . the dragon saw the knight in the field . the knight raised the magic sword .
the dragon landed in the garden . the dragon was not angry . the dragon was lonely and sad .
the knight put down the sword . the cat sat on the dragon . the dragon smiled at the cat .
the wizard laughed and made tea . the knight and the dragon became friends . they all lived in the tower .
the cat liked the pile of gold . the bird built a nest in the tower . the horse ate the green grass .
a little mouse lived under the mat . the mouse was afraid of the cat . the cat was afraid of the dog .
the dog was afraid of the dragon . the dragon was afraid of the mouse . everyone laughed at that .
the wizard made a magic potion . the potion turned the cat blue . the blue cat looked very funny .
the mouse drank the potion too . the mouse grew big and strong . the big mouse chased the dog .
the sun set over the field . the stars came out one by one . the moon rose over the tower .
the cat slept on the pile of gold . the dog slept by the door . the dragon slept in the garden .
the knight told a long story . the wizard fell asleep in his chair . the bird sang a quiet song .
the morning came and the sun rose . the cat woke up first . the cat woke the dog and the dragon .
they had breakfast in the garden . the wizard made toast and tea . the dragon burned the toast a little .
the bird flew to the field . the horse and the bird were friends . the mouse rode on the horse .
the knight polished the magic sword . the sword was bright and sharp . the wizard read another book .
a storm came over the field . the rain fell on the tower . everyone ran inside the tower .
the dragon was too big for the door . the wizard cast a spell on the door . the door grew big and wide .
the dragon sat by the warm fire . the cat sat on the dragon again . the storm passed in the night .
`;

/* ================================================================
   "Training": count trigrams, bigrams, and unigrams.
   ================================================================ */
const S = '<start>';
const tokens = CORPUS.trim().split(/\s+/);

const tri = new Map();   // "w1 w2" -> Map(next -> count)
const bi = new Map();    // "w1"    -> Map(next -> count)
const uni = new Map();   // word    -> count

function bump(map, key, next) {
  if (!map.has(key)) map.set(key, new Map());
  const m = map.get(key);
  m.set(next, (m.get(next) || 0) + 1);
}

{
  // treat "." as a sentence boundary: after it, context resets to <start>
  let w1 = S, w2 = S;
  for (const t of tokens) {
    bump(tri, `${w1} ${w2}`, t);
    bump(bi, w2, t);
    uni.set(t, (uni.get(t) || 0) + 1);
    if (t === '.') { w1 = S; w2 = S; } else { w1 = w2; w2 = t; }
  }
}

// Next-token distribution for a context, with backoff: trigram -> bigram -> unigram.
function distribution(w1, w2) {
  let counts, used;
  if (tri.has(`${w1} ${w2}`)) { counts = tri.get(`${w1} ${w2}`); used = 'the last two words'; }
  else if (bi.has(w2)) { counts = bi.get(w2); used = 'only the last word (backoff)'; }
  else { counts = uni; used = 'overall word frequency (full backoff)'; }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const probs = [...counts.entries()].map(([w, c]) => [w, c / total]);
  probs.sort((a, b) => b[1] - a[1]);
  return { probs, used };
}

// Temperature reshaping: p^(1/T), renormalized.
function applyTemperature(probs, T) {
  const powed = probs.map(([w, p]) => [w, Math.pow(p, 1 / Math.max(T, 1e-6))]);
  const sum = powed.reduce((a, [, p]) => a + p, 0);
  return powed.map(([w, p]) => [w, p / sum]);
}

function sample(probs) {
  const r = Math.random();
  let acc = 0;
  for (const [w, p] of probs) {
    acc += p;
    if (r <= acc) return w;
  }
  return probs[probs.length - 1][0];
}

/* ================================================================
   UI state and rendering
   ================================================================ */
let generated = [];      // tokens produced so far (includes prompt)
let promptLen = 0;
let lastPick = null;
let autoTimer = null;

const temperature = () => parseFloat($('temp').value);

function context() {
  // last two non-start tokens, resetting at sentence boundaries like training did
  let w1 = S, w2 = S;
  for (const t of generated) {
    if (t === '.') { w1 = S; w2 = S; } else { w1 = w2; w2 = t; }
  }
  return [w1, w2];
}

function renderText() {
  const holder = $('gen-text');
  holder.innerHTML = '';
  generated.forEach((t, i) => {
    const s = document.createElement('span');
    const isLatest = i === generated.length - 1 && i >= promptLen;
    s.className = 'tok ' + (i < promptLen ? 'prompt' : isLatest ? 'latest' : 'new');
    s.textContent = t;
    holder.appendChild(s);
    holder.appendChild(document.createTextNode(' '));
  });
  const cursor = document.createElement('span');
  cursor.textContent = '▌';
  cursor.style.color = '#4f46e5';
  holder.appendChild(cursor);
}

// The distribution currently shown in the bars. After a step this is the
// distribution the sampler *just drew from* (so the picked bar makes sense);
// otherwise it's the upcoming prediction for the current context.
function currentBarData() {
  const [w1, w2] = context();
  const { probs, used } = distribution(w1, w2);
  const shaped = applyTemperature(probs, temperature());
  const ctxShown = [w1, w2].filter((w) => w !== S).join(' ') || '(start of sentence)';
  return { shaped, used, ctxShown };
}

function renderBars(data, pick = null) {
  const { shaped, used, ctxShown } = data;
  const holder = $('prob-bars');
  holder.innerHTML = '';
  shaped.slice(0, 8).forEach(([w, p]) => {
    const bar = document.createElement('div');
    bar.className = 'prob-bar' + (w === pick ? ' picked' : '');
    bar.innerHTML =
      `<span class="w">${w}</span>` +
      `<span class="track"><span class="fill" style="width:${(p * 100).toFixed(1)}%"></span></span>` +
      `<span class="pct">${(p * 100).toFixed(1)}%</span>`;
    holder.appendChild(bar);
  });
  $('bars-title').textContent = pick
    ? 'The table the sampler just drew from'
    : 'What the model expects next';
  $('context-note').innerHTML =
    `Context the model ${pick ? 'saw' : 'sees'}: <b>“…${ctxShown}”</b> — prediction based on ${used}. ` +
    (shaped.length > 8 ? `Showing top 8 of ${shaped.length} candidates.` : '');
}

function step() {
  const data = currentBarData();
  lastPick = sample(data.shaped);
  renderBars(data, lastPick); // show the table the pick came from
  generated.push(lastPick);
  renderText();
  // stop auto-run at a natural end
  if (autoTimer && generated.length - promptLen >= 60) stopAuto();
}

function stopAuto() {
  clearInterval(autoTimer);
  autoTimer = null;
  $('auto-btn').textContent = '▶ Auto-generate';
  $('auto-btn').classList.remove('toggled');
}

function reset() {
  stopAuto();
  generated = $('prompt-select').value.split(' ');
  promptLen = generated.length;
  lastPick = null;
  renderText();
  renderBars(currentBarData());
}

$('step-btn').addEventListener('click', () => { stopAuto(); step(); });
$('auto-btn').addEventListener('click', () => {
  if (autoTimer) { stopAuto(); return; }
  $('auto-btn').textContent = '⏸ Stop';
  $('auto-btn').classList.add('toggled');
  autoTimer = setInterval(step, 450);
});
$('reset-btn').addEventListener('click', reset);
$('prompt-select').addEventListener('change', reset);
$('temp').addEventListener('input', () => {
  $('temp-out').textContent = temperature().toFixed(2);
  renderBars(currentBarData());
});

reset();
