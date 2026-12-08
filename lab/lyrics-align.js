// EUTERIA lab: the lyrics of a song placed on its recording (the test page of
// the lyrics, before 3.8). Pure functions, no page: the words pasted, the words
// heard (Whisper, lab/whisper-engine.js) lined up with them, the times of the
// words not heard, the windows of the two passes, where the voice sings.
//
// Pass 1: Whisper hears the voice track window by window (30 s at most, cut
// where the voice is quiet, the silent ones left out); the words pasted are
// lined up with the words heard (Needleman-Wunsch, the ends free); a word
// matched (and trusted) takes the time it was heard, the others are spread
// over the singing between, by their letters. Pass 2: Whisper reads the words
// pasted themselves, window by window, and says where each starts (the
// cross-attention of its decoder, as for its own words).

export const RATE = 16000; // what Whisper hears
export const HOP = 0.05; // the frames of the voice's level, s
const MAX_WORD = 1.2; // s of singing a word not heard takes at most, before the first heard and after the last
// The singing a word takes, by its letters (before the first word heard and
// after the last, where nothing else says it).
const wordSpan = (key) => Math.min(MAX_WORD, 0.15 + 0.07 * key.length);

// The lyrics pasted: a line per line sung, a blank line between stanzas.
// lines[k] = { text, stanza, words: [{ text, key }] }; a word of punctuation
// alone has an empty key (shown, never lined up).
export function parseLyrics(text) {
  const lines = [];
  let stanza = 0;
  let blank = false;
  for (const raw of String(text || "").replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) {
      if (lines.length) blank = true;
      continue;
    }
    if (blank) {
      stanza++;
      blank = false;
    }
    lines.push({ text: line, stanza, words: line.split(" ").map((w) => ({ text: w, key: wordKey(w) })) });
  }
  return lines;
}

// A word as it is compared: lower case, no accents, no apostrophes, letters
// and digits only ("Perché," and "perche" are one word, "l'amore" "lamore").
export function wordKey(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

// How alike two keys are: 1 the same, 0 nothing alike (edit distance over the
// longer).
export function similarity(a, b) {
  if (a === b) return a ? 1 : 0;
  const n = a.length;
  const m = b.length;
  if (!n || !m) return 0;
  let prev = new Array(m + 1);
  let cur = new Array(m + 1);
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++) {
    cur[0] = i;
    for (let j = 1; j <= m; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    [prev, cur] = [cur, prev];
  }
  return 1 - prev[m] / Math.max(n, m);
}

const SAME = 0.75; // alike enough to be the same word
const GAP = -0.5;
const score = (s) => (s >= SAME ? 1 + s : s >= 0.5 ? 0.2 : -1);

// The words pasted (keys) lined up with the words heard (keys), in order, the
// ends free (what Whisper invents before or after, the words pasted it did
// not hear). pairs: [i, j, sim] for each word matched; anchors: Map i -> j of
// those trusted (alike, and of three letters or more or next to another one
// matched: "e", "a", "di" alone are not).
export function alignWords(pasted, heard) {
  const n = pasted.length;
  const m = heard.length;
  const W = m + 1;
  const best = new Float32Array((n + 1) * W);
  const from = new Uint8Array((n + 1) * W); // 0 both, 1 a word pasted skipped, 2 a word heard skipped
  const sims = new Float32Array((n + 1) * W);
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const s = similarity(pasted[i - 1], heard[j - 1]);
      sims[i * W + j] = s;
      const diag = best[(i - 1) * W + j - 1] + score(s);
      const up = best[(i - 1) * W + j] + GAP;
      const left = best[i * W + j - 1] + GAP;
      if (diag >= up && diag >= left) {
        best[i * W + j] = diag;
        from[i * W + j] = 0;
      } else if (up >= left) {
        best[i * W + j] = up;
        from[i * W + j] = 1;
      } else {
        best[i * W + j] = left;
        from[i * W + j] = 2;
      }
    }
  }
  // The ends free: the best cell of the last row or column.
  let bi = n;
  let bj = m;
  let top = -Infinity;
  for (let j = 0; j <= m; j++) if (best[n * W + j] > top) [top, bi, bj] = [best[n * W + j], n, j];
  for (let i = 0; i <= n; i++) if (best[i * W + m] > top) [top, bi, bj] = [best[i * W + m], i, m];
  const pairs = [];
  let i = bi;
  let j = bj;
  while (i > 0 && j > 0) {
    const f = from[i * W + j];
    if (f === 0) {
      pairs.push([i - 1, j - 1, sims[i * W + j]]);
      i--;
      j--;
    } else if (f === 1) i--;
    else j--;
  }
  pairs.reverse();
  const matched = new Map(pairs.filter((p) => p[2] >= SAME).map((p) => [p[0], p[1]]));
  const anchors = new Map();
  for (const [a, b] of matched) {
    const near = (matched.get(a - 1) === b - 1) || (matched.get(a + 1) === b + 1);
    if (pasted[a].length >= 3 || near) anchors.set(a, b);
  }
  return { pairs, anchors, score: top };
}

