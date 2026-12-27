// The lyrics of a song (3.9.0, the Lyrics tab: app/lyrics-panel.js; 3.10.0,
// the lyrics in the card: app/lyrics-sheet.js): the text pasted (a line per line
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
// NaN where it has none yet); hand: the words placed by hand in a file of
// 3.10.0 to 3.11.0 (read for keepBeats() only: 3.12.0 no longer tells them
// apart); language: the one Whisper hears them in ("": found from the
// words).
//
// manifest.music.lyrics: {version: 2, text, times (s, three decimals, null
// where none; there once a word has one), language (when chosen)}. Version 1
// (3.9.0 to 3.11.0): the times written on the nearest beat (beatOf()), the
// words placed by hand listed (hand; 3.9.0: fixed, the lines set by hand,
// read as their words); keepBeats() puts them on the beats they were on.

import { parseLyrics, wordKey, alignWords, missingLines, placeWords, hearingWindows, readingWindows, readingText, finalTimes, snapToAttacks, lineSections, guessLanguage, sungBefore, wordSpan, activity, voiceAttacks, voiceEntries, lineEntries, splitLines, afterHeard } from "./lyrics-align.js";
import { barAt, barLength, slotTimes, barSlotCount, leadFrom } from "./grid.js";
import { sectionTitles } from "./sections.js";

export const LYRICS_VERSION = 2;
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
  if (lyrics.language) out.language = lyrics.language;
  return out;
}

// The lyrics read from a file of version 1 (3.9.0 to 3.11.0), their times
// still for the beats of then: keepBeats() puts them on those beats.
const OLD = new WeakSet();

