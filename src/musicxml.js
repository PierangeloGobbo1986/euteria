// The bars and chords of a song as a chord chart in MusicXML 4.0, the file
// MuseScore (and the other notation programs) open, to edit and print: one
// staff of rhythm slashes, a slash a beat (a dotted quarter in 6/8), each
// chord over the beat it starts on (the slots of src/grid.js) as a chord
// symbol the program reads, plays and transposes; the title, the tempo, the
// meter, the key signature (from the chords, src/chordnames.js), the
// sections as rehearsal marks with a double bar line before them, a new line
// every few bars and at each section (system breaks, which MuseScore keeps).
//
// The details of the chart (2.16; 3.0: in Song, the first group of File export
// and sharing, saved in the project as music.chart_credits): the title, a
// subtitle, the composer, the arranger, the lyricist and the copyright,
// written where MuseScore reads them for the frame at the top of the score:
// work-title, work-number (its subtitle, with no movement number), the
// creators and the rights (at the foot of the first page). No layout or style
// of the page is given, so MuseScore keeps its own. The details of the
// recording beside them (3.0: the performer, the album, the year) are not
// written in the chart. 3.5.0: who transcribed the song (transcriber), which
// the app writes as the subtitle ("Transcribed by: name"); the subtitle of
// before, no longer shown, is kept and written when no one is named.
//
// The chords are written as the song shows them now: in the key it is moved
// to (Key), in letters, the one way EUTERIA writes them (3.15.0,
// src/chordspell.js). A chord symbol is its root, its kind (major,
// minor-seventh, dominant…), the text of the kind and its degrees added,
// altered or left out, as MusicXML has them; MuseScore prints the text of the
// kind and then the degrees (G7b9: dominant, "7", a flat 9 added; A7#5:
// dominant, "7", the 5th raised), so the chart prints each chord as the app
// shows it (before 3.15.0 the kind had a text of its own, A7#5 printed A+7).
// A chord MuseScore would print otherwise from its kind (Cm(maj9),
// Cdim(maj7), C7alt) or a suffix EUTERIA cannot read (a word of one's own)
// goes as the kind "other" with its text, which MuseScore prints as it is;
// N.C. and the other words (x2, Coda) as words over the staff. A bar with
// only % repeats the chords of the bar before it.
//
// The chart made compact (3.6.0, chartPlan(): what the app asks for; by
// default every bar is written, as before):
// - trim: the bars before the first chord (or the first section, when that
//   comes before it) and after the last one (or the last section) go;
// - the pickup: the one bar with chords before the first section, that
//   section starting right after it, is written from its first chord on, a
//   measure outside the count of the bars (implicit), as a band starting on
//   the 2nd or the 4th beat has it; 3.20.0: not the lead bar (bar 0, the
//   beats before the first bar line), written as a whole bar when it has
//   chords (3.20.1: or words; rests on the beats the song does not have, its
//   chords and words on their beats, the last of the bar), and left out with
//   the bars before the first chord when not;
// - repeats (3.8.0, foldOptions(): inside a section, so that the chart reads
//   straight through, and only where that saves a line): 3.18.0, the cell of
//   the section, the shortest run of bars it repeats from its start (3.19.0:
//   4 at least, or 2 or 3 where the repeat of the 4 does not fit on a line
//   with the words under it; 3.18.0: 2 at least), the same chords each time,
//   written once between repeat signs and the times it is played said over
//   its end ("x3" up to "x12"; more, and the cell is twice as long), the bars
//   left at the end after it (before 3.18.0 a block of 4 bars or more, 2 to 4
//   times); first and second endings when
//   only the end of the second time differs; the end of a section of 4 bars
//   or more alike (a chord held), half of them played twice. Each section is
//   written in the way that takes the fewest lines, as it is when that takes
//   as many (chartXml()). 3.16.0: sections
//   of one kind alike one after the other (Verse 1 and Verse 2: the same
//   bars, chords on the same beats; two of them may differ in their last bar
//   or two), 2 to 4 of them, written once between repeat signs as one
//   ("Verse 1-2" over them, the words of each one under the other), where
//   that takes fewer lines than each written in its own way (joinable());
// - the lines (3.8.0, src/chartfit.js): each section starts a line, and no
//   line is wider than MuseScore 4 makes its own (else MuseScore moves the
//   last measure to a line of its own, stretched across the page); spread
//   (Optimize): each section over the fewest lines of up to one more than the
//   bars per line asked, 4 bars at least where they fit, as even as can be, a
//   section shorter than 4 bars on the line before it (3.18.0: not with a
//   section whose repeat fits on one line, which keeps it); 3.19.0: the
//   repeat of a cell on lines of its own, one bar left after it at the end of
//   its last line, more on the next; an intro of one bar in front of the
//   first line when that opens with a repeat, of more bars on a line of its
//   own; 3.19.1: sections with the same music (the same bars) go to a new
//   line at the same points, the cut that fits all of them; else the bars
//   per line asked on each line.
// The measures are then numbered from 1 (the pickup 0).
//
// The words of the song (the lyrics, 3.8.0; the test page of lab/ before it),
// when given: each word under the slash of the beat it starts on (the words of
// one beat together). A repeat has the words of each time one line under the
// other (1. and 2., as a songbook has the verses; 3.18.0: only the times with
// words), or one line when they are the same (a chorus). MuseScore spaces the
// notes for the words: the lines are cut with their width (src/chartfit.js).

import { fitLines, runLines, fitsLine, lineSpaces, headerSpaces } from "./chartfit.js";
import { beatsPerBar, slotBeats, chordWords, barNumber, barShape, barPart, allParts, shaped, leadBeats, leadFrom } from "./grid.js";
import { chordView, estimateKey, parseChord } from "./chordnames.js";
import { readSuffix, spellParts, spellSuffix, xmlParts } from "./chordspell.js";
import { sectionTitles } from "./sections.js";

