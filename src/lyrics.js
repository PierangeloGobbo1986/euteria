// The lyrics of a song (3.9.0, the Lyrics tab: app/lyrics-panel.js): the
// text pasted (a line per line sung, a blank line between verses) and where
// each of its words starts in the recording, found by Whisper (alignLyrics(),
// src/lyrics-align.js, src/whisper-engine.js) and corrected by hand; saved in
// the project (manifest.music.lyrics), shared with the analysis of the song
// (src/shared.js, the community) and written under the slashes of the chord
// chart (chartWords(), src/musicxml.js).
//
// The lyrics are a value, never changed once made (each change makes
// another, kept by undo and redo): {text, lines, words, spans, times, fixed,
// language}. lines: those of the text (parseLyrics()); words: [{line, k,
// text, key}], every word of every line in order (key "": punctuation alone,
// never placed on its own: it takes the time of the word after it); spans:
// the first and last word of each line; times: where each word starts (s,
// NaN where it has none yet); fixed: the lines set by hand (a tap while
// playing, the arrows), which Realign keeps where they are; language: the one
// Whisper hears them in ("": found from the words).
//
// manifest.music.lyrics: {version: 1, text, times (s, three decimals, null
// where none; there once a word has one), fixed (the lines set by hand),
// language (when chosen)}.

import { parseLyrics, wordKey, alignWords, placeWords, hearingWindows, readingWindows, readingText, finalTimes, snapToAttacks, lineSections, guessLanguage, sungBefore, wordSpan, activity, voiceAttacks } from "./lyrics-align.js";
import { barAt, barLength, slotTimes, barSlotCount } from "./grid.js";
import { sectionTitles } from "./sections.js";

export const LYRICS_VERSION = 1;
// The languages offered for the lyrics ("" found from the words).
export const LYRICS_LANGUAGES = ["", "en", "it", "es", "fr", "de", "pt"];
const r3 = (t) => Math.round(t * 1000) / 1000;
const r4 = (t) => Math.round(t * 10000) / 10000;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function value(text, lines, words, spans, times, fixed, language) {
  return Object.freeze({ text, lines, words, spans, times, fixed, language });
}

// The lyrics of a text, or null (no line in it). times: by word (s; null
// or NaN: none), taken only with one for each word; fixed: the lines set by
// hand; language: "" (found from the words) or a code of LYRICS_LANGUAGES.
export function makeLyrics(text, { times = null, fixed = null, language = "" } = {}) {
  text = String(text == null ? "" : text);
  const lines = parseLyrics(text);
  if (!lines.length) return null;
  const words = [];
  const spans = [];
  lines.forEach((line, l) => {
    spans.push([words.length, words.length + line.words.length - 1]);
    line.words.forEach((w, k) => words.push({ line: l, k, text: w.text, key: w.key }));
  });
  const t = new Float64Array(words.length).fill(NaN);
  if (times && times.length === words.length) {
    for (let i = 0; i < words.length; i++) {
      const v = times[i];
      if (v !== null && v !== undefined && v !== "" && Number.isFinite(+v)) t[i] = Math.max(0, +v);
    }
  }
  const f = new Set([...(fixed || [])].map(Number).filter((l) => Number.isInteger(l) && l >= 0 && l < lines.length));
  return value(text, lines, words, spans, t, f, LYRICS_LANGUAGES.includes(language) ? language : "");
}

// The same lyrics with other times (and lines set by hand).
export const withTimes = (lyrics, times, fixed = lyrics.fixed) => value(lyrics.text, lyrics.lines, lyrics.words, lyrics.spans, times, fixed, lyrics.language);
export const withLanguage = (lyrics, language) => value(lyrics.text, lyrics.lines, lyrics.words, lyrics.spans, lyrics.times, lyrics.fixed, LYRICS_LANGUAGES.includes(language) ? language : "");
export const withFixed = (lyrics, fixed) => withTimes(lyrics, lyrics.times, fixed);

// How many words have a time.
export function placedCount(lyrics) {
  let n = 0;
  if (lyrics) for (const t of lyrics.times) if (Number.isFinite(t)) n++;
  return n;
}

// The language Whisper hears the lyrics in: the one chosen, else found.
export const languageOf = (lyrics) => (lyrics ? lyrics.language || guessLanguage(lyrics.text) : "en");