// Where the voice sings: frames of HOP s, loud against the track's own quiet
// and loud (gaps under 0.3 s closed, sounds under 0.15 s left out). cum[k]:
// seconds of singing before frame k.
export function activity(samples, rate = RATE, hop = HOP) {
  const size = Math.max(1, Math.round(hop * rate));
  const count = Math.ceil(samples.length / size);
  const db = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    let sum = 0;
    const a = k * size;
    const b = Math.min(samples.length, a + size);
    for (let s = a; s < b; s++) sum += samples[s] * samples[s];
    db[k] = 10 * Math.log10(sum / Math.max(1, b - a) + 1e-12);
  }
  const sorted = Float32Array.from(db).sort();
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const lo = at(0.1);
  const hi = at(0.95);
  const line = Math.max(lo + 0.3 * (hi - lo), hi - 40);
  const on = new Uint8Array(count);
  for (let k = 0; k < count; k++) on[k] = db[k] > line ? 1 : 0;
  runs(on, 0, Math.round(0.3 / hop), 1); // close short gaps
  runs(on, 1, Math.round(0.15 / hop), 0); // drop short sounds
  const cum = new Float32Array(count + 1);
  for (let k = 0; k < count; k++) cum[k + 1] = cum[k] + on[k] * hop;
  return { hop, on, cum, total: cum[count], duration: samples.length / rate, line, db };
}

// Turns runs of `value` shorter than `shortest` frames into `to` (not at the
// ends, for gaps).
function runs(on, value, shortest, to) {
  let k = 0;
  while (k < on.length) {
    if (on[k] !== value) {
      k++;
      continue;
    }
    let e = k;
    while (e < on.length && on[e] === value) e++;
    const inner = value === 1 || (k > 0 && e < on.length);
    if (e - k < shortest && inner) on.fill(to, k, e);
    k = e;
  }
}

// Seconds of singing before t.
export function sungBefore(act, t) {
  const x = t / act.hop;
  const k = Math.max(0, Math.min(act.on.length, Math.floor(x)));
  if (k >= act.on.length) return act.total;
  return act.cum[k] + (act.on[k] ? (x - k) * act.hop : 0);
}

// The time when `a` seconds of singing have gone by (the start of the next
// singing when a falls between).
export function timeOfSung(act, a) {
  if (a <= 0) {
    const k = act.on.indexOf(1);
    return k < 0 ? 0 : k * act.hop;
  }
  if (a >= act.total) {
    const k = act.on.lastIndexOf(1);
    return k < 0 ? act.duration : (k + 1) * act.hop;
  }
  let lo = 0;
  let hi = act.on.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (act.cum[mid + 1] <= a) lo = mid + 1;
    else hi = mid;
  }
  return lo * act.hop + (a - act.cum[lo]);
}