const DIVISIONS = 12; // per quarter note: eighths, sixteenths and thirds fit
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
// The key signature of each major key, by its tonic (the keys written with
// flats as src/chordnames.js writes them: Gb, not F#).
const FIFTHS = [0, -5, 2, -3, 4, -1, -6, 1, -4, 3, -2, 5];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ----- the details of the chart ---------------------------------------------------------------

// 3.7.0: the instructions for whoever plays (a capo, a tuning), in place of
// the arranger, the lyricist and the copyright, which Song no longer shows
// (kept in the projects that have them, no longer written in the chart).
export const CREDIT_FIELDS = ["title", "subtitle", "composer", "arranger", "lyricist", "copyright", "transcriber", "instructions"];
export const INSTRUCTIONS_MAX = 60; // characters: one line at the left of the header
// Which recording the song is (3.0: saved as music.recording, read from the
// tags of its audio file, src/tags.js).
export const RECORDING_FIELDS = ["performer", "album", "year"];
// Every detail of a song, as Song shows them.
export const DETAIL_FIELDS = [...CREDIT_FIELDS, ...RECORDING_FIELDS];
export const CREDIT_MAX = 120; // characters of each

// One detail as it may be: one line, at most CREDIT_MAX characters; null if none.
// `k`: which detail (the instructions: INSTRUCTIONS_MAX characters).
export function creditOf(value, k = "") {
  const max = k === "instructions" ? INSTRUCTIONS_MAX : CREDIT_MAX;
  const text = typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max).trim() : "";
  return text || null;
}

// The details as kept with a song: every field, null where none is given
// (the title: the song's name).
export function readCredits(value) {
  const v = value && typeof value === "object" ? value : {};
  return Object.fromEntries(DETAIL_FIELDS.map((k) => [k, creditOf(v[k], k)]));
}

// Whether two sets of details say the same.
export const sameCredits = (a, b) => DETAIL_FIELDS.every((k) => ((a && a[k]) || null) === ((b && b[k]) || null));

// ----- the chords ---------------------------------------------------------------------------

// What a chord's suffix says, as MusicXML writes it (3.15.0,
// src/chordspell.js xmlParts()): {kind, text, degrees: [{value, alter,
// type}]}, or null when it goes as its text (the kind "other").
export function chordKind(suffix) {
  const p = readSuffix(suffix);
  return p ? xmlParts(p) : null;
}

// The flats and sharps of a chord's text as letters (MuseScore prints b and # as ♭ and ♯).
const ascii = (text) => text.replace(/♭/g, "b").replace(/♯/g, "#");

// A note as MusicXML spells it: its letter and its sharps or flats.
function step(n) {
  return { step: LETTERS[n.letter], alter: n.acc };
}

// A word of a chord text as an element of the chart: {harmony (XML)} for a
// chord, {words} for anything else (N.C., x2, Coda).
export function chartWord(word) {
  const chord = parseChord(word);
  if (!chord) return { words: word };
  const root = step(chord.root);
  let x = `<harmony print-frame="no"><root><root-step>${root.step}</root-step>${root.alter ? `<root-alter>${root.alter}</root-alter>` : ""}</root>`;
  const parts = readSuffix(chord.suffix);
  const k = parts ? xmlParts(parts) : null;
  if (k) x += `<kind text="${esc(k.text)}">${k.kind}</kind>`;
  else x += `<kind text="${esc(ascii(parts ? spellParts(parts) : chord.suffix))}">other</kind>`;
  if (chord.bass) {
    const b = step(chord.bass);
    x += `<bass><bass-step>${b.step}</bass-step>${b.alter ? `<bass-alter>${b.alter}</bass-alter>` : ""}</bass>`;
  }
  if (k) {
    for (const d of k.degrees) {
      x += `<degree><degree-value>${d.value}</degree-value><degree-alter>${d.alter}</degree-alter><degree-type>${d.type}</degree-type></degree>`;
    }
  }
  return { harmony: `${x}</harmony>` };
}

// A chord as MuseScore shows it over the chart (its root, flat or sharp, the
// chord written the one way, its bass): to know its width (src/chartfit.js).
function chordShown(word) {
  const chord = parseChord(word);
  if (!chord) return null;
  const name = (n) => {
    const { step: letter, alter } = step(n);
    return letter + (alter < 0 ? "\u266d".repeat(-alter) : "\u266f".repeat(Math.max(0, alter)));
  };
  return name(chord.root) + spellSuffix(chord.suffix) + (chord.bass ? `/${name(chord.bass)}` : "");
}

// ----- the chart ----------------------------------------------------------------------------

// A slash of `dur` divisions: its type and dot. On the middle line, a B as
// the key signature has it (3.6.0: B flat in a key with flats, so that no
// natural sign shows on the slashes).
const SLASH_TYPES = { 3: ["16th", false], 6: ["eighth", false], 9: ["eighth", true], 12: ["quarter", false], 18: ["quarter", true], 24: ["half", false], 36: ["half", true] };

function slash(dur, fermata = false, flat = false, lyrics = "") {
  const [type, dot] = SLASH_TYPES[dur];
  return `<note><pitch><step>B</step>${flat ? "<alter>-1</alter>" : ""}<octave>4</octave></pitch><duration>${dur}</duration><voice>1</voice><type>${type}</type>${dot ? "<dot/>" : ""}<stem>none</stem><notehead>slash</notehead>${fermata ? '<notations><fermata type="upright"/></notations>' : ""}${lyrics}</note>`;
}

