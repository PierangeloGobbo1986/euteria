// The lyrics of a song (3.9.0, the Lyrics tab: app/lyrics-panel.js; 3.10.0,
// the Lyrics card: app/lyrics-sheet.js): the text pasted (a line per line
// sung, a blank line between verses) and where each of its words starts in
// the recording, found by Whisper (alignLyrics(), src/lyrics-align.js,
// src/whisper-engine.js) and corrected by hand; saved in the project
// (manifest.music.lyrics), shared with the analysis of the song
// (src/shared.js, the community) and written under the slashes of the chord
// chart (chartWords(), src/musicxml.js).
//
// The lyrics are a value, never changed once made (each change makes
// another, kept by undo and redo): {text, lines, words, spans, times, hand,
// language}. lines: those of the text (parseLyrics()); words: [{line, k,
// text, key}], every word of every line in order (key "": punctuation alone,
// never placed on its own: it takes the time of the word after it); spans:
// the first and last word of each line; times: where each word starts (s,
// NaN where it has none yet); hand: the words placed by hand (moved in the
// card, 3.10.0), which Realign keeps where they are; language: the one
// Whisper hears them in ("": found from the words).
//
// manifest.music.lyrics: {version: 1, text, times (s, three decimals, null
// where none; there once a word has one), hand (the words placed by hand),
// language (when chosen)}. 3.9.0 wrote fixed (the lines set by hand): read
// as their words.

import { parseLyrics, wordKey, alignWords, placeWords, hearingWindows, readingWindows, readingText, finalTimes, snapToAttacks, lineSections, guessLanguage, sungBefore, wordSpan, activity, voiceAttacks, voiceEntries, lineEntries } from "./lyrics-align.js";
import { barAt, barLength, slotTimes, barSlotCount } from "./grid.js";
import { sectionTitles } from "./sections.js";

export const LYRICS_VERSION = 1;
// The languages offered for the lyrics ("" found from the words).
export const LYRICS_LANGUAGES = ["", "en", "it", "es", "fr", "de", "pt"];
const r3 = (t) => Math.round(t * 1000) / 1000;
const r4 = (t) => Math.round(t * 10000) / 10000;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function value(text, lines, words, spans, times, hand, language) {
  return Object.freeze({ text, lines, words, spans, times, hand, language });
}

// The lyrics of a text, or null (no line in it). times: by word (s; null
// or NaN: none), taken only with one for each word; hand: the words placed
// by hand; fixed: the lines set by hand (3.9.0), their words placed by hand;
// language: "" (found from the words) or a code of LYRICS_LANGUAGES.
export function makeLyrics(text, { times = null, hand = null, fixed = null, language = "" } = {}) {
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
  const h = new Set([...(hand || [])].map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < words.length));
  for (const l of fixed || []) {
    if (!Number.isInteger(+l) || +l < 0 || +l >= lines.length) continue;
    const [lo, hi] = spans[+l];
    for (let i = lo; i <= hi; i++) h.add(i);
  }
  return value(text, lines, words, spans, t, h, LYRICS_LANGUAGES.includes(language) ? language : "");
}

// The same lyrics with other times (and words placed by hand).
export const withTimes = (lyrics, times, hand = lyrics.hand) => value(lyrics.text, lyrics.lines, lyrics.words, lyrics.spans, times, hand, lyrics.language);
export const withLanguage = (lyrics, language) => value(lyrics.text, lyrics.lines, lyrics.words, lyrics.spans, lyrics.times, lyrics.hand, LYRICS_LANGUAGES.includes(language) ? language : "");
export const withHand = (lyrics, hand) => withTimes(lyrics, lyrics.times, hand);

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
  if (lyrics.hand.size) out.hand = [...lyrics.hand].sort((a, b) => a - b);
  if (lyrics.language) out.language = lyrics.language;
  return out;
}

// The lyrics of manifest.music.lyrics (or of what this browser kept), null
// without any.
export function lyricsFrom(v) {
  if (!v || typeof v !== "object" || typeof v.text !== "string") return null;
  return makeLyrics(v.text, { times: Array.isArray(v.times) ? v.times : null, hand: Array.isArray(v.hand) ? v.hand : null, fixed: Array.isArray(v.fixed) ? v.fixed : null, language: typeof v.language === "string" ? v.language : "" });
}
export const readLyrics = (manifest) => lyricsFrom(manifest && manifest.music && manifest.music.lyrics);

