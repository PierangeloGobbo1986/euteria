// The lyrics of a song placed on its recording (3.9.0, the Lyrics tab:
// src/lyrics.js alignLyrics(); first on the test page of lab/). Pure
// functions, no page: the words pasted, the words heard (Whisper,
// src/whisper-engine.js) lined up with them, the times of the words not
// heard, the windows of the two passes, where the voice sings.
//
// Pass 1: Whisper hears the voice track window by window (30 s at most, cut
// where the voice is quiet, the silent ones left out); the words pasted are
// lined up with the words heard (Needleman-Wunsch, the ends free); a word
// matched (and trusted) takes the time it was heard, the others are spread
// over the singing between, by their letters. Pass 2: Whisper reads the words
// pasted themselves, window by window, and says where each starts (the
// cross-attention of its decoder, as for its own words): whole lines, a
// comma where a line ends (a pause, as Whisper writes one), the word before
// the window read first (a word of context, so that the first one is not
// pulled to the window's start). The times kept (finalTimes): a word heard
// where it was heard; one not heard where pass 2 read it, when that falls
// between the words heard around it, else where pass 1 put it; a word put
// where the voice is silent moved to where it sings again; the first word of
// a line, not heard, far before the second, brought near it (a note held at
// the end of the line before took it early). 3.12.1: the few words of a line
// left on the far side of a long silence go to the rest of their line
// (splitLines()); a word Whisper timed and no attack of the voice moved is
// put a little later, where the voice most often starts it (afterHeard()).

import { RealFFT, hannWindow } from "./stft.js";

export const RATE = 16000; // what Whisper hears
export const HOP = 0.05; // the frames of the voice's level, s
const MAX_WORD = 1.2; // s of singing a word not heard takes at most, before the first heard and after the last
// The singing a word takes, by its letters (before the first word heard and
// after the last, where nothing else says it).
export const wordSpan = (key) => Math.min(MAX_WORD, 0.15 + 0.07 * key.length);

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

// How alike two keys are as words sung: similarity(), and a word that starts
// the other (of three letters or more: "you" and "youre", "walk" and
// "walking") alike enough to be the same.
export function likeness(a, b) {
  const s = similarity(a, b);
  if (s >= SAME) return s;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 3 && long.startsWith(short) ? SAME : s;
}

// The words pasted (keys) lined up with the words heard (keys), in order, the
// ends free (what Whisper invents before or after, the words pasted it did
// not hear). pairs: [i, j, sim] for each word matched; anchors: Map i -> j of
// those trusted (alike, and of three letters or more or next to another one
// matched: "e", "a", "di" alone are not); weak: Map i -> j of the words heard
// otherwise in their place, between two words matched (the word before and
// the word after on both sides), hints of where they are. A word heard
// otherwise elsewhere is no hint: among words sung again and again (seven
// lines of the same word) it could be any of them.
export function alignWords(pasted, heard) {
  const n = pasted.length;
  const m = heard.length;
  const W = m + 1;
  const best = new Float32Array((n + 1) * W);
  const from = new Uint8Array((n + 1) * W); // 0 both, 1 a word pasted skipped, 2 a word heard skipped
  const sims = new Float32Array((n + 1) * W);
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const s = likeness(pasted[i - 1], heard[j - 1]);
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
  const weak = new Map();
  pairs.forEach(([a, b, sim], k) => {
    if (sim >= SAME) return;
    const before = pairs[k - 1];
    const after = pairs[k + 1];
    if (before && after && before[0] === a - 1 && before[1] === b - 1 && before[2] >= SAME && after[0] === a + 1 && after[1] === b + 1 && after[2] >= SAME) weak.set(a, b);
  });
  return { pairs, anchors, weak, score: top };
}