// A rest of `dur` divisions (3.20.1: a beat the lead bar does not have).
function rest(dur) {
  const [type, dot] = SLASH_TYPES[dur];
  return `<note><rest/><duration>${dur}</duration><voice>1</voice><type>${type}</type>${dot ? "<dot/>" : ""}</note>`;
}

// The words of a bar (lyrics: Map bar -> Map slot -> text), in the order of
// its beats, as they are compared: the same words sung, whatever the beat
// each starts on (two choruses sung alike are one).
function sungKey(lyrics, i) {
  const beats = lyrics && lyrics.get(i);
  if (!beats || !beats.size) return "";
  return [...beats.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, t]) => t)
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// How bar i of a grid is written (3.4.0, a grid in parts): {meter, beats,
// beatType, beatDiv (a beat in divisions), starts (its slots, in divisions),
// barDiv, fermata (a bar longer than its meter: a stop, held), bpm, part}.
// A bar shorter than its meter is written with as many beats as it has (2/4
// for two beats of a 4/4); the lead bar (3.20.0, src/grid.js leadBeats())
// whole, in its meter, its chords on their slots from its first beat.
function barWriting(grid, i) {
  const parts = shaped(grid);
  const shape = parts ? barShape(grid, i) : { meter: grid.meter || "4/4", bpm: grid.bpm, irregular: null, beats: beatsPerBar(grid.meter || "4/4") };
  const meter = shape.meter;
  const eighths = meter === "6/8";
  const beatDiv = eighths ? DIVISIONS / 2 : DIVISIONS;
  let beats = beatsPerBar(meter);
  if (shape.irregular === "short" && !(i === 0 && leadBeats(grid))) beats = Math.max(1, Math.min(beats - 1, Math.round(shape.beats)));
  const starts = slotBeats(meter)
    .filter((b) => b < beats)
    .map((b) => b * beatDiv);
  return { meter, beats, beatType: eighths ? 8 : 4, beatDiv, starts, barDiv: beats * beatDiv, fermata: shape.irregular === "long", bpm: shape.bpm, part: parts ? barPart(grid, i) : 0 };
}

const words = (text, offset = 0) =>
  `<direction placement="above"><direction-type><words>${esc(text)}</words></direction-type>${offset ? `<offset>${offset}</offset>` : ""}</direction>`;

// A part of a grid starting at another tempo (3.4.0) has its tempo written
// where it starts only when that tempo is 8% or more from the one written
// last (3.7.0): the small swings of a live recording are not written, a real
// change is (with 120 written: under 111 or over 129).
export const TEMPO_STEP = 0.08;

// Whether bar writing `w` (barWriting) writes the tempo of its part: the first
// bar of a part after one of `part`, `tempo` the tempo written last (rounded).
// parts: allParts(grid).
function tempoChange(parts, w, part, tempo) {
  return w.part !== part && !!parts[w.part] && Math.abs(Math.round(parts[w.part].bpm) - tempo) >= TEMPO_STEP * tempo;
}

// The tempo mark: the beat (a dotted quarter in 6/8, where the grid counts
// eighths) and how many a minute.
function tempoMark(bpm, meter) {
  if (!(bpm > 0)) return "";
  const r1 = (v) => Math.round(v * 10) / 10;
  if (meter === "6/8") {
    const per = r1(bpm / 3);
    return `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><beat-unit-dot/><per-minute>${per}</per-minute></metronome></direction-type><sound tempo="${r1(bpm / 2)}"/></direction>`;
  }
  return `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${r1(bpm)}</per-minute></metronome></direction-type><sound tempo="${r1(bpm)}"/></direction>`;
}

// The key signature from the chords, in the key of now.
function keySignature(texts, shift) {
  const key = estimateKey(texts);
  if (!key) return { fifths: 0, mode: "major" };
  const tonic = (((key.pc + shift) % 12) + 12) % 12;
  return { fifths: FIFTHS[(tonic + (key.minor ? 3 : 0)) % 12], mode: key.minor ? "minor" : "major" };
}

// The bar's slots as written in the chart: a bar with % alone takes the
// chords of the one before it.
function barSlots(grid, i, before) {
  const slots = grid.chords.get(i);
  if (slots && slots[0] && slots[0].trim() === "%" && !slots.slice(1).some(Boolean)) return before;
  return slots || null;
}

// ----- the plan of the chart (3.6.0) --------------------------------------------------------

const hasChord = (slots) => !!slots && slots.some((t) => t && t.trim());
const span = (lo, hi) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, k) => lo + k);