// The lyrics of manifest.music.lyrics (or of what this browser kept), null
// without any.
export function lyricsFrom(v) {
  if (!v || typeof v !== "object" || typeof v.text !== "string") return null;
  const made = makeLyrics(v.text, { times: Array.isArray(v.times) ? v.times : null, hand: Array.isArray(v.hand) ? v.hand : null, fixed: Array.isArray(v.fixed) ? v.fixed : null, language: typeof v.language === "string" ? v.language : "" });
  if (made && !(+v.version >= 2)) OLD.add(made);
  return made;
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

// A word is written on the beat it starts in (3.12.0): one sung on the "and"
// of a beat on that beat; one sung a little before a beat (singers do;
// Whisper's times are often a little early too) on it: up to LEAD before it,
// a third of the beat before it at most. From 3.9.0 to 3.11.0 a word went on
// the beat nearest to it, up to a share of the beat before it (AHEAD_311,
// 3.10.1 to 3.11.0: the "and" on the next beat; AHEAD_310, 3.9.0 and 3.10.0:
// a fifth): keepBeats() puts the words of those versions on those beats.
export const LEAD = 0.08; // s
const LEAD_SHARE = 1 / 3;
const AHEAD_311 = 0.5;
const AHEAD_310 = 0.2;
const leadOf = (len) => Math.min(LEAD, LEAD_SHARE * len);

// The slot of time t: {bar, slot, start, end} (start and end: the times of
// the slot and of the next one; a slot of an irregular bar past its end
// skipped; of the lead bar, 3.20.1, the slots of the beats the song does not
// have, at its start, skipped for the first it has), bar -1 before the
// first bar.
function slotAt(grid, t) {
  const bars = grid.bars;
  const bar = barAt(grid, t);
  if (bar < 0) return { bar: -1, slot: 0, start: NaN, end: NaN };
  const at = slotTimes(grid, bar);
  const end = bar + 1 < bars.length ? bars[bar + 1] : bars[bar] + barLength(grid, bar);
  let slot = 0;
  for (let k = 1; k < at.length; k++) if (t >= at[k] - 1e-6 && at[k] < end - 1e-6) slot = k;
  let k = slot + 1;
  while (k < at.length && at[k] <= at[slot]) k++;
  return { bar, slot, start: at[slot], end: k < at.length ? at[k] : end, next: k < at.length ? { bar, slot: k } : bar + 1 < bars.length ? { bar: bar + 1, slot: 0 } : null };
}

// The seconds of slot k0 of the first bar, the first the song has (the lead
// bar's, 3.20.1): to the next slot after it, or the bar's end.
function firstSlotLength(grid, k0) {
  const first = slotTimes(grid, 0);
  const after = first.find((x, k) => k > k0 && x > first[k0]);
  return (after !== undefined ? after : grid.bars[0] + barLength(grid, 0)) - first[k0];
}

// The bar of time t and its beat (the slot a chord may start on, the slash
// the chart writes for it): {bar, slot}, bar -1 before the first. The beat
// it is in; up to LEAD before a beat (a third of the beat at most), that one.
export function beatOf(grid, t) {
  const bars = grid.bars;
  if (!bars.length) return { bar: -1, slot: 0 };
  const s = slotAt(grid, t);
  if (s.bar < 0) {
    const k0 = leadFrom(grid); // 3.20.1: the lead bar's first beat
    const len = firstSlotLength(grid, k0);
    return bars[0] - t <= leadOf(len) ? { bar: 0, slot: k0 } : { bar: -1, slot: 0 };
  }
  if (s.next && s.end > s.start && s.end - t <= leadOf(s.end - s.start)) return s.next;
  return { bar: s.bar, slot: s.slot };
}

// The beat of time t as 3.9.0 to 3.11.0 wrote it: the nearest, up to `ahead`
// of the beat before it.
function nearestBeat(grid, t, ahead) {
  const bars = grid.bars;
  if (!bars.length) return { bar: -1, slot: 0 };
  const s = slotAt(grid, t);
  if (s.bar < 0) {
    const k0 = leadFrom(grid);
    const len = firstSlotLength(grid, k0);
    return bars[0] - t <= ahead * len ? { bar: 0, slot: k0 } : { bar: -1, slot: 0 };
  }
  if (s.next && s.end > s.start && s.end - t <= ahead * (s.end - s.start)) return s.next;
  return { bar: s.bar, slot: s.slot };
}

// Lyrics read from a file of 3.9.0 to 3.11.0 (lyricsFrom(); pasteLyrics():
// an analysis shared then) on the beats those versions wrote them on (when a
// song is opened; the user corrected them there): first the words placed by hand in 3.10.0 that 3.10.1 would
// have put on the next beat (3.10.0: a fifth of a beat ahead, 3.10.1: half)
// back on their own (3.10.1: keepHandBeats()); then each word 3.11.0 wrote
// on the next beat (sung in the second half of a beat, the "and") at the
// start of that beat, where it is still written. The others as they were;
// none placed by hand any more. Other lyrics: as they are.
export function keepBeats(lyrics, grid) {
  if (!lyrics || !OLD.has(lyrics) || !grid || !grid.bars.length) return lyrics;
  const times = Float64Array.from(lyrics.times);
  const slots = slotsOf(grid);
  for (const i of lyrics.hand) {
    const t = times[i];
    if (!Number.isFinite(t)) continue;
    const was = nearestBeat(grid, t, AHEAD_310);
    const now = nearestBeat(grid, t, AHEAD_311);
    if (was.bar === now.bar && was.slot === now.slot) continue;
    const s = slotAt(grid, t);
    if (s.bar < 0 || s.bar !== was.bar || s.slot !== was.slot) continue;
    times[i] = s.start + (1 - AHEAD_311 - 0.05) * (s.end - s.start);
  }
  let prev = -Infinity;
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    if (!Number.isFinite(t)) continue;
    const was = nearestBeat(grid, t, AHEAD_311);
    const now = beatOf(grid, t);
    if (was.bar >= 0 && (was.bar !== now.bar || was.slot !== now.slot)) {
      times[i] = slots.start[slots.first[was.bar] + was.slot];
      if (times[i] <= prev) times[i] = prev + 0.002; // after the word before it, moved there too
    }
    if (times[i] < prev) times[i] = prev;
    prev = times[i];
  }
  return withTimes(lyrics, times, new Set());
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
    if (bar < 0) [bar, slot] = [0, leadFrom(grid)];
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

// ----- words moved, written, copied in the card (3.10.0; 3.12.0) ---------------------------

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
  const k0 = leadFrom(grid);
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
      // 3.20.1: a beat the lead bar does not have, empty at its start.
      if (i === 0 && k < k0) e = at[k];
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

// The last time still written on slot g (beatOf(): from LEAD before the next
// slot, a time is on that one).
const slotLast = (slots, g) => slots.end[g] - leadOf(slots.end[g] - slots.start[g]) - 0.01;

// The time of a word put on slot g after the word before it (at prev): where
// the voice starts a sound in the slot (from LEAD before it, before the
// part of it written on the next one), else the slot's start; sharing the
// slot with the word before it, halfway from that one to the slot's last
// time.
function placeOn(slots, g, prev, onsets) {
  const a = slots.start[g];
  const lo = Math.max(a - leadOf(slots.end[g] - a) + 0.01, prev + 0.05);
  const hi = slotLast(slots, g) - 0.03;
  for (const t of onsets) {
    if (t < lo) continue;
    if (t > hi) break;
    return t;
  }
  return prev < a ? a : after(prev, slotLast(slots, g));
}

// A time after `prev` and before `last` (halfway), or just after prev, never
// past `last` (3.12.0: else on the next beat; no room, prev itself).
const after = (prev, last) => (last > prev + 0.01 ? prev + (last - prev) / 2 : Math.max(prev, Math.min(prev + 0.005, last)));

// Words lo..hi moved by `delta` slots of the chart (dragged: the slot dropped
// on less the one of the word grabbed), and those in the way pushed on. The
// words already on the slot they land on stay there, with them (moving later,
// after them; earlier, before them); those they pass over are pushed: moving
// later, each word after them a slot after the one before it where it was so
// before (on its slot where it shared it), as far as needed; moving earlier,
// those before them, the same way; never past the song's first or last slot
// (the move cut short there). Each word moved goes where the voice starts a
// sound in its slot (onsets: voiceOnsets()), else at the slot's start (after
// the words already there). A word without a time is on the slot of the word
// before it. null: nothing moves.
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
  let moved = false;
  for (let i = 0; i < n; i++) {
    if (want[i] === g[i] || want[i] < 0 || want[i] >= slots.count) continue;
    const prev = i > 0 && Number.isFinite(times[i - 1]) ? times[i - 1] : -Infinity;
    times[i] = placeOn(slots, want[i], prev, onsets);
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
  return withTimes(lyrics, punctuation(words, times));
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

// The slot of each word (slotIndexAt()); one without a time on the slot of
// the word before it (the first slot for the first).
function wordSlots(lyrics, grid, slots) {
  const g = new Int32Array(lyrics.words.length);
  let last = 0;
  for (let i = 0; i < g.length; i++) {
    const t = lyrics.times[i];
    if (Number.isFinite(t)) last = slotIndexAt(grid, slots, t);
    g[i] = last;
  }
  return g;
}

// The words of a text as written in the card: one each, spaces between.
const textWords = (text) =>
  String(text == null ? "" : text)
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

// The line words put on slot T before word `at` go into: the line of the
// word before them and of the word after them, when it is the same; else that
// of the nearer of the two (in slots; the one before on a tie), when it is
// within a bar of them; else -1 (a line of their own).
function lineFor(lyrics, g, at, T, slots) {
  const words = lyrics.words;
  const prev = at - 1;
  const next = at < words.length ? at : -1;
  if (prev >= 0 && next >= 0 && words[prev].line === words[next].line) return words[prev].line;
  const bar = slots.bar[T];
  const near = slots.first[bar + 1] - slots.first[bar]; // a bar of slots
  const dp = prev >= 0 ? T - g[prev] : Infinity;
  const dn = next >= 0 ? g[next] - T : Infinity;
  if (Math.min(dp, dn) > near) return -1;
  return dp <= dn ? words[prev].line : words[next].line;
}

// The lyrics with words added before word `at` (3.12.0: written or pasted
// in the card): items [{text (one word), time (s; NaN: none), row (their line
// among them, 0 on)}], into line `line` (around its words there) or, line
// -1, as lines of their own (the stanza of the line before them). Their times
// as they are. null: no lyrics made.
function addWords(lyrics, at, items, line) {
  const fresh = lyrics.lines.length;
  const list = lyrics.words.map((w, i) => ({ text: w.text, time: lyrics.times[i], line: w.line }));
  list.splice(at, 0, ...items.map((x) => ({ text: x.text, time: x.time, line: line >= 0 ? line : fresh + (x.row || 0) })));
  const out = [];
  let id = null;
  let stanza = null;
  for (const w of list) {
    if (w.line === id) {
      out[out.length - 1] += ` ${w.text}`;
      continue;
    }
    id = w.line;
    const s = id < fresh ? lyrics.lines[id].stanza : (stanza ?? 0);
    if (out.length && s !== stanza) out.push("");
    stanza = s;
    out.push(w.text);
  }
  const next = makeLyrics(out.join("\n"), { language: lyrics.language });
  if (!next || next.words.length !== list.length) return null;
  const times = Float64Array.from(list, (w) => (Number.isFinite(w.time) ? w.time : NaN));
  return withTimes(next, punctuation(next.words, times), new Set());
}

// After words added at a..b-1, the words after them that start before the
// last of them pushed on, as a drag pushes them (shiftWords()): the first on
// the slot after the last of them (on that slot, after it, when it was on
// it), each one after it a slot after the one before it where it was so
// before; where the voice starts a sound in its slot, else at its start.
function pushOn(lyrics, grid, slots, a, b, onsets) {
  let last = -1;
  for (let i = b - 1; i >= a; i--) {
    if (Number.isFinite(lyrics.times[i])) {
      last = i;
      break;
    }
  }
  if (last < 0) return lyrics;
  const times = Float64Array.from(lyrics.times);
  const L = slotIndexAt(grid, slots, times[last]);
  let prevT = times[last];
  let prevWant = L;
  let prevWas = L;
  let first = true;
  let moved = false;
  for (let j = b; j < times.length; j++) {
    const t = times[j];
    if (!Number.isFinite(t)) continue;
    const gj = slotIndexAt(grid, slots, t);
    let need;
    if (first) {
      if (gj > L || (gj === L && t > prevT)) break;
      need = gj === L ? L : L + 1;
      first = false;
    } else {
      need = prevWant + (gj > prevWas ? 1 : 0);
      if (gj >= need) {
        if (t > prevT) break;
        need = gj;
      }
    }
    need = Math.min(need, slots.count - 1);
    times[j] = Math.max(prevT, placeOn(slots, need, prevT, onsets));
    prevT = times[j];
    prevWant = need;
    prevWas = gj;
    moved = true;
  }
  return moved ? withTimes(lyrics, punctuation(lyrics.words, times), lyrics.hand) : lyrics;
}

// The first word after slot T (the words on it before it): where words put
// on slot T go.
function afterSlot(g, T) {
  let at = 0;
  while (at < g.length && g[at] <= T) at++;
  return at;
}

// Words written on slot T of the chart (3.12.0: a double click in the card
// where there is no word): after the words already on it, the first where
// the voice starts a sound in the slot (else at its start), the others after
// it on the same slot; into line `line` (a line of the text and chords: its
// own; -1: a line of their own) or, line null, the line lineFor() finds. The
// words after them pushed on where they are in the way (pushOn()). -> {lyrics,
// lo, hi (the words written)}, or null (no word written).
export function writeWords(lyrics, grid, T, text, { line = null, onsets = [] } = {}) {
  const texts = textWords(text);
  if (!lyrics || !texts.length || !grid || !grid.bars.length) return null;
  const slots = slotsOf(grid);
  if (!slots.count) return null;
  T = Math.max(0, Math.min(slots.count - 1, T));
  const g = wordSlots(lyrics, grid, slots);
  const at = afterSlot(g, T);
  const l = joinable(lyrics, at, line) ? line : lineFor(lyrics, g, at, T, slots);
  let prev = -Infinity;
  for (let i = at - 1; i >= 0; i--) {
    if (Number.isFinite(lyrics.times[i])) {
      prev = lyrics.times[i];
      break;
    }
  }
  const items = [];
  for (const w of texts) {
    const t = items.length ? after(prev, slotLast(slots, T)) : placeOn(slots, T, prev, onsets);
    items.push({ text: w, time: Math.max(prev, t) });
    prev = items[items.length - 1].time;
  }
  const added = addWords(lyrics, at, items, l);
  if (!added) return null;
  return { lyrics: pushOn(added, grid, slots, at, at + items.length, onsets), lo: at, hi: at + items.length - 1 };
}

// Whether words put before word `at` can go into line `line` (-1: a line of
// their own, always; null: no line chosen): it has a word just before or
// after them.
function joinable(lyrics, at, line) {
  if (line === null || line === undefined) return false;
  if (line < 0) return true;
  const w = lyrics.words;
  return (at > 0 && w[at - 1].line === line) || (at < w.length && w[at].line === line);
}

// Words lo..hi as copied in the card (3.12.0, Ctrl+C): {text (a line of text
// a line of words), words: [{text, row (its line among them, 0 on), dg (its
// slot less the first's), phase (where in its slot it starts: 0 at its
// start, 1 at the next one's; a little under 0 just before it), placed}],
// whole (lines whole: from the first word of one to the last of one)}.
export function copyWords(lyrics, grid, lo, hi) {
  if (!lyrics || lo < 0 || hi >= lyrics.words.length || lo > hi) return null;
  const slots = grid && grid.bars.length ? slotsOf(grid) : null;
  const words = [];
  const rows = [];
  let g0 = null;
  for (let i = lo; i <= hi; i++) {
    const w = lyrics.words[i];
    const row = i === lo ? 0 : words[words.length - 1].row + (w.line !== lyrics.words[i - 1].line ? 1 : 0);
    if (row === rows.length) rows.push([]);
    rows[row].push(w.text);
    const t = lyrics.times[i];
    let dg = 0;
    let phase = 0;
    const placed = !!slots && Number.isFinite(t);
    if (placed) {
      const g = slotIndexAt(grid, slots, t);
      if (g0 === null) g0 = g;
      dg = g - g0;
      phase = (t - slots.start[g]) / Math.max(1e-3, slots.end[g] - slots.start[g]);
    }
    words.push({ text: w.text, row, dg, phase, placed });
  }
  const whole = lyrics.spans[lyrics.words[lo].line][0] === lo && lyrics.spans[lyrics.words[hi].line][1] === hi;
  return { text: rows.map((r) => r.join(" ")).join("\n"), words, whole };
}

// Words pasted on slot T of the chart (3.12.0, Ctrl+V in the card), before
// word `at` (a word selected; null: after the words on slot T). clip: words
// copied in the card (copyWords()), in the rhythm they were copied in (each
// as many slots after the first, as far into its slot); text: words from
// elsewhere, a slot each from T on, a line a line. Whole lines (and text of
// more lines) as lines of their own; else into line `line` (as
// writeWords()) or the line lineFor() finds. The words after them pushed on
// where they are in the way (pushOn()). -> {lyrics, lo, hi (the words
// pasted)}, or null (nothing pasted).
export function pasteWords(lyrics, grid, T, { clip = null, text = "", at = null, line = null, onsets = [] } = {}) {
  if (!lyrics || !grid || !grid.bars.length) return null;
  const slots = slotsOf(grid);
  if (!slots.count) return null;
  T = Math.max(0, Math.min(slots.count - 1, T));
  let list = [];
  let whole = false;
  if (clip && clip.words && clip.words.length) {
    list = clip.words.map((w) => ({ text: w.text, row: w.row, g: w.placed ? T + w.dg : null, phase: w.phase }));
    whole = !!clip.whole;
  } else {
    const rows = String(text || "")
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map(textWords)
      .filter((r) => r.length);
    rows.forEach((r, row) => r.forEach((w) => list.push({ text: w, row, g: T + list.length, phase: 0 })));
    whole = rows.length > 1;
  }
  if (!list.length) return null;
  const g = wordSlots(lyrics, grid, slots);
  const where = at === null || at < 0 || at > lyrics.words.length ? afterSlot(g, T) : at;
  const l = whole ? -1 : joinable(lyrics, where, line) ? line : lineFor(lyrics, g, where, T, slots);
  let prev = -Infinity;
  for (let i = where - 1; i >= 0; i--) {
    if (Number.isFinite(lyrics.times[i])) {
      prev = lyrics.times[i];
      break;
    }
  }
  const items = list.map((x) => {
    if (x.g === null) return { text: x.text, row: x.row, time: NaN };
    const q = Math.max(0, Math.min(slots.count - 1, x.g));
    let t = slots.start[q] + x.phase * (slots.end[q] - slots.start[q]);
    if (!(t > prev)) t = after(prev, slotLast(slots, q));
    prev = Math.max(prev, t);
    return { text: x.text, row: x.row, time: Math.max(t, prev) };
  });
  const added = addWords(lyrics, where, items, l);
  if (!added) return null;
  return { lyrics: pushOn(added, grid, slots, where, where + items.length, onsets), lo: where, hi: where + items.length - 1 };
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

// Shared lyrics read back: {text, language, bars, times, version} (bars or
// times null where the file has none, or not one for each word; version 1:
// shared by 3.9.0 to 3.11.0, for the beats of then), or null.
export function sharedLyricsFrom(v) {
  if (!v || typeof v !== "object" || typeof v.text !== "string") return null;
  const made = makeLyrics(v.text);
  if (!made) return null;
  const list = (a) => (Array.isArray(a) && a.length === made.words.length ? a.map((x) => (x === null || x === undefined || x === "" || !Number.isFinite(+x) ? null : +x)) : null);
  return { text: v.text, language: typeof v.language === "string" ? v.language : "", bars: list(v.bars), times: list(v.times), version: +v.version >= 2 ? +v.version : 1 };
}

// Shared lyrics on the song's grid: their bars `bars` bars on (the import's
// own offset and its arrows), then `beats` beats of the chords, at the
// times of the song's bars; their times as they are when either has no bars.
// 3.12.0: those shared by 3.9.0 to 3.11.0 on the beats they were shown on
// then (keepBeats()).
export function pasteLyrics(shared, grid, { bars = 0, beats = 0 } = {}) {
  if (!shared) return null;
  let times = null;
  if (shared.bars && grid && grid.bars.length) times = shared.bars.map((p) => (p === null ? null : Math.max(0, barPositionTime(grid, shiftSlots(grid, p + bars, beats)))));
  else if (shared.times) times = shared.times;
  const made = makeLyrics(shared.text, { times, language: shared.language });
  if (!made || +shared.version >= 2 || !grid || !grid.bars.length) return made;
  OLD.add(made);
  return keepBeats(made, grid);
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
// keep (by word, NaN where free; 3.10.0 to 3.11.0: the words placed by hand,
// for Realign), the others placed in order around them; heard: pass 1 as a
// run before left it
// on the same voice in the same language ({heard, windows}), not heard
// again; refine: pass 2; expand (3.13.0): the lines the song sings that the
// text lacks added to it first (missingLines(); not with times fixed);
// onStep({pass, k, of, from, to}) before each window Whisper takes; signal:
// an AbortSignal (an AbortError at the next window). -> {lyrics (those the
// times are for: the text with the lines added, or the same), added (the
// lines added: [{line, how: "near" | "far"}], their indices in lyrics),
// language, final (by word), p1, p2 (null without pass 2), how,
// known, heard ({heard, windows}: for a run after), windows2, refineError,
// times (s: pass1, pass2, total), matched}.
export async function alignLyrics({ lyrics, voice, engine, duration, language = "", fixed = null, heard: earlier = null, refine = true, expand = true, onStep = () => {}, signal = null }) {
  const t0 = now();
  const times = {};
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
  const heardKeyed = heard.map((h) => ({ ...h, key: wordKey(h.text) })).filter((h) => h.key);
  // The lines the song sings that the text lacks, added (3.13.0).
  let added = [];
  if (expand && !(fixed && fixed.some(Number.isFinite))) {
    const plan = missingLines(
      lyrics.lines.map((l) => l.words.map((w) => w.key).filter(Boolean)),
      heardKeyed.map((h) => h.key),
    );
    if (plan.added) {
      lyrics = makeLyrics(textWith(lyrics, plan.order), { language: lyrics.language });
      added = plan.order.map((o, line) => ({ line, how: o.copy })).filter((x) => x.how);
    }
  }
  const words = lyrics.words;
  const keyed = [];
  words.forEach((w, i) => {
    if (w.key) keyed.push(i);
  });
  const keys = keyed.map((i) => words[i].key);
  const lineOf = keyed.map((i) => words[i].line);
  const { anchors, weak, pairs } = alignWords(keys, heardKeyed.map((h) => h.key));

  // The times kept (fixed) where they are (as if heard there), the words
  // heard out of order with them not trusted.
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
  // A line split by a long silence: its few words on one side of it with the
  // rest of the line (3.12.1), the first after it where the voice comes in.
  const entries = voice.entries || (voice.entries = voiceEntries(act));
  const split = splitLines(keptTime, lineOf, act, entries, { keep });
  // The first word of a line placed before the voice comes in again after
  // a pause (in the note held at the end of the line before): where it
  // comes in (3.10.0), not moved to an attack after.
  const entered = lineEntries(keptTime, lineOf, entries, { keep });
  const stay = Uint8Array.from(keptTime, (_, q) => ((keep && keep[q]) || entered[q] || split[q] === 2 ? 1 : 0));
  const onVoice = snapToAttacks(keptTime, attacks, { keep: stay });
  // A word left where Whisper heard it (no attack moved it): a little later,
  // where the voice most often starts it (3.12.1; not the words read by
  // pass 2, whose times lean no way).
  const whisper = Uint8Array.from(keyed, (_, q) => (!stay[q] && !split[q] && !onVoice.moved[q] && kept.from[q] === "heard" ? 1 : 0));
  const late = afterHeard(onVoice.time, whisper);
  const final = Float64Array.from(p1);
  const how = new Array(words.length).fill("");
  keyed.forEach((i, q) => {
    final[i] = keep && keep[q] ? hold[q] : onVoice.time[q];
    how[i] = keep && keep[q] ? "hand" : kept.from[q] + (split[q] ? "+split" : "") + (entered[q] ? "+entry" : onVoice.moved[q] ? "+attack" : late[q] ? "+late" : "");
  });
  // Punctuation alone: with the word after it.
  for (const arr of [p1, p2, final]) if (arr) punctuation(words, arr);
  times.total = (now() - t0) / 1000;
  return { lyrics, added, language, final, p1, p2, how, known, heard: { heard, windows: windows1 }, windows2, refineError, times, matched: pairs.length };
}

// The text of the lyrics with the lines added (3.13.0, missingLines()'s
// order): each where it goes, after the line before it in the same stanza.
function textWith(lyrics, order) {
  const raw = lyrics.text.replace(/\r\n?/g, "\n").split("\n");
  const rawOf = [];
  raw.forEach((r, k) => {
    if (r.replace(/\s+/g, " ").trim()) rawOf.push(k);
  });
  const after = new Map(); // a line pasted (-1: before the first) -> the lines added after it
  let last = -1;
  for (const o of order) {
    if (!o.copy) {
      last = o.line;
      continue;
    }
    if (!after.has(last)) after.set(last, []);
    after.get(last).push(lyrics.lines[o.line].text);
  }
  const out = [...(after.get(-1) || [])];
  raw.forEach((r, k) => {
    out.push(r);
    const l = rawOf.indexOf(k);
    if (l >= 0 && after.has(l)) out.push(...after.get(l));
  });
  return out.join("\n");
}