export function sameLyrics(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.text !== b.text || a.language !== b.language || a.times.length !== b.times.length || a.hand.size !== b.hand.size) return false;
  for (let i = 0; i < a.times.length; i++) {
    const x = a.times[i];
    const y = b.times[i];
    if (x !== y && !(Number.isNaN(x) && Number.isNaN(y))) return false;
  }
  for (const i of a.hand) if (!b.hand.has(i)) return false;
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
// none yet; a word placed by hand and still there stays so.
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
      // Written again: each new word on the time of an old one (placed by
      // hand, the first on it as it was).
      let src = -1;
      for (let q = 0; q < gn; q++) {
        const i = ia + 1 + Math.floor((q * go) / gn);
        times[ja + 1 + q] = lyrics.times[i];
        if (i !== src && lyrics.hand.has(i)) from[ja + 1 + q] = i;
        src = i;
      }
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
  const hand = new Set();
  for (let j = 0; j < m; j++) if (from[j] >= 0 && lyrics.hand.has(from[j])) hand.add(j);
  return withTimes(next, punctuation(b, times), hand);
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

// ----- the chart and the sections ---------------------------------------------------

// A word is written on the beat nearest to it: one sung a little before a
// beat (singers do; Whisper's times are often a little early too), and one
// sung on the "and" of the beat before (an anticipation, as a lead sheet
// writes it: the "and" of 4 on the next bar's first beat), on that beat: up
// to this share of the beat before it (3.10.1; 3.9.0 and 3.10.0: a fifth).
export const AHEAD = 0.5;
const AHEAD_310 = 0.2;

// The slot of time t: {bar, slot, start, end} (start and end: the times of
// the slot and of the next one; a slot of an irregular bar past its end
// skipped), bar -1 before the first bar.
function slotAt(grid, t) {
  const bars = grid.bars;
  const bar = barAt(grid, t);
  if (bar < 0) return { bar: -1, slot: 0, start: NaN, end: NaN };
  const at = slotTimes(grid, bar);
  let slot = 0;
  for (let k = 1; k < at.length; k++) if (t >= at[k] - 1e-6 && at[k] > at[k - 1]) slot = k;
  const end = bar + 1 < bars.length ? bars[bar + 1] : bars[bar] + barLength(grid, bar);
  let k = slot + 1;
  while (k < at.length && at[k] <= at[slot]) k++;
  return { bar, slot, start: at[slot], end: k < at.length ? at[k] : end, next: k < at.length ? { bar, slot: k } : bar + 1 < bars.length ? { bar: bar + 1, slot: 0 } : null };
}

// The bar of time t and its beat (the slot a chord may start on, the slash
// the chart writes for it): {bar, slot}, bar -1 before the first. A time
// less than AHEAD of a beat before it is on that beat.
export function beatOf(grid, t, ahead = AHEAD) {
  const bars = grid.bars;
  if (!bars.length) return { bar: -1, slot: 0 };
  const s = slotAt(grid, t);
  if (s.bar < 0) {
    const first = slotTimes(grid, 0);
    const len = (first.length > 1 ? first[1] : bars[0] + barLength(grid, 0)) - first[0];
    return bars[0] - t <= ahead * len ? { bar: 0, slot: 0 } : { bar: -1, slot: 0 };
  }
  if (s.next && s.end > s.start && s.end - t <= ahead * (s.end - s.start)) return s.next;
  return { bar: s.bar, slot: s.slot };
}