// The ways a section can be written (3.8.0): [as it is, ...], each a list of
// runs {at (the first bar, from 0), p (its bars), k (times played; 1: written
// as it is), t (the bars of its endings, 0 none)}. Repeats only inside the
// section, so that the chart reads straight through:
// - its cell (3.18.0): the shortest run of bars, CELL_LEAST at least (3.19.0:
//   4; 3.18.0: 2), the section repeats from its start, the same chords on the same beats (the
//   meter, the tempo) each time, written once and played as many times,
//   MAX_TIMES at most (else a longer cell: twice as long, half the times);
//   the bars left at the end, fewer than the cell, after it. A run of one
//   bar alike (a chord held bar after bar) is no cell (the end of the
//   section below). Before 3.18.0: a block of 4 bars or more, 2 to 4 times,
//   the rest half a block at most (a song going round two bars was written
//   in blocks of four, its last two bars outside, its lines cut 3 + 1);
// - a cell played twice whose second time ends otherwise, in its last bar
//   or two (FOLD_LEAST - 1 bars the same at least): first and second
//   endings, the rest after them half the cell at most (as before 3.18.0);
// - the end of the section, CLOSING_LEAST bars or more alike (a chord held):
//   half of them written, played twice; after a cell too;
// - 3.19.0: in a section with a cell of CELL_LEAST bars, the cell of
//   SMALL_CELL bars or more too (2 or 3), marked small: chartXml() takes it
//   only where the repeat of the other, the words under it, does not fit on
//   a line (a verse going round two bars, four verses of words under it).
// Never in a section without chords. chartXml() keeps a way only where it
// saves a line.
export const CELL_LEAST = 4; // 3.19.0 (3.18.0: 2)
export const SMALL_CELL = 2;
export const MAX_TIMES = 12;
export const FOLD_LEAST = 4;
export const CLOSING_LEAST = 4;
function foldOptions(sigs, chorded) {
  const L = sigs.length;
  const ways = [[{ at: 0, p: L, k: 1, t: 0 }]];
  if (!chorded.some(Boolean)) return ways;
  // The bars alike at the end of the section, from bar `from` on.
  const closing = (from) => {
    let r = 1;
    while (L - 1 - r >= from && sigs[L - 1 - r] === sigs[L - 1]) r++;
    if (r < CLOSING_LEAST || !chorded.slice(L - r).some(Boolean)) return null;
    const half = Math.floor(r / 2);
    const start = L - 2 * half;
    const before = start > from ? [{ at: from, p: start - from, k: 1, t: 0 }] : [];
    return [...before, { at: start, p: half, k: 2, t: 0 }];
  };
  // The cell of the section: the shortest run of `least` bars or more it
  // repeats from its start; null if none.
  const cellOf = (least) => {
    let block = null;
    for (let p = least; 2 * p <= L && !block; p++) {
      if (span(1, p - 1).every((d) => sigs[d] === sigs[0])) continue; // one bar alike: a chord held
      const k = Math.floor(L / p); // the rest, fewer bars than the cell
      const rest = L - k * p;
      const alike = (q) => span(0, p - 1).every((d) => sigs[q * p + d] === sigs[d]);
      if (k <= MAX_TIMES && span(1, k - 1).every(alike)) block = { p, k, t: 0, rest };
      else if (k === 2 && rest <= p / 2) {
        for (const t of [1, 2]) {
          if (p - t >= FOLD_LEAST - 1 && span(0, p - t - 1).every((d) => sigs[p + d] === sigs[d])) {
            block = { p, k: 2, t, rest };
            break;
          }
        }
      }
    }
    return block;
  };
  const big = cellOf(CELL_LEAST);
  const small = big ? cellOf(SMALL_CELL) : null;
  for (const block of [big, small && small.p < CELL_LEAST ? small : null]) {
    if (!block) continue;
    const run = { at: 0, p: block.p, k: block.k, t: block.t, ...(block === big ? {} : { small: true }) };
    const after = block.k * block.p;
    if (!block.rest) ways.push([run]);
    else {
      ways.push([run, { at: after, p: block.rest, k: 1, t: 0 }]);
      const end = closing(after);
      if (end) ways.push([run, ...end]);
    }
  }
  const end = closing(0);
  if (end) ways.push(end);
  return ways;
}