// Lines the song sings that the text pasted lacks (3.13.0): lyrics found
// online often write a line sung again, or a chorus, once. Found from the
// words heard (pass 1), before the words are placed; the text keeps the
// priority: a line is added only where most of it is heard, none is taken
// away. One copy at a time, the one that raises most the score of the lining
// up of the words pasted with those heard (alignWords()), by `least` at least
// and by `perWord` a word copied (about half its words heard there): first the
// line or lines (up to `near`) just before or just after where it goes, sung
// again (a line sung over and over: one more of it, after them, the likeliest;
// then the lines before, then those after); else up to `block` lines from
// elsewhere in the text (a chorus written once), `far` more needed, where the
// words heard between two lines are not matched (3 or more). Then the words
// heard in a row, `run` or more between two lines (or within one: the end of
// the line sung again), that nothing pasted matches: lines of their own as
// Whisper wrote them (words sung again and again: a line each time; else
// split where the voice pauses `pause` s or more). On the
// songs corrected by hand (Bloody Mother
// Fucking Asshole: a line of the bridge sung four times, written twice; the
// last line sung three times, written once) it adds just the lines missing;
// on those whose text is whole (Rivers of Babylon, Back to Black), none;
// with whole parts taken out of their texts (a verse, a chorus, a line sung
// twice), it puts them back.
// lines: the keys of the words of each line pasted ([[key]]); heard: the keys
// of the words heard, in order; starts: their start times (s). -> {order,
// added}: the lines of the text with those added, in order: {line} a line
// pasted (its index), {line, copy: "near" | "far"} a copy of one, {heard:
// [j]} the words heard j; added: how many lines added.
export function missingLines(lines, heard, starts, { perWord = 1, least = 6, far = 3, near = 4, block = 8, run = 5, pause = 0.8, most = 40 } = {}) {
  const m = heard.length;
  let order = lines.map((_, l) => ({ line: l }));
  if (!m || !lines.length) return { order, added: 0 };
  const keysOf = (o) => (o.heard ? o.heard.map((j) => heard[j]) : lines[o.line]);
  const same = (a, b) => !!a && !!b && !a.heard && !b.heard && lines[a.line].join(" ") === lines[b.line].join(" ");
  // The score of a key against each word heard, once.
  const rows = new Map();
  const scores = (key) => {
    let r = rows.get(key);
    if (!r) {
      r = new Float64Array(m);
      for (let j = 0; j < m; j++) r[j] = score(likeness(key, heard[j]));
      rows.set(key, r);
    }
    return r;
  };
  // A word pasted more: the row of the lining up after it (the words heard
  // after the last one matched free: the last column carried on).
  const step = (prev, key, out) => {
    const s = scores(key);
    out[0] = 0;
    for (let j = 1; j <= m; j++) {
      const a = prev[j - 1] + s[j - 1];
      const b = prev[j] + GAP;
      const c = out[j - 1] + GAP;
      out[j] = a >= b ? (a >= c ? a : c) : b >= c ? b : c;
    }
    if (prev[m] > out[m]) out[m] = prev[m];
    return out;
  };
  const total = (f, b) => {
    let t = -Infinity;
    for (let j = 0; j <= m; j++) if (f[j] + b[j] > t) t = f[j] + b[j];
    return t;
  };
  const spare = [new Float64Array(m + 1), new Float64Array(m + 1)];
  let added = 0;
  while (added < most) {
    const keys = order.flatMap(keysOf);
    const n = keys.length;
    const startOf = [];
    let p = 0;
    for (const o of order) {
      startOf.push(p);
      p += keysOf(o).length;
    }
    startOf.push(p);
    // Forward: the words pasted up to i against the words heard up to j;
    // backward: from i and from j on (the ends free).
    const F = [new Float64Array(m + 1)];
    for (let i = 0; i < n; i++) F.push(step(F[i], keys[i], new Float64Array(m + 1)));
    const B = new Array(n + 1);
    B[n] = new Float64Array(m + 1);
    for (let i = n - 1; i >= 0; i--) {
      const s = scores(keys[i]);
      const row = new Float64Array(m + 1);
      const nx = B[i + 1];
      for (let j = m - 1; j >= 0; j--) {
        const a = nx[j + 1] + s[j];
        const b = nx[j] + GAP;
        const c = row[j + 1] + GAP;
        row[j] = a >= b ? (a >= c ? a : c) : b >= c ? b : c;
      }
      B[i] = row;
    }
    const base = total(F[n], B[n]);
    // The words heard not matched between the lines (a copy from far only
    // where there are some).
    const used = new Uint8Array(m);
    const lineOfWord = [];
    order.forEach((o, e) => keysOf(o).forEach(() => lineOfWord.push(e)));
    const lo = new Array(order.length).fill(Infinity);
    const hi = new Array(order.length).fill(-Infinity);
    for (const [i, j, sim] of alignWords(keys, heard).pairs) {
      if (sim < SAME) continue;
      used[j] = 1;
      const e = lineOfWord[i];
      lo[e] = Math.min(lo[e], j);
      hi[e] = Math.max(hi[e], j);
    }
    const free = new Int32Array(m + 1); // words heard not matched before j
    for (let j = 0; j < m; j++) free[j + 1] = free[j] + (used[j] ? 0 : 1);
    const gapAt = (L) => {
      let a = -1;
      for (let e = 0; e <= L; e++) a = Math.max(a, hi[e]);
      let b = m;
      for (let e = L + 1; e < order.length; e++) b = Math.min(b, lo[e]);
      return b > a + 1 ? free[b] - free[a + 1] : 0;
    };
    let top = null;
    const consider = (L, a, b, kind) => {
      let words = 0;
      for (let e = a; e <= b; e++) words += keysOf(order[e]).length;
      if (!words) return;
      const at = startOf[L + 1];
      let row = F[at];
      let k = 0;
      for (let e = a; e <= b; e++) for (const key of keysOf(order[e])) row = step(row, key, spare[k++ % 2]);
      const d = total(row, B[at]) - base;
      const need = perWord * words + (kind === "far" ? far : 0);
      if (d < least || d < need) return;
      let bonus = 0;
      if (kind !== "far") {
        let again = true;
        for (let e = a; e <= b; e++) if (!same(order[e], order[L]) && !same(order[e], order[L + 1])) again = false;
        if (again && (same(order[L], order[L - 1]) || same(order[L + 1], order[L + 2]) || b > a)) bonus = 2;
        else if (kind === "before") bonus = 1;
      }
      const v = d - need + bonus;
      if (!top || v > top.v) top = { v, L, a, b, kind };
    };
    for (let L = -1; L < order.length; L++) {
      if (L >= 0 && same(order[L], order[L + 1])) continue; // within a line sung over and over: after it
      for (let k = 0; k < near; k++) {
        if (L - k >= 0) consider(L, L - k, L, "before");
        if (L + 1 + k < order.length) consider(L, L + 1, L + 1 + k, "after");
      }
      if (gapAt(L) < 3) continue;
      for (let a = 0; a < order.length; a++) {
        for (let b = a; b < Math.min(order.length, a + block); b++) if (b !== L && a !== L + 1 && !(a <= L && L < b)) consider(L, a, b, "far");
      }
    }
    if (!top) break;
    const copies = order.slice(top.a, top.b + 1).map((o) => ({ line: o.line, copy: top.kind === "far" ? "far" : "near" }));
    order = [...order.slice(0, top.L + 1), ...copies, ...order.slice(top.L + 1)];
    added += copies.length;
  }
  // The words heard that nothing pasted matches, `run` or more in a row
  // between two lines.
  const keys = order.flatMap(keysOf);
  const used = new Int32Array(m).fill(-1); // the line each word heard is matched in
  const lineOfWord = [];
  order.forEach((o, e) => keysOf(o).forEach(() => lineOfWord.push(e)));
  for (const [i, j, sim] of alignWords(keys, heard).pairs) if (sim >= SAME) used[j] = lineOfWord[i];
  const inserts = []; // [after the line e, the words heard]
  for (let j = 0; j < m; ) {
    if (used[j] >= 0) {
      j++;
      continue;
    }
    let k = j;
    while (k < m && used[k] < 0) k++;
    const before = j > 0 ? used[j - 1] : -1; // the line of the word matched before (its line: -1 none)
    const after = k < m ? used[k] : order.length;
    // Within a line (its words matched before and after them): only the end
    // of the line sung again (Bloody: "Who've been stamping their feet to a
    // different beat", then "To a different beat" twice; the line's end
    // matched to the last time), then after the line.
    let within = before === after;
    if (within && k - j >= run) {
      const tail = [];
      for (let q = k; q < m && (used[q] === before || used[q] < 0); q++) if (used[q] === before) tail.push(heard[q]);
      let like = 0;
      for (let q = j; q < k; q++) if (tail.some((t) => likeness(heard[q], t) >= SAME)) like++;
      if (like >= 0.6 * (k - j)) within = false;
    }
    if (k - j >= run && !within) {
      // A line sung again and again: a line each time; else split where the
      // voice pauses.
      const len = k - j;
      let period = 0;
      for (let P = 2; P <= len / 2 && !period; P++) {
        let alike = 0;
        for (let q = j; q + P < k; q++) if (likeness(heard[q], heard[q + P]) >= SAME) alike++;
        if (alike >= 0.8 * (len - P)) period = P;
      }
      let piece = [j];
      for (let q = j + 1; q < k; q++) {
        if (period ? (q - j) % period === 0 : starts[q] - starts[q - 1] >= pause) {
          inserts.push([before, piece]);
          piece = [];
        }
        piece.push(q);
      }
      inserts.push([before, piece]);
    }
    j = k;
  }
  inserts.forEach(([e, js], k) => order.splice(e + 1 + k, 0, { heard: js })); // in order: after those added before
  added += inserts.length;
  return { order, added };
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
// punctuation alone): those anchored where they were heard (known 1), the
// weak ones (alignWords) too where that falls between the anchors around
// them, in order (known 2), the others spread by their letters over the
// singing between (before the first and after the last: what their letters
// take).
export function placeWords(keys, heard, anchors, act, weak = new Map()) {
  const n = keys.length;
  const start = new Float64Array(n);
  const end = new Float64Array(n);
  const known = new Uint8Array(n);
  for (const [i, j] of anchors) {
    start[i] = heard[j].start;
    end[i] = Math.max(heard[j].end, heard[j].start + 0.05);
    known[i] = 1;
  }
  {
    const strong = [...anchors.keys()].sort((a, b) => a - b);
    let s = 0; // the first strong anchor after i
    let lastWeak = -Infinity; // the start of the weak one placed last, since the strong one before
    for (const [i, j] of [...weak].sort((a, b) => a[0] - b[0])) {
      if (known[i]) continue;
      while (s < strong.length && strong[s] < i) {
        s++;
        lastWeak = -Infinity;
      }
      const before = s > 0 ? end[strong[s - 1]] : -Infinity;
      const after = s < strong.length ? start[strong[s]] : Infinity;
      const t = heard[j].start;
      if (t >= before - 0.02 && t <= after + 0.02 && t > lastWeak) {
        start[i] = t;
        end[i] = Math.max(heard[j].end, t + 0.05);
        known[i] = 2;
        lastWeak = t;
      }
    }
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
  const list = [...known.keys()].filter((i) => known[i]);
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
// their last 12 s; each from just before the voice sings (`lead` s), so that
// none starts with a stretch without it (the music alone before the voice
// pulls Whisper's times of the first words early); those with under 0.5 s of
// singing left out.
export function hearingWindows(act, { length = 30, min = 18, lead = 0.3 } = {}) {
  const out = [];
  if (act.on.indexOf(1) < 0) return out;
  let s = 0;
  const end = act.duration;
  const half = Math.round(0.25 / act.hop);
  while (s < end - 0.2) {
    const sings = nextSinging(act, s);
    if (!Number.isFinite(sings)) break;
    s = Math.max(s, sings - lead);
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

// The windows of pass 2: whole lines (lineOf: the line of each word, start:
// where pass 1 put it), those starting in the first `span` s of the window
// and ending in its audio, `maxWords` words at most (a line too long for one
// window is cut); context: the word before, read first when it is sung less
// than `near` s before (its own time not kept, -1 none); the audio from just
// before it (else from a little before the first word) to 3 s after the last,
// 30 s at most.
export function readingWindows(start, keys, lineOf, duration, { span = 25, maxWords = 110, lead = 0.8, length = 30, near = 6 } = {}) {
  const out = [];
  const n = start.length;
  let i = 0;
  let prev = -1; // the last word read
  while (i < n) {
    while (i < n && !keys[i]) i++;
    if (i >= n) break;
    const context = prev >= 0 && start[i] - start[prev] <= near ? prev : -1;
    const from = Math.max(0, context >= 0 ? Math.min(start[context] - 0.2, start[i] - lead) : start[i] - lead);
    const words = [];
    let k = i;
    while (k < n) {
      let e = k; // the end of the line of k
      while (e + 1 < n && lineOf[e + 1] === lineOf[k]) e++;
      const line = [];
      for (let q = k; q <= e; q++) if (keys[q]) line.push(q);
      if (!words.length) {
        // The first line: all of it that fits.
        let take = 0;
        while (take < line.length && take < maxWords && (take === 0 || start[line[take]] < from + span)) take++;
        words.push(...line.slice(0, take));
        if (take < line.length) {
          k = line[take];
          break;
        }
        k = e + 1;
        continue;
      }
      if (line.length && (words.length + line.length > maxWords || start[line[0]] >= from + span || start[line[line.length - 1]] >= from + length - 2)) break;
      words.push(...line);
      k = e + 1;
    }
    i = k;
    prev = words[words.length - 1];
    const to = Math.max(Math.min(duration, from + length, Math.max(start[prev] + 3, from + 2)), Math.min(from + 0.5, duration));
    out.push({ from: Math.min(from, Math.max(0, to - 0.5)), to, words, context });
  }
  return out;
}

// The text Whisper reads for a word of pass 2: a comma after the last word of
// a line, where it has no punctuation of its own (the pause between lines,
// as Whisper writes it when it hears one).
export function readingText(text, lineEnd) {
  return lineEnd && !/[.,;:!?…]["'”’)]*$/.test(text) ? `${text},` : text;
}

const median = (list) => {
  if (!list.length) return NaN;
  const s = [...list].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

// The time of the next singing at or after t (frames of act), Infinity none.
export function nextSinging(act, t) {
  let k = Math.max(0, Math.floor(t / act.hop + 1e-9));
  while (k < act.on.length && !act.on[k]) k++;
  return k < act.on.length ? Math.max(t, k * act.hop) : Infinity;
}

// The times kept for the words (see above), given for each word with a key:
// lineOf, p1 (pass 1), known (placeWords: 1 heard, 2 a hint, 0 none), p2
// (pass 2, null without it), unsure (1 where pass 2 is not to be trusted: the
// first word of a window without context), act (null: no silence known).
// -> { time, from } (from: "heard", "hint", "read", "spread", with "+line"
// or "+voice" when moved).
export function finalTimes({ lineOf, p1, known, p2 = null, unsure = null, act = null }) {
  const n = p1.length;
  const time = new Float64Array(n);
  const from = new Array(n);
  // The words heard (and hints) around each word: the bounds of pass 2.
  const prevKnown = new Float64Array(n);
  const nextKnown = new Float64Array(n);
  let last = -Infinity;
  for (let i = 0; i < n; i++) {
    prevKnown[i] = last;
    if (known[i]) last = p1[i];
  }
  last = Infinity;
  for (let i = n - 1; i >= 0; i--) {
    nextKnown[i] = last;
    if (known[i]) last = p1[i];
  }
  for (let i = 0; i < n; i++) {
    if (known[i]) {
      time[i] = p1[i];
      from[i] = known[i] === 1 ? "heard" : "hint";
    } else if (p2 && Number.isFinite(p2[i]) && !(unsure && unsure[i]) && p2[i] >= prevKnown[i] && p2[i] <= nextKnown[i]) {
      time[i] = p2[i];
      from[i] = "read";
    } else {
      time[i] = p1[i];
      from[i] = "spread";
    }
  }
  for (let i = 1; i < n; i++) if (time[i] < time[i - 1]) time[i] = time[i - 1];
  // A word not heard where the voice is silent: where it sings again, before
  // the next word (2 s at most).
  if (act) {
    for (let i = 0; i < n; i++) {
      if (known[i]) continue;
      const k = Math.floor(time[i] / act.hop);
      if (k < 0 || k >= act.on.length || act.on[k]) continue;
      const t = nextSinging(act, time[i]);
      const limit = i + 1 < n ? time[i + 1] - 0.05 : Infinity;
      if (t - time[i] <= 2 && t <= limit) {
        time[i] = t;
        from[i] += "+voice";
      }
    }
  }
  // The first word of a line, not heard, far before the second (heard):
  // just before it, by the gaps of the line; not when the two passes put it
  // in the same place (within 0.3 s: each on its own, they agree).
  for (let i = 0; i < n; i++) {
    if (known[i] || (i > 0 && lineOf[i - 1] === lineOf[i])) continue;
    if (p2 && Number.isFinite(p2[i]) && Math.abs(p2[i] - p1[i]) <= 0.3) continue;
    const words = [];
    for (let k = i; k < n && lineOf[k] === lineOf[i]; k++) words.push(k);
    if (words.length < 2 || known[words[1]] !== 1) continue;
    const gaps = [];
    for (let q = 1; q + 1 < words.length; q++) gaps.push(time[words[q + 1]] - time[words[q]]);
    const gap = Math.min(0.8, Math.max(0.15, Number.isFinite(median(gaps)) ? median(gaps) : 0.5));
    const second = time[words[1]];
    if (second - time[i] > Math.max(1, 2.5 * gap)) {
      time[i] = Math.max(i > 0 ? time[i - 1] + 0.05 : 0, second - gap);
      from[i] += "+line";
    }
  }
  for (let i = 1; i < n; i++) if (time[i] < time[i - 1]) time[i] = time[i - 1];
  return { time, from };
}

// The part of the song each line is sung in: the section (sections: [{lo,
// hi}], bars) of most of its words (barOf: the bar of each word, -1 before the
// first; lineOf: the line of each), the later on a tie (a pickup goes with
// what it leads to); -1 none.
export function lineSections(lineOf, barOf, sections, lines) {
  const out = new Array(lines).fill(-1);
  const votes = Array.from({ length: lines }, () => new Map());
  lineOf.forEach((l, i) => {
    const s = sections.findIndex((x) => barOf[i] >= x.lo && barOf[i] <= x.hi);
    votes[l].set(s, (votes[l].get(s) || 0) + 1);
  });
  votes.forEach((v, l) => {
    let best = -1;
    let most = 0;
    for (const [s, c] of v) if (s >= 0 && (c > most || (c === most && s > best))) [best, most] = [s, c];
    out[l] = best;
  });
  return out;
}

// The attacks of the voice: where its syllables start (a consonant, the voice
// coming in after a breath), as the rise of its spectrum (spectral flux: the
// log magnitudes from 100 Hz to 6 kHz growing from one frame of 32 ms to the
// next, every 10 ms), against its own level around (minus the median, over
// the 90th percentile less the median, of the second around, that never
// under a tenth of the track's own: the noise of a silence is no attack): the
// peaks of that rise at `least` or more, where the voice sings within 0.1 s
// (act, activity(): the attacks of the music left in the track between the
// lines left out), the level after them no more than `rise` dB under the
// level before (3 dB: the end of a note, cut short or on a consonant, spreads
// the spectrum too, but the voice gets softer). { hop, times, strength } (s,
// a peak each).
export const ATTACK_HOP = 0.01;
export function voiceAttacks(samples, { rate = RATE, least = 1.5, act = null, rise = -3 } = {}) {
  const win = 512;
  const hop = Math.round(ATTACK_HOP * rate);
  const frames = samples.length >= win ? 1 + Math.floor((samples.length - win) / hop) : 0;
  const fft = new RealFFT(win);
  const w = hannWindow(win);
  const lo = Math.ceil((100 * win) / rate);
  const hi = Math.floor((6000 * win) / rate);
  const buf = new Float64Array(win);
  let prev = new Float64Array(hi - lo + 1);
  let cur = new Float64Array(hi - lo + 1);
  const flux = new Float32Array(frames);
  const db = new Float32Array(frames); // the level of each frame
  for (let f = 0; f < frames; f++) {
    const a = f * hop;
    let e = 0;
    for (let i = 0; i < win; i++) {
      buf[i] = samples[a + i] * w[i];
      e += buf[i] * buf[i];
    }
    db[f] = 10 * Math.log10(e / win + 1e-12);
    fft.forward(buf);
    let sum = 0;
    for (let k = lo; k <= hi; k++) {
      const v = Math.log1p(1000 * Math.hypot(fft.Xr[k], fft.Xi[k]));
      cur[k - lo] = v;
      if (f > 0 && v > prev[k - lo]) sum += v - prev[k - lo];
    }
    flux[f] = sum;
    [prev, cur] = [cur, prev];
  }
  // Against the level around: a second, in blocks of 0.1 s; the track's own
  // spread, the least of it.
  const all = Float32Array.from(flux).sort();
  const floor = 0.1 * Math.max(1e-6, all[Math.floor(0.9 * (frames - 1))] - all[(frames - 1) >> 1]);
  const half = Math.round(0.5 / ATTACK_HOP);
  const block = 10;
  const norm = new Float32Array(frames);
  const sorted = new Float32Array(2 * half + 1);
  for (let b = 0; b < frames; b += block) {
    const c = Math.min(frames - 1, b + (block >> 1));
    let n = 0;
    for (let k = c - half; k <= c + half; k++) sorted[n++] = flux[Math.max(0, Math.min(frames - 1, k))];
    const v = sorted.subarray(0, n).sort();
    const med = v[n >> 1];
    const p90 = v[Math.min(n - 1, Math.floor(0.9 * n))];
    for (let f = b; f < Math.min(frames, b + block); f++) norm[f] = Math.max(0, (flux[f] - med) / Math.max(p90 - med, floor));
  }
  const times = [];
  const strength = [];
  const center = win / (2 * rate); // a frame's time: the middle of its window
  const sings = (t) => {
    if (!act) return true;
    for (let k = Math.max(0, Math.floor(t / act.hop)); k <= Math.min(act.on.length - 1, Math.floor((t + 0.1) / act.hop)); k++) if (act.on[k]) return true;
    return false;
  };
  // The level after an attack against the level before it (dB, 50 ms each).
  const level = (a, b) => {
    let e = 0;
    let n = 0;
    for (let k = Math.max(0, a); k <= Math.min(frames - 1, b); k++) {
      e += 10 ** (db[k] / 10);
      n++;
    }
    return 10 * Math.log10(e / Math.max(1, n) + 1e-12);
  };
  for (let f = 1; f + 1 < frames; f++) {
    if (norm[f] >= least && norm[f] >= norm[f - 1] && norm[f] > norm[f + 1] && sings(f * ATTACK_HOP + center) && level(f + 1, f + 5) - level(f - 5, f - 1) >= rise) {
      times.push(f * ATTACK_HOP + center);
      strength.push(norm[f]);
    }
  }
  return { hop: ATTACK_HOP, times: Float64Array.from(times), strength: Float32Array.from(strength) };
}

// How early Whisper puts a sung word (3.12.1; before, the bell of
// snapToAttacks() alone): it hears the consonant before the note, or the end
// of the note before.
export const WHISPER_LEAD = 0.15; // s

// The words, in order, each moved to an attack of the voice near its time,
// or left there: the attacks chosen together (dynamic programming), each the
// start of one word only, the words in order, so that a word does not take
// the attack of the one after it. An attack from `before` s before the time
// to `after` s after it (Whisper puts a sung word early, often by 0.1-0.35 s:
// in the closing before a consonant, at the end of the note before), worth
// its strength (voiceAttacks) times how likely that distance is (a bell at
// `mu` s, `sigma` wide); a word left where it is worth `stay`. Measured on
// two songs (Back to Black, Rivers of Babylon): the words moved so land on
// the eighth notes of the grid far more than Whisper's own times (the
// concentration of their phase from 0.11 to 0.65, from 0.09 to 0.23).
// times: the words' times (s); keep (3.9.0): 1 for the words that stay
// where they are (a line set by hand), the others in order around them.
// -> { time, moved } (moved 1 where an attack was taken).
export function snapToAttacks(times, attacks, { before = 0.1, after = 0.45, mu = WHISPER_LEAD, sigma = 0.25, least = 1.5, stay = 1, gap = 0.05, keep = null } = {}) {
  const n = times.length;
  const time = new Float64Array(n);
  const moved = new Uint8Array(n);
  if (!n) return { time, moved };
  // The choices of each word: its own time, or an attack near it.
  const cands = [];
  let k0 = 0;
  for (let i = 0; i < n; i++) {
    const t = times[i];
    while (k0 < attacks.times.length && attacks.times[k0] < t - before) k0++;
    const list = [{ t, s: stay, q: -1 }];
    if (keep && keep[i]) {
      cands.push(list);
      continue;
    }
    for (let q = k0; q < attacks.times.length && attacks.times[q] <= t + after; q++) {
      if (attacks.strength[q] < least) continue;
      const d = attacks.times[q] - t;
      list.push({ t: attacks.times[q], s: attacks.strength[q] * Math.exp(-0.5 * ((d - mu) / sigma) ** 2), q });
    }
    cands.push(list);
  }
  // The best total up to each choice, and the choice before it.
  const best = cands.map((l) => new Float64Array(l.length).fill(-Infinity));
  const back = cands.map((l) => new Int32Array(l.length).fill(-1));
  cands[0].forEach((c, a) => (best[0][a] = c.s));
  for (let i = 1; i < n; i++) {
    cands[i].forEach((c, a) => {
      let top = -Infinity;
      let arg = -1;
      cands[i - 1].forEach((prev, b) => {
        if (best[i - 1][b] === -Infinity) return;
        const ok = c.q < 0 ? c.t >= prev.t : c.t >= prev.t + gap && c.q !== prev.q;
        if (ok && best[i - 1][b] > top) [top, arg] = [best[i - 1][b], b];
      });
      if (arg >= 0) {
        best[i][a] = top + c.s;
        back[i][a] = arg;
      }
    });
    if (best[i].every((v) => v === -Infinity)) {
      // Nothing in order (Whisper's times out of order): the word right after the best before.
      let b = 0;
      best[i - 1].forEach((v, x) => {
        if (v > best[i - 1][b]) b = x;
      });
      cands[i][0] = { t: Math.max(cands[i][0].t, cands[i - 1][b].t), s: stay, q: -1 };
      best[i][0] = best[i - 1][b] + stay;
      back[i][0] = b;
    }
  }
  let a = 0;
  best[n - 1].forEach((v, x) => {
    if (v > best[n - 1][a]) a = x;
  });
  for (let i = n - 1; i >= 0; i--) {
    time[i] = cands[i][a].t;
    moved[i] = cands[i][a].q >= 0 ? 1 : 0;
    a = back[i][a] >= 0 ? back[i][a] : 0;
  }
  for (let i = 1; i < n; i++) if (time[i] < time[i - 1]) time[i] = time[i - 1];
  return { time, moved };
}

// The words still where Whisper heard them (3.12.1: free[q] 1, no attack of
// the voice taken, no entry, not kept), each WHISPER_LEAD later, where the
// voice most often starts them, never closer than `gap` to the word after it
// (nor earlier than it was). Measured on the songs corrected by hand after
// Sync lyrics of 3.12.0 (Back to Black, Rivers of Babylon, replayed): such a
// word in the last part of a beat belonged far more often to the next one.
// time: changed here. -> Uint8Array, 1 for the words moved.
export function afterHeard(time, free, { lead = WHISPER_LEAD, gap = 0.03 } = {}) {
  const moved = new Uint8Array(time.length);
  for (let q = 0; q < time.length; q++) {
    if (!free[q]) continue;
    const t = Math.min(time[q] + lead, q + 1 < time.length ? time[q + 1] - gap : Infinity);
    if (t > time[q]) {
      time[q] = t;
      moved[q] = 1;
    }
  }
  return moved;
}

// A line split by a silence (3.12.1): where the voice does not sing (act.on)
// for `silence` s or more between two of its words, its words on the side
// with fewer of them (`few` at most) go to the other side (Winter Winds:
// "And my" left at the end of the verse before the interlude, the rest of
// their line after it). After the silence: the first where the voice comes in
// again (entries: voiceEntries(); without one, where it sings again), the
// others evenly from it to the first word after the silence; before it: evenly
// from the last word before it to where the voice stops. A side with a word
// kept (keep[q]) stays. time: by word (in order), changed here; lineOf: the
// line of each. -> Uint8Array, 1 for the words moved, 2 for the first after a
// silence (at the voice's entry: it stays there).
export function splitLines(time, lineOf, act, entries, { silence = 2, few = 2, keep = null } = {}) {
  const n = time.length;
  const moved = new Uint8Array(n);
  if (!act) return moved;
  const hop = act.hop;
  // The longest stretch between a and b where the voice does not sing.
  const quiet = (a, b) => {
    let best = null;
    let k0 = -1;
    const lo = Math.max(0, Math.floor(a / hop) + 1);
    const hi = Math.min(act.on.length - 1, Math.floor(b / hop) - 1);
    for (let k = lo; k <= hi + 1; k++) {
      const off = k <= hi && !act.on[k];
      if (off && k0 < 0) k0 = k;
      else if (!off && k0 >= 0) {
        if (!best || k - k0 > best.to - best.from) best = { from: k0, to: k };
        k0 = -1;
      }
    }
    return best && { from: best.from * hop, to: best.to * hop, len: (best.to - best.from) * hop };
  };
  const free = (a, b) => {
    for (let q = a; q <= b; q++) if (keep && keep[q]) return false;
    return true;
  };
  for (let i = 0; i < n; ) {
    let j = i;
    while (j + 1 < n && lineOf[j + 1] === lineOf[i]) j++;
    let cut = -1;
    let gap = null;
    for (let q = i; q < j; q++) {
      const s = quiet(time[q], time[q + 1]);
      if (s && s.len >= silence && (!gap || s.len > gap.len)) [cut, gap] = [q, s];
    }
    const left = cut - i + 1;
    const right = j - cut;
    if (cut >= 0 && left < right && left <= few && free(i, cut)) {
      const next = time[cut + 1];
      let at = gap.to;
      for (const e of entries) {
        if (e < gap.to - 0.3) continue;
        if (e < next) at = e;
        break;
      }
      const step = (next - at) / left;
      if (step > 0) for (let q = i; q <= cut; q++) [time[q], moved[q]] = [at + (q - i) * step, q === i ? 2 : 1];
    } else if (cut >= 0 && right < left && right <= few && free(cut + 1, j)) {
      const prev = time[cut];
      const step = (gap.from - prev) / (right + 1);
      if (step > 0) for (let q = cut + 1; q <= j; q++) [time[q], moved[q]] = [prev + (q - cut) * step, 1];
    }
    i = j + 1;
  }
  return moved;
}

// Where the voice comes in again after a pause (3.10.0): a stretch of 0.25 s
// or more at least `quiet` dB under the note that follows (the loudest of its
// first half second, a sung one), down to `deep` dB under it somewhere; it
// comes in where its last rise to that note starts, from `soft` dB under it
// at most (a soft start, the W of "where", counts). The level is act's
// (activity(): every HOP s), so a
// pause filled with reverb, a breath or the bleed of the other instruments
// still counts, the track's own silence not needed. -> times (s), in order.
export function voiceEntries(act, { quiet = 15, deep = 25, soft = 30, rest = 0.25, ahead = 0.5 } = {}) {
  const db = act.db;
  const n = db.length;
  const hop = act.hop;
  const R = Math.round(rest / hop);
  const A = Math.max(1, Math.round(ahead / hop));
  const out = [];
  for (let k = 1; k < n; k++) {
    let peak = -Infinity;
    for (let j = k; j < Math.min(n, k + A); j++) if (db[j] > peak) peak = db[j];
    if (peak <= act.line || db[k] < peak - quiet || db[k - 1] >= peak - quiet) continue;
    let a = k - 1;
    let low = Infinity;
    while (a >= 0 && db[a] < peak - quiet) {
      if (db[a] < low) low = db[a];
      a--;
    }
    if (k - 1 - a < R || low > peak - deep) continue;
    let e = k;
    while (e - 1 > a && db[e - 1] >= peak - soft && db[e - 1] <= db[e] + 0.5) e--;
    out.push(e * hop);
  }
  return out;
}

// The first word of a line placed before the voice comes in again (3.10.0):
// Whisper hears it in the note held at the end of the line before, the voice
// still sounding, and the pause that follows is sung by nobody. It goes where
// the voice comes in (entries: voiceEntries()), the last time before the
// second word of its line (a line of one word: the first time after the line
// before), from 0.3 s after the word before; a word kept where it is
// (keep[q]: set by hand) stays. time: by word (in order), changed here;
// lineOf: the line of each word. -> Uint8Array, 1 for the words moved.
export function lineEntries(time, lineOf, entries, { after = 0.3, before = 0.1, early = 0.1, keep = null } = {}) {
  const moved = new Uint8Array(time.length);
  for (let q = 1; q < time.length; q++) {
    if (lineOf[q] === lineOf[q - 1] || (keep && keep[q])) continue;
    const two = q + 1 < time.length && lineOf[q + 1] === lineOf[q];
    const to = q + 1 < time.length ? time[q + 1] - before : Infinity;
    const from = time[q - 1] + after;
    let pick = NaN;
    for (const e of entries) {
      if (e <= from) continue;
      if (e > to) break;
      pick = e;
      if (!two) break;
    }
    if (Number.isFinite(pick) && time[q] < pick - early) {
      time[q] = pick;
      moved[q] = 1;
    }
  }
  return moved;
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