// manifest.music.lyrics of the lyrics (null: none).
export function lyricsFields(lyrics) {
  if (!lyrics) return null;
  const out = { version: LYRICS_VERSION, text: lyrics.text };
  if (placedCount(lyrics)) out.times = Array.from(lyrics.times, (t) => (Number.isFinite(t) ? r3(t) : null));
  if (lyrics.fixed.size) out.fixed = [...lyrics.fixed].sort((a, b) => a - b);
  if (lyrics.language) out.language = lyrics.language;
  return out;
}

// The lyrics of manifest.music.lyrics (or of what this browser kept), null
// without any.
export function lyricsFrom(v) {
  if (!v || typeof v !== "object" || typeof v.text !== "string") return null;
  return makeLyrics(v.text, { times: Array.isArray(v.times) ? v.times : null, fixed: Array.isArray(v.fixed) ? v.fixed : null, language: typeof v.language === "string" ? v.language : "" });
}
export const readLyrics = (manifest) => lyricsFrom(manifest && manifest.music && manifest.music.lyrics);

export function sameLyrics(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.text !== b.text || a.language !== b.language || a.times.length !== b.times.length || a.fixed.size !== b.fixed.size) return false;
  for (let i = 0; i < a.times.length; i++) {
    const x = a.times[i];
    const y = b.times[i];
    if (x !== y && !(Number.isNaN(x) && Number.isNaN(y))) return false;
  }
  for (const l of a.fixed) if (!b.fixed.has(l)) return false;
  return true;
}

// The words of punctuation alone at the time of the word after them (the
// last at the one before).
function punctuation(words, times) {
  for (let i = words.length - 1; i >= 0; i--) {
    if (words[i].key) continue;
    const t = i + 1 < words.length ? times[i + 1] : i > 0 ? times[i - 1] : NaN;
    times[i] = t;
  }
  return times;
}

// The lyrics with another text: the words still there, in the same order,
// keep their times (the longest sequence of words the two texts share); a
// word changed (or a few, between two kept) takes the time of the one it
// replaces (spread over those when their number differs); a word added
// between two kept, a time after the one before it (its letters' length on
// at most, before the next), one added before the first or after the last
// none yet; a line of the same words as one set by hand stays set.
export function retext(lyrics, text) {
  const next = makeLyrics(text, { language: lyrics ? lyrics.language : "" });
  if (!next || !lyrics) return next;
  const a = lyrics.words;
  const b = next.words;
  const n = a.length;
  const m = b.length;
  const W = m + 1;
  const L = new Uint32Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = a[i].text === b[j].text ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
  const times = new Float64Array(m).fill(NaN);
  const from = new Int32Array(m).fill(-1);
  const pairs = [[-1, -1]];
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (a[i].text === b[j].text) {
      times[j] = lyrics.times[i];
      from[j] = i;
      pairs.push([i, j]);
      i++;
      j++;
    } else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++;
    else j++;
  }
  pairs.push([n, m]);
  for (let k = 0; k + 1 < pairs.length; k++) {
    const [ia, ja] = pairs[k];
    const [ib, jb] = pairs[k + 1];
    const gn = jb - ja - 1;
    const go = ib - ia - 1;
    if (gn <= 0) continue;
    if (go > 0) {
      for (let q = 0; q < gn; q++) times[ja + 1 + q] = lyrics.times[ia + 1 + Math.floor((q * go) / gn)];
      continue;
    }
    const before = ja >= 0 ? times[ja] : NaN;
    const after = jb < m ? times[jb] : NaN;
    if (!Number.isFinite(before) || !Number.isFinite(after)) continue; // before the first or after the last: none yet
    let at = before;
    for (let q = 0; q < gn; q++) {
      const j = ja + 1 + q;
      at = Math.min(at + wordSpan(b[j].key || "a"), before + ((after - before) * (q + 1)) / (gn + 1));
      times[j] = at;
    }
  }
  let last = -Infinity;
  for (let j = 0; j < m; j++) {
    if (!Number.isFinite(times[j])) continue;
    if (times[j] < last) times[j] = last;
    last = times[j];
  }
  const fixed = new Set();
  next.spans.forEach(([lo, hi], l) => {
    const olds = [];
    for (let j = lo; j <= hi; j++) olds.push(from[j]);
    if (olds.some((x) => x < 0)) return;
    const was = a[olds[0]].line;
    const [plo, phi] = lyrics.spans[was];
    if (lyrics.fixed.has(was) && olds.every((x) => a[x].line === was) && phi - plo === hi - lo) fixed.add(l);
  });
  return withTimes(next, punctuation(b, times), fixed);
}