// 3.10.0 wrote a word on the beat it was in unless it came in the last
// fifth of it: a word placed by hand from the half of a beat on, there then,
// is now on the next beat. Those words back just before the half of their
// beat, where 3.10.0 wrote them (when a song is opened); the lyrics, the
// same when none moves.
export function keepHandBeats(lyrics, grid) {
  if (!lyrics || !lyrics.hand.size || !grid || !grid.bars.length) return lyrics;
  let times = null;
  for (const i of lyrics.hand) {
    const t = lyrics.times[i];
    if (!Number.isFinite(t)) continue;
    const was = beatOf(grid, t, AHEAD_310);
    const now = beatOf(grid, t);
    if (was.bar === now.bar && was.slot === now.slot) continue;
    const s = slotAt(grid, t);
    if (s.bar < 0 || s.bar !== was.bar || s.slot !== was.slot) continue;
    times = times || Float64Array.from(lyrics.times);
    times[i] = s.start + (1 - AHEAD - 0.05) * (s.end - s.start);
  }
  if (!times) return lyrics;
  for (let i = 1; i < times.length; i++) if (Number.isFinite(times[i]) && Number.isFinite(times[i - 1]) && times[i] < times[i - 1]) times[i] = times[i - 1];
  return withTimes(lyrics, times, lyrics.hand);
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

// ----- words moved by hand (the card, 3.10.0) -------------------------------------------

// Every slot of the song (the beats a chord may start on, where the chart
// writes the words): {count, bar, slot, start, end (s: where the next one
// starts, or the bar ends), first (bar -> the index of its first slot)}.
export function slotsOf(grid) {
  const n = grid.bars.length;
  const first = new Int32Array(n + 1);
  const bar = [];
  const slot = [];
  const start = [];
  const end = [];
  for (let i = 0; i < n; i++) {
    first[i] = bar.length;
    const at = slotTimes(grid, i);
    const close = i + 1 < n ? grid.bars[i + 1] : grid.bars[i] + barLength(grid, i);
    for (let k = 0; k < at.length; k++) {
      let e = close;
      for (let j = k + 1; j < at.length; j++) {
        if (at[j] > at[k]) {
          e = Math.min(at[j], close);
          break;
        }
      }
      bar.push(i);
      slot.push(k);
      start.push(at[k]);
      end.push(Math.max(at[k], e));
    }
  }
  first[n] = bar.length;
  return { count: bar.length, bar, slot, start, end, first };
}

// The slot a time is written on in the chart (beatOf()), as its index in
// slots (before the first bar: the first).
export function slotIndexAt(grid, slots, t) {
  const { bar, slot } = beatOf(grid, t);
  if (bar < 0 || !slots.count) return 0;
  return Math.min(slots.count - 1, slots.first[bar] + slot);
}

// Where the voice starts a sound: where it comes in again after a pause
// (voiceEntries()) and its attacks (strength `least` at least), in order;
// kept with the voice.
export function voiceOnsets(voice, least = 1.5) {
  if (!voice) return new Float64Array(0);
  if (!voice.onsets) {
    const list = voice.entries || (voice.entries = voiceEntries(voice.act));
    const all = [...list];
    voice.attacks.times.forEach((t, q) => {
      if (voice.attacks.strength[q] >= least) all.push(t);
    });
    voice.onsets = Float64Array.from(all).sort();
  }
  return voice.onsets;
}

// The last time still written on slot g (beatOf(): from AHEAD before a slot,
// a time is on it).
const slotLast = (slots, g) => slots.start[g] + (1 - AHEAD) * (slots.end[g] - slots.start[g]) - 0.01;

// The time of a word put on slot g after the word before it (at prev): where
// the voice starts a sound in the slot (before the part of it written on the
// next one), else the slot's start; sharing the slot with the word before
// it, halfway from that one to the slot's last time.
function placeOn(slots, g, prev, onsets) {
  const a = slots.start[g];
  const b = slots.end[g];
  const lo = Math.max(a - 0.05, prev + 0.05);
  const hi = a + (1 - AHEAD - 0.05) * (b - a);
  for (const t of onsets) {
    if (t < lo) continue;
    if (t > hi) break;
    return t;
  }
  return prev < a ? a : after(prev, slotLast(slots, g));
}

// A time after `prev` and before `last` (halfway), or just after prev.
const after = (prev, last) => (last > prev + 0.01 ? prev + (last - prev) / 2 : prev + 0.005);

// Words lo..hi moved by `delta` slots of the chart (dragged: the slot dropped
// on less the one of the word grabbed), and those in the way pushed on. The
// words already on the slot they land on stay there, with them (moving later,
// after them; earlier, before them); those they pass over are pushed: moving
// later, each word after them a slot after the one before it where it was so
// before (on its slot where it shared it), as far as needed; moving earlier,
// those before them, the same way; never past the song's first or last slot
// (the move cut short there). Each word moved goes where the voice starts a
// sound in its slot (onsets: voiceOnsets()), else at the slot's start (after
// the words already there); the words moved (pushed too) placed by hand. A
// word without a time is on the slot of the word before it. null: nothing
// moves.
export function shiftWords(lyrics, lo, hi, delta, grid, onsets = []) {
  if (!lyrics || !grid || lo > hi || !delta) return null;
  const slots = slotsOf(grid);
  if (!slots.count) return null;
  const words = lyrics.words;
  const n = words.length;
  const g = new Int32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const t = lyrics.times[i];
    if (Number.isFinite(t)) last = slotIndexAt(grid, slots, t);
    g[i] = last;
  }
  const plan = (d) => {
    const want = Int32Array.from(g);
    for (let i = lo; i <= hi; i++) want[i] = g[i] + d;
    for (let j = hi + 1; j < n; j++) {
      // The first word after them: on the slot they land on, it stays there.
      if (j === hi + 1 && g[j] >= want[hi]) break;
      const need = want[j - 1] + (g[j] > g[j - 1] ? 1 : 0);
      if (g[j] >= need) break;
      want[j] = need;
    }
    for (let j = lo - 1; j >= 0; j--) {
      if (j === lo - 1 && g[j] <= want[lo]) break;
      const need = want[j + 1] - (g[j + 1] > g[j] ? 1 : 0);
      if (g[j] <= need) break;
      want[j] = need;
    }
    return want;
  };
  let d = delta;
  let want = plan(d);
  for (let tries = 0; tries < 8 && d; tries++) {
    let min = Infinity;
    let max = -Infinity;
    for (const w of want) {
      if (w < min) min = w;
      if (w > max) max = w;
    }
    if (min >= 0 && max < slots.count) break;
    d += min < 0 ? -min : slots.count - 1 - max;
    if (Math.sign(d) !== Math.sign(delta)) d = 0;
    want = plan(d);
  }
  if (!d) return null;
  const times = Float64Array.from(lyrics.times);
  const hand = new Set(lyrics.hand);
  let moved = false;
  for (let i = 0; i < n; i++) {
    if (want[i] === g[i] || want[i] < 0 || want[i] >= slots.count) continue;
    const prev = i > 0 && Number.isFinite(times[i - 1]) ? times[i - 1] : -Infinity;
    times[i] = placeOn(slots, want[i], prev, onsets);
    if (words[i].key) hand.add(i);
    moved = true;
  }
  if (!moved) return null;
  // In order; a word that came to the time of the one before it, on the
  // same slot, after it (halfway to the slot's last time).
  for (let i = 1; i < n; i++) {
    if (!Number.isFinite(times[i]) || !Number.isFinite(times[i - 1]) || times[i] > times[i - 1] + 0.005) continue;
    const at = slotIndexAt(grid, slots, times[i - 1]);
    times[i] = slotIndexAt(grid, slots, times[i]) === at ? after(times[i - 1], slotLast(slots, at)) : times[i - 1];
  }
  return withTimes(lyrics, punctuation(words, times), hand);
}