// The measures of the chart, in order: [{i (the bar), from (the slot it
// starts at: 0 but in a pickup), pickup, mark (a rehearsal mark), group (the
// section or stretch it belongs to, for the lines), repeatStart, repeatEnd
// (how many times: 0 none), times (said over it: 3 and more), ending ({n,
// start, stop: "stop" or "discontinue"}), sectionStart (a section starts at
// it), passes (the bars it stands for, one a time it is played: [i] when
// played once; a second ending [null, i]), fold (the repeat it belongs to,
// the same for all its measures; null none)}]; plan.ways: for each section
// (group), how many repeats each way of writing it has (foldOptions()).
// Options: compact (trim and the pickup), repeats, ways (Map section -> the
// way chosen; by default each section as it is).
export const MAX_LINES = 4; // sections alike one after the other written once, at most (3.16.0; before 3.18.0 the times of any repeat)
export function chartPlan(grid, { compact = false, repeats = false, ways: chosen = null, joins = null, sung = false } = {}) {
  const n = grid.bars.length;
  const chords = [];
  let before = null;
  for (let i = 0; i < n; i++) {
    chords.push(barSlots(grid, i, before));
    before = chords[i];
  }
  // 3.20.0: the lead bar (src/grid.js leadBeats()) without chords left out,
  // compact or not (a section starting there starts on the bar after it);
  // 3.20.1: kept when it has words (sung: a singer coming in before bar 1).
  const lead = n > 1 && leadBeats(grid) > 0 && (hasChord(chords[0]) || sung);
  const from = n > 1 && leadBeats(grid) && !lead ? 1 : 0;
  const titles = sectionTitles(grid.sections || []);
  const sections = (grid.sections || [])
    .map((s, k) => ({ lo: Math.max(from, s.lo), hi: Math.min(n - 1, s.hi), title: titles[k], name: s.label ? `label:${String(s.label).toLowerCase()}` : `kind:${s.kind}` }))
    .filter((s) => s.lo <= s.hi)
    .sort((a, b) => a.lo - b.lo);
  let first = from;
  let last = n - 1;
  let pickup = null;
  if (compact) {
    const withChords = span(0, n - 1).filter((i) => hasChord(chords[i]));
    const fc = withChords.length ? withChords[0] : Infinity;
    const fs = sections.length ? sections[0].lo : Infinity;
    if (Number.isFinite(Math.min(fc, fs))) {
      first = Math.min(fc, fs);
      last = Math.max(withChords.length ? withChords[withChords.length - 1] : -1, ...sections.map((s) => s.hi));
    }
    if (lead) first = 0; // 3.20.1: the lead bar with words, without a chord
    // (3.20.0: not the lead bar, written whole: src/grid.js leadBeats())
    if (sections.length && fc === first && fc === fs - 1 && !(fc === 0 && leadBeats(grid))) {
      pickup = { i: fc, from: Math.max(0, chords[fc].findIndex((t) => t && t.trim())) };
      first = fc + 1;
    }
  }
  // The sections and the stretches between them (none named).
  const blocks = [];
  for (let i = first; i <= last; ) {
    const s = sections.find((x) => x.lo === i);
    const next = sections.find((x) => x.lo > i);
    const hi = Math.min(last, s ? s.hi : Infinity, next ? next.lo - 1 : Infinity);
    blocks.push({ lo: i, hi, title: s ? s.title : null, name: s ? s.name : "" });
    i = hi + 1;
  }
  // The tempo each bar is played at as the chart says it (3.7.0: changes of
  // TEMPO_STEP or more, as chartXml() writes them): sections at two tempos are
  // never one repeat, so that no real change of tempo is folded away.
  const eras = new Map();
  {
    const parts = allParts(grid);
    let era = 0;
    let tempo = null;
    let part = -1;
    for (let i = pickup ? pickup.i : first; i <= last; i++) {
      const w = barWriting(grid, i);
      if (tempo === null) tempo = Math.round(w.part ? w.bpm : grid.bpm);
      else if (tempoChange(parts, w, part, tempo)) {
        era++;
        tempo = Math.round(parts[w.part].bpm);
      }
      part = w.part;
      eras.set(i, era);
    }
  }
  const sig = (i) => {
    const w = barWriting(grid, i);
    return JSON.stringify([w.beats, w.beatType, w.fermata, eras.get(i), (chords[i] || []).map((t) => (t || "").trim())]);
  };
  const sigs = blocks.map((b) => span(b.lo, b.hi).map(sig));
  const chorded = blocks.map((b) => span(b.lo, b.hi).map((i) => hasChord(chords[i])));
  // 3.16.0: the sections alike one after the other that may be written once
  // (joinable()); those of `joins` (the index of the first) so, the others
  // they take in left out.
  const joinable = repeats ? joinableSections(blocks, sigs, chorded) : [];
  for (const c of joinable) {
    if (!joins || !joins.has(c.q)) continue;
    blocks[c.q] = { ...blocks[c.q], join: c, title: joinTitle(span(c.q, c.q + c.k - 1).map((q) => blocks[q].title)) };
    for (const q of span(c.q + 1, c.q + c.k - 1)) blocks[q] = { ...blocks[q], absorbed: true };
  }
  const ways = blocks.map((b, q) =>
    b.join ? [[{ at: 0, p: sigs[q].length, k: b.join.k, t: b.join.t }]] : repeats ? foldOptions(sigs[q], chorded[q]) : [[{ at: 0, p: b.hi - b.lo + 1, k: 1, t: 0 }]],
  );

  const plan = [];
  if (pickup) plan.push({ i: pickup.i, from: pickup.from, pickup: true, group: -1, passes: [pickup.i], fold: null });
  let folds = 0;
  const put = (i, block, more = {}) => {
    const b = blocks[block];
    // sig: what the bar writes (3.19.1: sections with the same music take
    // the same lines, src/chartfit.js).
    plan.push({ i, from: 0, group: block, sectionStart: i === b.lo && b.name !== "", passes: [i], fold: null, sig: sig(i), ...more });
  };
  blocks.forEach((b, q) => {
    if (b.absorbed) return; // written with the section before it (3.16.0)
    // Each section (or stretch) in the way chosen: its runs, each played once
    // or between repeat signs.
    const runs = b.join ? ways[q][0] : ways[q][Math.min(ways[q].length - 1, (chosen && chosen.get(q)) || 0)];
    for (const r of runs) {
      const lo = b.lo + r.at;
      const at = plan.length;
      const fold = r.k >= 2 ? folds++ : null;
      for (const i of span(lo, lo + r.p - 1)) {
        const d = i - lo;
        const passes = r.k < 2 ? [i] : r.t ? (d < r.p - r.t ? [i, i + r.p] : [i]) : span(0, r.k - 1).map((q) => lo + q * r.p + d);
        put(i, q, { passes, fold, ...(i === b.lo && b.title ? { mark: b.title } : {}) });
      }
      if (r.k < 2) continue;
      plan[at].repeatStart = true;
      if (!r.t) {
        Object.assign(plan[plan.length - 1], { repeatEnd: r.k, times: r.k > 2 ? r.k : 0 });
        continue;
      }
      plan[plan.length - r.t].ending = { n: 1, start: true };
      const end1 = plan[plan.length - 1];
      end1.ending = { ...(end1.ending || { n: 1 }), stop: "stop" };
      end1.repeatEnd = 2;
      const tail = span(lo + 2 * r.p - r.t, lo + 2 * r.p - 1);
      tail.forEach((i, k) => put(i, q, { passes: [null, i], fold, ending: { n: 2, start: k === 0, stop: k === tail.length - 1 ? "discontinue" : null } }));
    }
  });
  plan.ways = ways.map((list, q) => (blocks[q].join || blocks[q].absorbed ? [] : list.map((runs) => runs.filter((r) => r.k >= 2).length)));
  // The ways with a small cell (3.19.0, foldOptions()).
  plan.small = ways.map((list, q) => (blocks[q].join || blocks[q].absorbed ? [] : list.map((runs) => runs.some((r) => r.small))));
  plan.joinable = joinable;
  return plan;
}