// The first word of line l with a key and a time (-1 none).
export function lineFirst(lyrics, l) {
  const [lo, hi] = lyrics.spans[l];
  for (let i = lo; i <= hi; i++) if (lyrics.words[i].key && Number.isFinite(lyrics.times[i])) return i;
  return -1;
}
export const lineStart = (lyrics, l) => {
  const i = lineFirst(lyrics, l);
  return i < 0 ? NaN : lyrics.times[i];
};

// The word sung at time t (the last one started by then, a little ahead:
// what lights up as it plays), -1 before the first.
export function wordAt(lyrics, t, ahead = 0.08) {
  let word = -1;
  const times = lyrics.times;
  for (let i = 0; i < times.length; i++) {
    if (!Number.isFinite(times[i])) continue;
    if (times[i] <= t + ahead) word = i;
    else break;
  }
  return word;
}

// ----- beats ----------------------------------------------------------------------

// Where time t falls among the beats of the grid: the index of the beat at
// or before it and how far on to the next (before the first and after the
// last, beats as long as the one next to them); null with fewer than two.
export function beatPosition(grid, t) {
  const b = grid && grid.beats;
  if (!b || b.length < 2) return null;
  const last = b.length - 1;
  if (t < b[0]) return (t - b[0]) / (b[1] - b[0]);
  if (t >= b[last]) return last + (t - b[last]) / (b[last] - b[last - 1]);
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (b[mid] <= t) lo = mid;
    else hi = mid;
  }
  return lo + (t - b[lo]) / Math.max(1e-9, b[lo + 1] - b[lo]);
}

export function beatTime(grid, p) {
  const b = grid.beats;
  const last = b.length - 1;
  if (p < 0) return b[0] + p * (b[1] - b[0]);
  if (p >= last) return b[last] + (p - last) * (b[last] - b[last - 1]);
  const i = Math.floor(p);
  return b[i] + (p - i) * (b[i + 1] - b[i]);
}

const NO_BEAT = 0.25; // s: the step of the arrows in a song without beats

// The times of words lo..hi moved by `beats` beats of the grid (a quarter of
// a second without beats), kept between the words around them; the lines
// they are in, set by hand. null: they do not move (the words around stop
// them, or they have no time).
export function moveWords(lyrics, lo, hi, beats, grid) {
  const times = Float64Array.from(lyrics.times);
  let before = 0;
  for (let i = lo - 1; i >= 0; i--) {
    if (Number.isFinite(times[i])) {
      before = times[i];
      break;
    }
  }
  let after = Infinity;
  for (let i = hi + 1; i < times.length; i++) {
    if (Number.isFinite(times[i])) {
      after = times[i];
      break;
    }
  }
  let changed = false;
  for (let i = lo; i <= hi; i++) {
    const t = times[i];
    if (!Number.isFinite(t)) continue;
    const p = beatPosition(grid, t);
    const u = Math.min(after, Math.max(before, p === null ? t + beats * NO_BEAT : beatTime(grid, p + beats)));
    if (Math.abs(u - t) > 1e-6) changed = true;
    times[i] = u;
  }
  if (!changed) return null;
  const fixed = new Set(lyrics.fixed);
  for (let i = lo; i <= hi; i++) fixed.add(lyrics.words[i].line);
  return withTimes(lyrics, punctuation(lyrics.words, times), fixed);
}