// The start and end of every word pasted (keys: their keys, "" for
// punctuation alone): those anchored where they were heard, the others
// spread by their letters over the singing between the anchors around them
// (before the first and after the last: what their letters take).
export function placeWords(keys, heard, anchors, act) {
  const n = keys.length;
  const start = new Float64Array(n);
  const end = new Float64Array(n);
  const known = new Uint8Array(n);
  for (const [i, j] of anchors) {
    start[i] = heard[j].start;
    end[i] = Math.max(heard[j].end, heard[j].start + 0.05);
    known[i] = 1;
  }
  const weight = (i) => Math.max(1, keys[i].length) + 1;
  const spread = (lo, hi, a0, a1) => {
    // words lo..hi (none known) over seconds of singing a0..a1
    let total = 0;
    for (let i = lo; i <= hi; i++) total += weight(i);
    let acc = 0;
    for (let i = lo; i <= hi; i++) {
      start[i] = timeOfSung(act, a0 + ((a1 - a0) * acc) / total);
      acc += weight(i);
      end[i] = timeOfSung(act, a0 + ((a1 - a0) * acc) / total);
    }
  };
  const list = [...anchors.keys()].sort((a, b) => a - b);
  if (!list.length) {
    // nothing heard: the words over all the singing
    if (n) spread(0, n - 1, 0, act.total);
    return { start, end, known };
  }
  // before the first anchor
  const first = list[0];
  if (first > 0) {
    const a1 = sungBefore(act, start[first]);
    let need = 0;
    for (let i = 0; i < first; i++) need += wordSpan(keys[i]);
    spread(0, first - 1, Math.max(0, a1 - need), a1);
  }
  // between anchors
  for (let k = 0; k + 1 < list.length; k++) {
    const a = list[k];
    const b = list[k + 1];
    if (b - a < 2) continue;
    let a0 = sungBefore(act, end[a]);
    let a1 = sungBefore(act, start[b]);
    if (a1 - a0 < 0.05 * (b - a - 1)) {
      // no singing heard between: straight in time
      const t0 = end[a];
      const t1 = Math.max(t0, start[b]);
      const total = b - a;
      for (let i = a + 1; i < b; i++) {
        start[i] = t0 + ((t1 - t0) * (i - a - 1)) / total;
        end[i] = t0 + ((t1 - t0) * (i - a)) / total;
      }
      continue;
    }
    spread(a + 1, b - 1, a0, a1);
  }
  // after the last
  const last = list[list.length - 1];
  if (last < n - 1) {
    const a0 = sungBefore(act, end[last]);
    let need = 0;
    for (let i = last + 1; i < n; i++) need += wordSpan(keys[i]);
    spread(last + 1, n - 1, a0, Math.min(act.total, a0 + need));
  }
  // in order, whatever Whisper said
  for (let i = 1; i < n; i++) if (start[i] < start[i - 1]) start[i] = start[i - 1];
  for (let i = 0; i < n; i++) if (end[i] < start[i]) end[i] = start[i];
  return { start, end, known };
}

// The windows of pass 1: 30 s at most, cut where the voice is quietest in
// their last 12 s, from the first singing; those with under 0.5 s of singing
// left out.
export function hearingWindows(act, { length = 30, min = 18 } = {}) {
  const out = [];
  const firstOn = act.on.indexOf(1);
  if (firstOn < 0) return out;
  let s = Math.max(0, firstOn * act.hop - 0.5);
  const end = act.duration;
  const half = Math.round(0.25 / act.hop);
  while (s < end - 0.2) {
    let to;
    if (s + length >= end) to = end;
    else {
      let bestK = -1;
      let bestV = Infinity;
      const k0 = Math.ceil((s + min) / act.hop);
      const k1 = Math.floor((s + length - 0.5) / act.hop);
      for (let k = k0; k <= k1; k++) {
        let v = 0;
        for (let d = -half; d <= half; d++) {
          const q = k + d;
          if (q >= 0 && q < act.on.length) v += act.on[q] * 1000 + (act.db[q] + 120);
        }
        if (v <= bestV) [bestV, bestK] = [v, k];
      }
      to = bestK < 0 ? s + length : bestK * act.hop;
    }
    const sung = sungBefore(act, to) - sungBefore(act, s);
    if (sung >= 0.5) out.push({ from: s, to, sung });
    s = to;
  }
  return out;
}

// The windows of pass 2: the words (in order, by their start) that start in
// the first `span` s of a window, at most `maxWords`; the audio from a little
// before the first to 3 s after the last, 30 s at most.
export function readingWindows(start, keys, duration, { span = 25, maxWords = 110, lead = 0.8, length = 30 } = {}) {
  const out = [];
  let i = 0;
  const n = start.length;
  while (i < n) {
    while (i < n && !keys[i]) i++;
    if (i >= n) break;
    const from = Math.max(0, start[i] - lead);
    const words = [];
    while (i < n && words.length < maxWords && (start[i] < from + span || !words.length)) {
      if (keys[i]) words.push(i);
      i++;
    }
    const lastStart = start[words[words.length - 1]];
    const to = Math.min(duration, from + length, Math.max(lastStart + 3, from + 2));
    out.push({ from, to, words });
  }
  return out;
}

// Whether the lyrics are Italian or English, by their short words.
export function guessLanguage(text) {
  const words = String(text || "").toLowerCase().split(/[^\p{L}']+/u);
  const it = new Set(["che", "di", "e", "il", "la", "non", "per", "un", "una", "mi", "ti", "si", "lo", "le", "gli", "del", "della", "sono", "ho", "ma", "come", "con", "nel", "io", "tu", "è", "più", "cosa", "anche", "se"]);
  const en = new Set(["the", "and", "you", "i", "to", "a", "of", "in", "my", "is", "it", "me", "your", "that", "on", "for", "be", "we", "all", "love", "don't", "i'm", "with", "so", "but", "what", "no", "oh", "can", "this"]);
  let a = 0;
  let b = 0;
  for (const w of words) {
    if (it.has(w)) a++;
    if (en.has(w)) b++;
  }
  return a > b ? "it" : "en";
}