// The words of the lines as text (parts: the words of each line, "" where
// one is taken away): a line a line, a blank line between verses, the lines
// emptied left out.
function linesText(lines, parts) {
  const out = [];
  let stanza = null;
  lines.forEach((line, l) => {
    const text = parts[l].filter(Boolean).join(" ");
    if (!text) return;
    if (out.length && line.stanza !== stanza) out.push("");
    stanza = line.stanza;
    out.push(text);
  });
  return out.join("\n");
}

// The lyrics with word i written `text` (more words: the word split, those
// after it on its time; none: taken away), the times of the others kept
// (retext()). null: no word left.
export function rewriteWord(lyrics, i, text) {
  const parts = lyrics.lines.map((line) => line.words.map((w) => w.text));
  const w = lyrics.words[i];
  parts[w.line][w.k] = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
  return retext(lyrics, linesText(lyrics.lines, parts));
}

// The lyrics without words lo..hi. null: no word left.
export function dropWords(lyrics, lo, hi) {
  const parts = lyrics.lines.map((line) => line.words.map((w) => w.text));
  for (let i = lo; i <= hi; i++) parts[lyrics.words[i].line][lyrics.words[i].k] = "";
  return retext(lyrics, linesText(lyrics.lines, parts));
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
// keep (by word, NaN where free: the words placed by hand, for Realign), the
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

  // Realign: the words placed by hand where the hand put them (as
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
  // words placed by hand only, not read.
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
  // The first word of a line placed before the voice comes in again after
  // a pause (in the note held at the end of the line before): where it
  // comes in (3.10.0), not moved to an attack after.
  const entered = lineEntries(keptTime, lineOf, voice.entries || (voice.entries = voiceEntries(act)), { keep });
  const stay = Uint8Array.from(keptTime, (_, q) => ((keep && keep[q]) || entered[q] ? 1 : 0));
  const onVoice = snapToAttacks(keptTime, attacks, { keep: stay });
  const final = Float64Array.from(p1);
  const how = new Array(words.length).fill("");
  keyed.forEach((i, q) => {
    final[i] = keep && keep[q] ? hold[q] : onVoice.time[q];
    how[i] = keep && keep[q] ? "hand" : kept.from[q] + (entered[q] ? "+entry" : onVoice.moved[q] ? "+attack" : "");
  });
  // Punctuation alone: with the word after it.
  for (const arr of [p1, p2, final]) if (arr) punctuation(words, arr);
  times.total = (now() - t0) / 1000;
  return { language, final, p1, p2, how, known, heard: { heard, windows: windows1 }, windows2, refineError, times, matched: pairs.length };
}