// Line l starting at time t, set by hand: its words moved with it, those
// without a time yet spread after the ones before them (by their letters),
// all of them kept between the lines around it. null: no change.
export function setLineStart(lyrics, l, t) {
  const [lo, hi] = lyrics.spans[l];
  const words = lyrics.words;
  const times = Float64Array.from(lyrics.times);
  const keyed = [];
  for (let i = lo; i <= hi; i++) if (words[i].key) keyed.push(i);
  if (!keyed.length) return null;
  let before = 0;
  for (let i = lo - 1; i >= 0; i--) {
    if (Number.isFinite(times[i])) {
      before = times[i];
      break;
    }
  }
  let after = Infinity;
  for (let i = hi + 1; i < times.length; i++) {
    if (Number.isFinite(times[i])) {
      after = times[i];
      break;
    }
  }
  t = Math.min(after, Math.max(before, t));
  const start = lineStart(lyrics, l);
  const u = keyed.map((i) => (Number.isFinite(start) && Number.isFinite(times[i]) ? times[i] + t - start : NaN));
  let last = -1;
  for (let q = 0; q < u.length; q++) {
    if (!Number.isFinite(u[q])) continue;
    for (let r = last + 1; r < q; r++) u[r] = last < 0 ? t : u[last] + ((u[q] - u[last]) * (r - last)) / (q - last);
    last = q;
  }
  if (last < 0) {
    u[0] = t;
    last = 0;
  }
  for (let r = last + 1; r < u.length; r++) u[r] = u[r - 1] + wordSpan(words[keyed[r - 1]].key);
  let floor = before;
  keyed.forEach((i, q) => {
    times[i] = Math.min(after, Math.max(floor, u[q]));
    floor = times[i];
  });
  const fixed = new Set(lyrics.fixed);
  fixed.add(l);
  const out = withTimes(lyrics, punctuation(words, times), fixed);
  return sameLyrics(out, lyrics) ? null : out;
}

// The attack of the voice a tap at time t most likely meant: the hand comes
// a little after what it hears (0.15 s, give or take 0.2), from 0.6 s
// before to 0.15 s after (attacks: voiceAttacks()); without one, 0.15 s
// before the tap.
export function tapTime(t, attacks, { before = 0.6, after = 0.15, mu = 0.15, sigma = 0.2, least = 1.5 } = {}) {
  let best = Math.max(0, t - mu);
  if (!attacks || !attacks.times.length) return best;
  let top = 0;
  for (let q = 0; q < attacks.times.length; q++) {
    const a = attacks.times[q];
    if (a < t - before) continue;
    if (a > t + after) break;
    if (attacks.strength[q] < least) continue;
    const s = attacks.strength[q] * Math.exp(-0.5 * ((t - a - mu) / sigma) ** 2);
    if (s > top) [top, best] = [s, a];
  }
  return best;
}

// ----- the chart and the sections ---------------------------------------------------

// A word sung a little before a beat (singers do; Whisper's times are often a
// little early too) is written on that beat: up to this share of the beat
// before it.
export const AHEAD = 0.2;

// The bar of time t and its beat (the slot a chord may start on, the slash
// the chart writes for it): {bar, slot}, bar -1 before the first. A time a
// little before a beat (AHEAD of it) is on that beat.
export function beatOf(grid, t) {
  const bars = grid.bars;
  if (!bars.length) return { bar: -1, slot: 0 };
  const bar = barAt(grid, t);
  if (bar < 0) {
    const first = slotTimes(grid, 0);
    const len = (first.length > 1 ? first[1] : bars[0] + barLength(grid, 0)) - first[0];
    return bars[0] - t <= AHEAD * len ? { bar: 0, slot: 0 } : { bar: -1, slot: 0 };
  }
  const at = slotTimes(grid, bar);
  let slot = 0;
  for (let k = 1; k < at.length; k++) if (t >= at[k] - 1e-6 && at[k] > at[k - 1]) slot = k;
  const end = bar + 1 < bars.length ? bars[bar + 1] : bars[bar] + barLength(grid, bar);
  let k = slot + 1;
  while (k < at.length && at[k] <= at[slot]) k++; // slots of an irregular bar past its end
  const next = k < at.length ? at[k] : end;
  if (next > at[slot] && next - t <= AHEAD * (next - at[slot])) {
    if (k < at.length) return { bar, slot: k };
    if (bar + 1 < bars.length) return { bar: bar + 1, slot: 0 };
  }
  return { bar, slot };
}

// The words of the lyrics under the beats they start on, for the chord chart
// (src/musicxml.js chartXml() lyrics): Map bar -> Map slot -> the words
// starting there (those before the first bar on its first beat); null
// without bars or without a word placed.
export function chartWords(lyrics, grid) {
  if (!lyrics || !grid || !grid.bars.length) return null;
  const out = new Map();
  lyrics.words.forEach((w, i) => {
    const t = lyrics.times[i];
    if (!w.key || !Number.isFinite(t)) return; // punctuation alone
    let { bar, slot } = beatOf(grid, t);
    if (bar < 0) [bar, slot] = [0, 0];
    if (!out.has(bar)) out.set(bar, new Map());
    const beats = out.get(bar);
    beats.set(slot, beats.has(slot) ? `${beats.get(slot)} ${w.text}` : w.text);
  });
  return out.size ? out : null;
}