// The sections alike one after the other (3.16.0): runs of 2 to MAX_LINES
// sections of one kind (or one name of one's own), each right after the one
// before, with chords, the same bars (signatures: chords on the same beats,
// meter, tempo): [{q (the first), k (how many), t (0)}]; two whose last bar
// or two differ (the rest the same, FOLD_LEAST - 1 bars at least): {q, k: 2,
// t (the bars of their endings)}.
function joinableSections(blocks, sigs, chorded) {
  const out = [];
  const same = (a, b, n) => span(0, n - 1).every((d) => sigs[a][d] === sigs[b][d]);
  for (let q = 0; q < blocks.length - 1; ) {
    const b = blocks[q];
    const p = sigs[q].length;
    const like = (r) => r < blocks.length && blocks[r].name === b.name && sigs[r].length === p;
    if (!b.name || !chorded[q].some(Boolean)) {
      q++;
      continue;
    }
    let k = 1;
    while (k < MAX_LINES && like(q + k) && same(q, q + k, p)) k++;
    if (k >= 2) {
      out.push({ q, k, t: 0 });
      q += k;
      continue;
    }
    const t = like(q + 1) ? [1, 2].find((n) => p - n >= FOLD_LEAST - 1 && same(q, q + 1, p - n)) : undefined;
    if (t) {
      out.push({ q, k: 2, t });
      q += 2;
      continue;
    }
    q++;
  }
  return out;
}

// The title over sections written once (3.16.0): Verse 1 and Verse 2 as
// "Verse 1-2", A1 and A2 as "A1-2"; else their titles one after the other.
function joinTitle(titles) {
  const m = titles.map((t) => /^(.*?)(\d+)$/.exec(t || ""));
  if (m.every((x) => x && x[1] === m[0][1])) return `${m[0][1]}${m[0][2]}-${m[m.length - 1][2]}`;
  return titles.filter(Boolean).join(" / ");
}

// The words of the chart (3.8.0): for each measure of the plan, the <lyric>
// elements of each slash written (notes[k][n], n from the measure's first
// slash written), and their texts (words[k][n][line]). A measure played once
// has its words on line 1; a repeat has those of each time on lines 1, 2…
// ("1.", "2." before its first word in each), or on line 1 when it is sung
// the same each time (a chorus: each section of a repeat on its own). 3.18.0:
// only the times with words take a line, each with its number (the first two
// times played without words: "3." on line 1; MuseScore left their lines
// empty under the staff). The words of a beat past the slashes of its
// measure (a bar shorter than its meter) go under its last slash.
function lyricsOf(plan, lyrics, grid) {
  const differ = new Set(); // fold:group (a section of a repeat) sung with other words
  for (const m of plan) {
    const bars = m.passes.filter((b) => b != null); // not the endings: each its own
    if (m.fold == null || bars.length < 2) continue;
    const key = sungKey(lyrics, bars[0]);
    if (bars.some((b) => sungKey(lyrics, b) !== key)) differ.add(`${m.fold}:${m.group}`);
  }
  const numbered = new Set(); // fold:group:line already numbered
  // The times of each repeat sung with other words that have words (3.18.0).
  const sungTimes = new Map(); // fold:group -> [the times, in order]
  for (const m of plan) {
    const key = `${m.fold}:${m.group}`;
    if (m.fold == null || !differ.has(key)) continue;
    const times = new Set(sungTimes.get(key) || []);
    m.passes.forEach((bar, r) => {
      const beats = bar == null ? null : lyrics.get(bar);
      if (beats && [...beats.values()].some(Boolean)) times.add(r);
    });
    sungTimes.set(key, [...times].sort((a, b) => a - b));
  }
  // The line of the words of time r of a measure.
  const lineOf = (m, r) => {
    const times = sungTimes.get(`${m.fold}:${m.group}`);
    return times ? Math.max(0, times.indexOf(r)) : r;
  };
  const notes = [];
  const words = [];
  for (const m of plan) {
    const w = barWriting(grid, m.i);
    const count = Math.max(1, w.starts.length - Math.min(m.from || 0, w.starts.length - 1));
    const texts = Array.from({ length: count }, () => []); // [note][line] -> text
    // A second ending: under the second time's line when the times are sung
    // with other words, on the one line otherwise.
    const lines = m.passes.length > 1 && differ.has(`${m.fold}:${m.group}`) ? m.passes : [m.passes.find((b) => b != null)];
    lines.forEach((bar, r) => {
      const beats = bar == null ? null : lyrics.get(bar);
      if (!beats) return;
      for (const [slot, text] of [...beats.entries()].sort((a, b) => a[0] - b[0])) {
        if (!text) continue;
        const n = Math.max(0, Math.min(count - 1, slot - (m.from || 0)));
        let t = text;
        const tag = `${m.fold}:${m.group}:${r}`;
        if (lines.length > 1 && !numbered.has(tag)) {
          numbered.add(tag);
          t = `${r + 1}. ${t}`;
        }
        const line = lineOf(m, r);
        texts[n][line] = texts[n][line] ? `${texts[n][line]} ${t}` : t;
      }
    });
    words.push(texts);
    notes.push(
      texts.map((byLine) =>
        byLine
          .map((t, r) => (t ? `<lyric number="${r + 1}" placement="below"><syllabic>single</syllabic><text>${esc(t)}</text></lyric>` : ""))
          .join(""),
      ),
    );
  }
  return { notes, words };
}