// The section of the song each line is sung in (by the bars of its words),
// and the titles of the sections as the app names them: {parts (by line, -1
// none), titles}; null without sections.
export function lineParts(lyrics, grid) {
  const sections = (grid && grid.sections) || [];
  if (!lyrics || !sections.length || !grid.bars.length) return null;
  const list = [];
  lyrics.words.forEach((w, i) => {
    if (w.key && Number.isFinite(lyrics.times[i])) list.push(i);
  });
  const parts = lineSections(
    list.map((i) => lyrics.words[i].line),
    list.map((i) => beatOf(grid, lyrics.times[i]).bar),
    sections,
    lyrics.lines.length
  );
  return { parts, titles: sectionTitles(sections) };
}

// ----- shared with the analysis -------------------------------------------------------

// Where time t falls in the bars of the grid: the bar's index and how far
// into it (12.5: the middle of the 13th; before the first bar, under 0).
export function barPosition(grid, t) {
  const bars = grid.bars;
  const i = barAt(grid, t);
  if (i < 0) return (t - bars[0]) / barLength(grid, 0);
  return i + (t - bars[i]) / barLength(grid, i);
}

export function barPositionTime(grid, pos) {
  const bars = grid.bars;
  const last = bars.length - 1;
  const i = Math.floor(pos);
  if (i < 0) return bars[0] + pos * barLength(grid, 0);
  if (i > last) return bars[last] + (pos - last) * barLength(grid, last);
  return bars[i] + (pos - i) * barLength(grid, i);
}

// A position in bars moved by `slots` beats of the chords (a beat in 4/4 and
// 3/4, half a bar in 6/8: the arrows of an import), along the song's bars.
function shiftSlots(grid, pos, slots) {
  if (!slots) return pos;
  const count = grid.bars.length;
  const n = (i) => barSlotCount(grid, Math.max(0, Math.min(count - 1, i)));
  let bar = Math.floor(pos);
  let s = (pos - bar) * n(bar) + slots;
  while (s < 0) {
    bar--;
    s += n(bar);
  }
  while (s >= n(bar)) {
    s -= n(bar);
    bar++;
  }
  return bar + s / n(bar);
}

// The lyrics as the analysis of the song shares them (src/shared.js): the
// text, and where each word starts in the bars of the song's grid
// (barPosition(): another recording of the song has its own times), in
// seconds in a song without bars.
export function lyricsShared(lyrics, grid) {
  if (!lyrics) return null;
  const out = { version: LYRICS_VERSION, text: lyrics.text };
  if (lyrics.language) out.language = lyrics.language;
  if (placedCount(lyrics)) {
    if (grid && grid.bars.length) out.bars = Array.from(lyrics.times, (t) => (Number.isFinite(t) ? r4(barPosition(grid, t)) : null));
    else out.times = Array.from(lyrics.times, (t) => (Number.isFinite(t) ? r3(t) : null));
  }
  return out;
}

// Shared lyrics read back: {text, language, bars, times} (bars or times
// null where the file has none, or not one for each word), or null.
export function sharedLyricsFrom(v) {
  if (!v || typeof v !== "object" || typeof v.text !== "string") return null;
  const made = makeLyrics(v.text);
  if (!made) return null;
  const list = (a) => (Array.isArray(a) && a.length === made.words.length ? a.map((x) => (x === null || x === undefined || x === "" || !Number.isFinite(+x) ? null : +x)) : null);
  return { text: v.text, language: typeof v.language === "string" ? v.language : "", bars: list(v.bars), times: list(v.times) };
}

// Shared lyrics on the song's grid: their bars `bars` bars on (the import's
// own offset and its arrows), then `beats` beats of the chords, at the
// times of the song's bars; their times as they are when either has no bars.
export function pasteLyrics(shared, grid, { bars = 0, beats = 0 } = {}) {
  if (!shared) return null;
  let times = null;
  if (shared.bars && grid && grid.bars.length) times = shared.bars.map((p) => (p === null ? null : Math.max(0, barPositionTime(grid, shiftSlots(grid, p + bars, beats)))));
  else if (shared.times) times = shared.times;
  return makeLyrics(shared.text, { times, language: shared.language });
}