// The chart of a song: {title, grid (src/grid.js), shift (semitones: the key
// of now), barsPerLine, software (who wrote it), and the details: subtitle,
// composer, arranger, lyricist, copyright; 3.6.0: compact (trim and the
// pickup), repeats, optimize (the lines); 3.7.0: instructions, written where
// MuseScore puts the lyricist (over the first line, at the left: "Capo 6"),
// in its place; 3.8: lyrics, the words of the song (Map bar -> Map slot ->
// text: the words of each beat)} -> the text of a .musicxml file.
export function chartXml({ title = "", subtitle = "", composer = "", arranger = "", lyricist = "", copyright = "", instructions = "", grid, shift = 0, barsPerLine = 4, compact = false, repeats = false, optimize = false, software = "EUTERIA Web", date = new Date(), lyrics = null }) {
  const parts = allParts(grid);
  const texts = [];
  for (const slots of grid.chords.values()) for (const t of slots) if (t) texts.push(t);
  const view = chordView(texts, shift, { letters: true });
  const key = keySignature(texts, shift);
  const lines = Math.max(1, Math.round(+barsPerLine) || 4);
  // 3.8.0: the measures of a line at most, one more than asked when spread
  // (Optimize), and none wider than MuseScore's line (src/chartfit.js).
  const cap = optimize ? lines + 1 : lines;
  const spread = { even: !!optimize };
  const resolved = new Map();
  let before = null;
  for (let i = 0; i < grid.bars.length; i++) {
    before = barSlots(grid, i, before);
    resolved.set(i, before);
  }
  // 3.20.1: words in the lead bar (a singer coming in before bar 1) keep it
  // in the chart (chartPlan()); the beats it does not have, rests.
  const leadSung = !!(lyrics && leadBeats(grid) && lyrics.get(0) && [...lyrics.get(0).values()].some(Boolean));
  const gone = leadFrom(grid);
  // The measures of a plan: [the <measure> tag, what is in it] (where the
  // lines start comes after), and what each takes on a line in MuseScore.
  const write = (plan) => {
    const sung = lyrics ? lyricsOf(plan, lyrics, grid) : null;
    const measures = [];
    const widths = [];
    let written = null; // the time signature written last
    let tempo = null; // the tempo written last, and its part
    let part = -1;
    let number = 0;
    plan.forEach((m, k) => {
      const i = m.i;
      const w = barWriting(grid, i);
      const { starts, barDiv } = w;
      const next = plan[k + 1];
      let x = "";
      // What the measure takes on a line in MuseScore (src/chartfit.js).
      const room = { notes: [], time: null, bar: "", repeatStart: !!m.repeatStart, repeatEnd: !!m.repeatEnd };
      const from = Math.min(m.from || 0, starts.length - 1);
      const time = `<time><beats>${w.beats}</beats><beat-type>${w.beatType}</beat-type></time>`;
      if (k === 0) {
        x += `<attributes><divisions>${DIVISIONS}</divisions><key><fifths>${key.fifths}</fifths><mode>${key.mode}</mode></key>${time}<clef><sign>G</sign><line>2</line></clef></attributes>`;
      } else if (time !== written) {
        x += `<attributes>${time}</attributes>`;
        room.time = [w.beats, w.beatType];
      }
      written = time;
      // The repeat and the ending that start here.
      if (m.repeatStart || (m.ending && m.ending.start)) {
        x += '<barline location="left">';
        if (m.repeatStart) x += '<bar-style>heavy-light</bar-style>';
        if (m.ending && m.ending.start) x += `<ending number="${m.ending.n}" type="start">${m.ending.n}.</ending>`;
        if (m.repeatStart) x += '<repeat direction="forward"/>';
        x += "</barline>";
      }
      if (k === 0) {
        x += tempoMark(w.part ? w.bpm : grid.bpm, w.meter);
        tempo = Math.round(w.part ? w.bpm : grid.bpm);
      } else if (tempoChange(parts, w, part, tempo)) {
        // A part of the grid with another tempo (3.4.0): its tempo where it
        // starts, when it is far enough from the one written last (3.7.0).
        x += tempoMark(parts[w.part].bpm, w.meter);
        tempo = Math.round(parts[w.part].bpm);
      }
      part = w.part;
      if (m.mark) x += `<direction placement="above"><direction-type><rehearsal enclosure="rectangle">${esc(m.mark)}</rehearsal></direction-type></direction>`;
      const slots = resolved.get(i);
      const said = sung ? sung.notes[k] : null; // the words under each slash
      for (let s = from; s < starts.length; s++) {
        const dur = (s + 1 < starts.length ? starts[s + 1] : barDiv) - starts[s];
        const hold = w.fermata && s === starts.length - 1;
        const lyr = said ? said[s - from] || "" : "";
        room.notes.push({ quarters: dur / DIVISIONS, words: sung ? sung.words[k][s - from] || [] : [], chord: null });
        if (m.times && s === starts.length - 1) x += words(`x${m.times}`);
        const list = slots && slots[s] ? chordWords(view.show(slots[s])) : [];
        const shown = list.map(chordShown).filter(Boolean);
        if (shown.length) room.notes[room.notes.length - 1].chord = shown.join(" ");
        if (!list.length) {
          // 3.20.1: a beat the lead bar does not have (before the song), a rest.
          x += i === 0 && s < gone && !lyr ? rest(dur) : slash(dur, hold, key.fifths < 0, lyr);
          continue;
        }
        // Several chords on one beat: one slash, the chords at their offset in it.
        const each = dur / list.length;
        list.forEach((t, j) => {
          const el = chartWord(t);
          const at = Math.round(j * each);
          if (el.harmony) x += at ? el.harmony.replace("</harmony>", `<offset>${at}</offset></harmony>`) : el.harmony;
          else x += words(el.words, at);
        });
        x += slash(dur, hold, key.fifths < 0, lyr);
      }
      // The bar line at its end: a repeat, an ending, a double bar line at the
      // end of a section, before the next (3.19.2: also before one that opens
      // with a repeat, at the end of the line before it; none at the end of a
      // repeat, its sign closes the section, nor after the pickup, which is
      // no section), the final one at the end.
      const style = k === plan.length - 1 ? "light-heavy" : m.repeatEnd ? "light-heavy" : next && next.sectionStart && !m.pickup ? "light-light" : "";
      const stop = m.ending && m.ending.stop ? `<ending number="${m.ending.n}" type="${m.ending.stop}"/>` : "";
      const back = m.repeatEnd ? `<repeat direction="backward"${m.repeatEnd > 2 ? ` times="${m.repeatEnd}"` : ""}/>` : "";
      if (style || stop || back) x += `<barline location="right">${style ? `<bar-style>${style}</bar-style>` : ""}${stop}${back}</barline>`;
      room.bar = style;
      widths.push(room);
      const label = compact ? String(m.pickup ? 0 : ++number) : barNumber(grid, i);
      measures.push([`<measure number="${esc(label)}"${m.pickup ? ' implicit="yes"' : ""}>`, x]);
    });
    return { measures, widths };
  };
  // The width of the measures a..b of a plan as a line: the first line with
  // its indent and the time signature.
  const widthOf = (plan, widths) => {
    const first = barWriting(grid, plan[0].i);
    return (a, b) => lineSpaces(widths.slice(a, b + 1), headerSpaces(key.fifths, a === 0, a === 0 ? [first.beats, first.beatType] : widths[a].time));
  };
  // The repeats (3.8.0): each section written in the way that takes the
  // fewest lines (foldOptions()), as it is when no way takes fewer, the
  // fewer repeats when two ways take as many.
  let plan = chartPlan(grid, { compact, repeats, sung: leadSung });
  // The lines the measures of section q (group) take in a plan.
  const linesOf = (p, widths, q) => {
    const at = p.map((m, k) => (m.group === q ? k : -1)).filter((k) => k >= 0);
    return at.length ? runLines(p, at[0], at[at.length - 1], cap, widthOf(p, widths), spread) : 0;
  };
  if (repeats && plan.length) {
    const chosen = new Map();
    plan.ways.forEach((reps, q) => {
      if (reps.length < 2) return;
      let best = null;
      // 3.19.0: a way with a small cell only where the repeat of the cell of
      // CELL_LEAST bars or more does not fit on one line (cap measures at
      // most, as wide as a line), the words under it.
      const plans = reps.map((r, c) => (c ? chartPlan(grid, { compact, repeats, sung: leadSung, ways: new Map([[q, c]]) }) : plan));
      const oneLine = (p) => {
        const at = p.findIndex((m) => m.group === q);
        if (at < 0 || !p[at].repeatStart) return false;
        let end = at;
        while (end + 1 < p.length && p[end + 1].group === q && p[end + 1].fold === p[at].fold) end++;
        return end - at + 1 <= cap && fitsLine(p, widthOf(p, write(p).widths), at, end);
      };
      const bigFits = reps.some((r, c) => r && !plan.small[q][c] && oneLine(plans[c]));
      reps.forEach((r, c) => {
        if (plan.small[q][c] && bigFits) return;
        const p = plans[c];
        const count = linesOf(p, write(p).widths, q);
        if (!best || count < best.count || (count === best.count && r < best.r)) best = { c, count, r };
      });
      if (best.c) chosen.set(q, best.c);
    });
    // 3.16.0: sections alike one after the other written once where the
    // chart takes fewer lines so than with each in the way chosen for it
    // (the lines of the whole chart: a short section shares a line).
    const joins = new Set();
    if (plan.joinable.length) {
      const total = (p) => fitLines(p, cap, widthOf(p, write(p).widths), spread).size;
      const apart = total(chosen.size ? chartPlan(grid, { compact, repeats, sung: leadSung, ways: chosen }) : plan);
      for (const c of plan.joinable) if (total(chartPlan(grid, { compact, repeats, sung: leadSung, ways: chosen, joins: new Set([c.q]) })) < apart) joins.add(c.q);
    }
    if (chosen.size || joins.size) plan = chartPlan(grid, { compact, repeats, sung: leadSung, ways: chosen, joins });
  }
  const { measures, widths } = write(plan);
  const breaks = plan.length ? fitLines(plan, cap, widthOf(plan, widths), spread) : new Set();
  // 3.19.2: before a section that opens with a repeat, the double bar line
  // only at the end of a line: in the middle of one (an intro of one bar in
  // front of it) the repeat sign alone, the two cannot stand at one point.
  const midLine = (k) => k + 1 < plan.length && plan[k + 1].sectionStart && plan[k + 1].repeatStart && !breaks.has(k + 1);
  const single = (x) => x.replace("<bar-style>light-light</bar-style>", "").replace('<barline location="right"></barline>', "");
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const creators = [
    ["composer", composer],
    ["arranger", arranger],
    ["lyricist", instructions || lyricist],
  ]
    .filter(([, name]) => name)
    .map(([type, name]) => `<creator type="${type}">${esc(name)}</creator>`)
    .join("");
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
    '<score-partwise version="4.0">',
    `<work>${subtitle ? `<work-number>${esc(subtitle)}</work-number>` : ""}<work-title>${esc(title)}</work-title></work>`,
    `<identification>${creators}${copyright ? `<rights>${esc(copyright)}</rights>` : ""}<encoding><software>${esc(software)}</software><encoding-date>${day}</encoding-date></encoding></identification>`,
    '<part-list><score-part id="P1"><part-name print-object="no">Chords</part-name><score-instrument id="P1-I1"><instrument-name>Piano</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>1</midi-program></midi-instrument></score-part></part-list>',
    `<part id="P1">`,
    ...measures.map(([open, x], k) => `${open}${breaks.has(k) ? '<print new-system="yes"/>' : ""}${midLine(k) ? single(x) : x}</measure>`),
    "</part>",
    "</score-partwise>",
    "",
  ].join("\n");
}