// ----- the alignment --------------------------------------------------------------

// The voice as the alignment hears it: its samples at 16 kHz, one channel
// (src/lyrics-align.js RATE), where it sings (activity()) and its attacks
// (voiceAttacks()).
export function voiceOf(samples) {
  const act = activity(samples);
  return { samples, act, attacks: voiceAttacks(samples, { act }) };
}

const stopped = () => {
  const e = new Error("Stopped.");
  e.name = "AbortError";
  return e;
};

// The words of the lyrics placed on the voice (src/lyrics-align.js): engine
// {recognize, force} (src/whisper-engine.js), voice (voiceOf()), duration
// of the song (s), language (a code; "" from the words); fixed: the times to
// keep (by word, NaN where free: the lines set by hand, for Realign), the
// others placed in order around them; heard: pass 1 as a run before left it
// on the same voice in the same language ({heard, windows}), not heard
// again; refine: pass 2; onStep({pass, k, of, from, to}) before each window
// Whisper takes; signal: an AbortSignal (an AbortError at the next window).
// -> {language, final (by word), p1, p2 (null without pass 2), how, known,
// heard ({heard, windows}: for a run after), windows2, refineError, times
// (s: pass1, pass2, total), matched}.
export async function alignLyrics({ lyrics, voice, engine, duration, language = "", fixed = null, heard: earlier = null, refine = true, onStep = () => {}, signal = null }) {
  const t0 = now();
  const times = {};
  const words = lyrics.words;
  language = language || languageOf(lyrics);
  const { samples, act, attacks } = voice;
  const check = () => {
    if (signal && signal.aborted) throw stopped();
  };

  // Pass 1: what Whisper hears (a word heard where the voice is silent:
  // invented, left out).
  const t1 = now();
  let heard = [];
  let windows1 = [];
  if (earlier) ({ heard, windows: windows1 } = earlier);
  else {
    windows1 = hearingWindows(act);
    for (let k = 0; k < windows1.length; k++) {
      check();
      const w = windows1[k];
      onStep({ pass: 1, k, of: windows1.length, from: w.from, to: w.to });
      const got = await engine.recognize(samples, w.from, w.to, language);
      w.words = got.length;
      for (const x of got) if (sungBefore(act, x.start + 0.3) - sungBefore(act, x.start - 0.3) > 0) heard.push(x);
    }
  }
  check();
  times.pass1 = (now() - t1) / 1000;
  const keyed = [];
  words.forEach((w, i) => {
    if (w.key) keyed.push(i);
  });
  const keys = keyed.map((i) => words[i].key);
  const lineOf = keyed.map((i) => words[i].line);
  const heardKeyed = heard.map((h) => ({ ...h, key: wordKey(h.text) })).filter((h) => h.key);
  const { anchors, weak, pairs } = alignWords(keys, heardKeyed.map((h) => h.key));

  // Realign: the words of the lines set by hand where the hand put them (as
  // if heard there), the words heard out of order with them not trusted.
  const hold = keyed.map((i) => (fixed && Number.isFinite(fixed[i]) ? fixed[i] : NaN));
  const held = hold.some(Number.isFinite);
  if (held) {
    const lo = new Float64Array(keys.length);
    const hi = new Float64Array(keys.length);
    let edge = -Infinity;
    for (let q = 0; q < keys.length; q++) {
      if (Number.isFinite(hold[q])) edge = hold[q];
      lo[q] = edge;
    }
    edge = Infinity;
    for (let q = keys.length - 1; q >= 0; q--) {
      if (Number.isFinite(hold[q])) edge = hold[q];
      hi[q] = edge;
    }
    const fits = (q, t) => t >= lo[q] - 0.02 && t <= hi[q] + 0.02;
    for (const [q, j] of [...anchors]) if (Number.isFinite(hold[q]) || !fits(q, heardKeyed[j].start)) anchors.delete(q);
    for (const [q, j] of [...weak]) if (Number.isFinite(hold[q]) || !fits(q, heardKeyed[j].start)) weak.delete(q);
    hold.forEach((t, q) => {
      if (!Number.isFinite(t)) return;
      const next = q + 1 < keys.length && lineOf[q + 1] === lineOf[q] && Number.isFinite(hold[q + 1]) ? hold[q + 1] : t + wordSpan(keys[q]);
      anchors.set(q, heardKeyed.length);
      heardKeyed.push({ text: words[keyed[q]].text, key: keys[q], start: t, end: Math.max(t + 0.05, next) });
    });
  }
  const placed = placeWords(keys, heardKeyed, anchors, act, weak);
  const p1 = new Float64Array(words.length);
  const known = new Uint8Array(words.length); // 1 heard (or set by hand), 2 a hint
  keyed.forEach((i, q) => {
    p1[i] = placed.start[q];
    known[i] = placed.known[q];
  });

  // Pass 2: Whisper reads the lyrics over the voice, whole lines, a comma
  // where each ends, the word before the window read first; the windows of
  // lines set by hand only, not read.
  let read = null; // by word with a key; NaN where not read
  let unsure = null;
  let windows2 = [];
  let refineError = "";
  if (refine && keyed.length) {
    const t2 = now();
    try {
      windows2 = readingWindows(placed.start, keys, lineOf, duration);
      read = new Float64Array(keyed.length).fill(NaN);
      unsure = new Uint8Array(keyed.length);
      const lineEnd = (q) => q + 1 >= keyed.length || lineOf[q + 1] !== lineOf[q];
      for (let k = 0; k < windows2.length; k++) {
        check();
        const w = windows2[k];
        if (held && w.words.every((q) => Number.isFinite(hold[q]))) {
          w.skipped = true;
          continue;
        }
        onStep({ pass: 2, k, of: windows2.length, from: w.from, to: w.to });
        const list = w.context >= 0 ? [w.context, ...w.words] : w.words;
        const at = await engine.force(samples, w.from, w.to, language, list.map((q) => readingText(words[keyed[q]].text, lineEnd(q))));
        const off = w.context >= 0 ? 1 : 0;
        w.words.forEach((q, j) => {
          const x = at[j + off];
          if (Number.isFinite(x) && x >= w.from - 0.05 && x <= w.to + 0.05) read[q] = x;
        });
        // The first word of a window without a word before it: pulled to its start.
        if (!off && w.words.length) unsure[w.words[0]] = 1;
      }
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      read = null;
      refineError = String((e && e.message) || e);
    }
    times.pass2 = (now() - t2) / 1000;
  }
  // Pass 2 as read (where not read, pass 1), in order.
  let p2 = null;
  if (read) {
    p2 = Float64Array.from(p1);
    let before = -Infinity;
    keyed.forEach((i, q) => {
      if (Number.isFinite(read[q])) p2[i] = read[q];
      if (p2[i] < before) p2[i] = before;
      before = p2[i];
    });
  }
  // The times kept; those set by hand as they are, the others in order
  // between them; each on the attack of the voice it starts with.
  const kept = finalTimes({ lineOf, p1: Float64Array.from(keyed, (i) => p1[i]), known: Uint8Array.from(keyed, (i) => known[i]), p2: read, unsure, act });
  const keptTime = Float64Array.from(kept.time);
  let keep = null;
  if (held) {
    let lo = -Infinity;
    for (let q = 0; q < keys.length; q++) {
      if (Number.isFinite(hold[q])) lo = keptTime[q] = hold[q];
      else if (keptTime[q] < lo) keptTime[q] = lo;
    }
    let hi = Infinity;
    for (let q = keys.length - 1; q >= 0; q--) {
      if (Number.isFinite(hold[q])) hi = hold[q];
      else if (keptTime[q] > hi) keptTime[q] = hi;
    }
    keep = Uint8Array.from(hold, (t) => (Number.isFinite(t) ? 1 : 0));
  }
  const onVoice = snapToAttacks(keptTime, attacks, { keep });
  const final = Float64Array.from(p1);
  const how = new Array(words.length).fill("");
  keyed.forEach((i, q) => {
    final[i] = keep && keep[q] ? hold[q] : onVoice.time[q];
    how[i] = keep && keep[q] ? "hand" : kept.from[q] + (onVoice.moved[q] ? "+attack" : "");
  });
  // Punctuation alone: with the word after it.
  for (const arr of [p1, p2, final]) if (arr) punctuation(words, arr);
  times.total = (now() - t0) / 1000;
  return { language, final, p1, p2, how, known, heard: { heard, windows: windows1 }, windows2, refineError, times, matched: pairs.length };
}
