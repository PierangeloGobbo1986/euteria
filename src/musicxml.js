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
// to (Key), in letters. A chord symbol is its root, its kind (major,
// minor-seventh, dominant…) and its degrees added, altered or left out, as
// MusicXML has them: MuseScore writes the symbol again from those, not from
// the text of the kind (G7(b9) is dominant with a flat 9 added, which
// MuseScore shows as G7♭9). A suffix that cannot be read so (7alt, a word of
// one's own) goes as the kind "other" with the suffix as its text, shown as
// typed; N.C. and the other words (x2, Coda) as words over the staff. A bar
// with only % repeats the chords of the bar before it.
//
// The chart made compact (3.6.0, chartPlan(): what the app asks for; by
// default every bar is written, as before):
// - trim: the bars before the first chord (or the first section, when that
//   comes before it) and after the last one (or the last section) go;
// - the pickup: the one bar with chords before the first section, that
//   section starting right after it, is written from its first chord on, a
//   measure outside the count of the bars (implicit), as a band starting on
//   the 2nd or the 4th beat has it;
// - repeats (3.8.0, foldOptions(): only inside a section, so that the chart
//   reads straight through, and only where that saves a line): a block of 4
//   bars or more played 2 to 4 times from the start of a section, the same
//   chords each time, written once between repeat signs ("x3", "x4" over its
//   end), with first and second endings when only the end of the second time
//   differs, the rest of the section (half a block at most) after it; the
//   end of a section of 4 bars or more alike (a chord held), half of them
//   played twice. Each section is written in the way that takes the fewest
//   lines, as it is when that takes as many (chartXml());
// - the lines (3.8.0, src/chartfit.js): each section starts a line, and no
//   line is wider than MuseScore 4 makes its own (else MuseScore moves the
//   last measure to a line of its own, stretched across the page); spread
//   (Optimize): each section over the fewest lines of up to one more than the
//   bars per line asked, 4 bars at least where they fit, as even as can be, a
//   section shorter than 4 bars on the line before it; else the bars per line
//   asked on each line.
// The measures are then numbered from 1 (the pickup 0).
//
// The words of the song (the lyrics, 3.8.0; the test page of lab/ before it),
// when given: each word under the slash of the beat it starts on (the words of
// one beat together). A repeat has the words of each time one line under the
// other (1. and 2., as a songbook has the verses), or one line when they are
// the same (a chorus). MuseScore spaces the notes for the words: the lines are
// cut with their width (src/chartfit.js).

import { fitLines, runLines, lineSpaces, headerSpaces } from "./chartfit.js";
import { beatsPerBar, slotBeats, chordWords, barNumber, barShape, barPart, allParts, shaped } from "./grid.js";
import { chordView, estimateKey, parseChord } from "./chordnames.js";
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

// A suffix with its brackets and commas gone and the signs written as letters:
// 7(b9,#11) as 7b9#11, Δ as maj7 (Δ9 as maj9), ø as m7b5.
function normalise(suffix) {
  return suffix
    .replace(/♭/g, "b")
    .replace(/♯/g, "#")
    .replace(/[−–]/g, "-")
    .replace(/[Δ∆^](?=\d)/g, "maj")
    .replace(/[Δ∆^]/g, "maj7")
    .replace(/[øØ]7?/g, "m7b5")
    .replace(/°/g, "dim")
    .replace(/[()[\],\s]/g, "");
}

const sign = (s) => (s === "#" || s === "+" ? 1 : s === "b" || s === "-" ? -1 : 0);

// What a chord's suffix says, as MusicXML writes it: {kind, text, degrees:
// [{value, alter, type}]}, or null when it cannot be read.
export function chordKind(suffix) {
  let s = normalise(suffix || "");
  if (s === "5") return { kind: "power", text: "5", degrees: [] };
  let m;
  let quality = "major"; // major, minor, minmaj, dim, dim7, half, aug
  let seventh = null; // "minor" (7) or "major" (maj7)
  let ext = 0; // 7, 9, 11, 13
  let six = false;
  const take = (re) => {
    m = re.exec(s);
    if (m) s = s.slice(m[0].length);
    return !!m;
  };
  // The quality.
  if (take(/^(?:m|mi|min|-)\/?(?:maj|ma|M)(7|9|11|13)/)) {
    quality = "minmaj";
    seventh = "major";
    ext = +m[1];
  } else if (take(/^(?:m|mi|min|-)7b5/)) quality = "half";
  else if (take(/^(?:dim|o)7/)) quality = "dim7";
  else if (take(/^(?:dim|o)/)) quality = "dim";
  else if (take(/^(?:aug|\+)/)) quality = "aug";
  else if (take(/^(?:min|mi|m|-)(?!aj|a7|a9)/)) quality = "minor";
  // The sixth, the seventh and what is over it.
  if (!seventh && !six) {
    if (take(/^(?:maj|ma|Maj|MA|M)(7|9|11|13)/)) {
      seventh = "major";
      ext = +m[1];
    } else if (take(/^(?:maj|ma|Maj|M)(?![a-z0-9])/)) {
      // Cmaj, CM: the major triad
    } else if (take(/^6\/?9/)) {
      six = true;
      ext = 9;
    } else if (take(/^6/)) six = true;
    else if (take(/^(7|9|11|13)/)) {
      seventh = "minor";
      ext = +m[1];
    }
  }
  // What follows: sus, add, no, alt, the alterations.
  const degrees = [];
  let sus = 0;
  let alt = false;
  let fifth = 0;
  while (s) {
    if (take(/^sus(2|4)?/)) sus = m[1] === "2" ? 2 : 4;
    else if (take(/^add([#b]?)(2|4|9|11|13)/)) degrees.push({ value: +m[2], alter: sign(m[1]), type: "add" });
    else if (take(/^(?:no|omit)(3|5)/)) degrees.push({ value: +m[1], alter: 0, type: "subtract" });
    else if (take(/^alt/)) alt = true;
    else if (take(/^([#b+-])5/)) fifth = sign(m[1]);
    else if (take(/^([#b+-])(9|11|13)/)) degrees.push({ value: +m[2], alter: sign(m[1]), type: "add" });
    else if (!seventh && !six && take(/^(7|9|11|13)/)) {
      seventh = "minor";
      ext = +m[1];
    } else return null;
  }
  if (alt) return null; // shown as typed (kind "other")
  let kind;
  const ninth = { 7: "seventh", 9: "ninth", 11: "11th", 13: "13th" };
  if (quality === "half") kind = "half-diminished";
  else if (quality === "dim7") kind = "diminished-seventh";
  else if (quality === "dim") kind = "diminished";
  else if (quality === "minmaj") {
    kind = "major-minor";
    for (const v of [9, 11, 13]) if (ext >= v) degrees.unshift({ value: v, alter: 0, type: "add" });
  } else if (quality === "aug") {
    if (seventh === "minor") kind = "augmented-seventh";
    else {
      kind = "augmented";
      if (seventh === "major") degrees.unshift({ value: 7, alter: 1, type: "add" });
    }
  } else if (six) {
    kind = quality === "minor" ? "minor-sixth" : "major-sixth";
    if (ext === 9) degrees.unshift({ value: 9, alter: 0, type: "add" });
  } else if (quality === "minor") kind = seventh === "major" ? "major-minor" : seventh ? `minor-${ninth[ext]}` : "minor";
  else if (seventh === "major") kind = `major-${ninth[ext]}`;
  else if (seventh === "minor") kind = ext === 7 ? "dominant" : `dominant-${ninth[ext]}`;
  else kind = "major";
  // A suspended chord: its kind, the seventh and what is over it added.
  if (sus) {
    if (!["major", "dominant", "dominant-ninth", "dominant-11th", "dominant-13th", "major-seventh", "major-ninth"].includes(kind)) return null;
    const over = seventh ? [7, 9, 11, 13].filter((v) => v <= ext) : [];
    for (const v of over.reverse()) degrees.unshift({ value: v, alter: v === 7 && seventh === "major" ? 1 : 0, type: "add" });
    kind = sus === 2 ? "suspended-second" : "suspended-fourth";
  }
  // The fifth raised (7#5: an augmented seventh) or lowered.
  if (fifth) {
    if (fifth > 0 && kind === "dominant") kind = "augmented-seventh";
    else if (fifth > 0 && kind === "major") kind = "augmented";
    else if (fifth < 0 && kind === "minor-seventh") kind = "half-diminished";
    else if (fifth < 0 && kind === "minor") kind = "diminished";
    else degrees.push({ value: 5, alter: fifth, type: "alter" });
  }
  const TEXT = {
    major: "",
    minor: "m",
    augmented: "+",
    diminished: "dim",
    dominant: "7",
    "major-seventh": "maj7",
    "minor-seventh": "m7",
    "diminished-seventh": "dim7",
    "augmented-seventh": "+7",
    "half-diminished": "m7b5",
    "major-minor": "m(maj7)",
    "major-sixth": "6",
    "minor-sixth": "m6",
    "dominant-ninth": "9",
    "major-ninth": "maj9",
    "minor-ninth": "m9",
    "dominant-11th": "11",
    "major-11th": "maj11",
    "minor-11th": "m11",
    "dominant-13th": "13",
    "major-13th": "maj13",
    "minor-13th": "m13",
    "suspended-second": "sus2",
    "suspended-fourth": "sus4",
  };
  return { kind, text: TEXT[kind] ?? "", degrees };
}

// A note as MusicXML spells it: its letter and its sharps or flats.
function step(n) {
  return { step: LETTERS[n.letter], alter: n.acc };
}

// A word of a chord text as an element of the chart: {harmony (XML)} for a
// chord, {words} for anything else (N.C., x2, Coda).
function chartWord(word) {
  const chord = parseChord(word);
  if (!chord) return { words: word };
  const root = step(chord.root);
  let x = `<harmony print-frame="no"><root><root-step>${root.step}</root-step>${root.alter ? `<root-alter>${root.alter}</root-alter>` : ""}</root>`;
  const k = chordKind(chord.suffix);
  if (k) x += `<kind text="${esc(k.text)}">${k.kind}</kind>`;
  else x += `<kind text="${esc(chord.suffix)}">other</kind>`;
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
// text of its kind, its bass): to know its width (src/chartfit.js).
function chordShown(word) {
  const chord = parseChord(word);
  if (!chord) return null;
  const name = (n) => {
    const { step: letter, alter } = step(n);
    return letter + (alter < 0 ? "\u266d".repeat(-alter) : "\u266f".repeat(Math.max(0, alter)));
  };
  const k = chordKind(chord.suffix);
  return name(chord.root) + (k ? k.text : chord.suffix) + (chord.bass ? `/${name(chord.bass)}` : "");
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
// for two beats of a 4/4).
function barWriting(grid, i) {
  const parts = shaped(grid);
  const shape = parts ? barShape(grid, i) : { meter: grid.meter || "4/4", bpm: grid.bpm, irregular: null, beats: beatsPerBar(grid.meter || "4/4") };
  const meter = shape.meter;
  const eighths = meter === "6/8";
  const beatDiv = eighths ? DIVISIONS / 2 : DIVISIONS;
  let beats = beatsPerBar(meter);
  if (shape.irregular === "short") beats = Math.max(1, Math.min(beats - 1, Math.round(shape.beats)));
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
// - a block of FOLD_LEAST bars or more played 2 to MAX_LINES times from the
//   start of the section, the same chords each time (played twice, the end of
//   the second time may differ, its last bar or two: first and second
//   endings), the rest of the section after it, half a block at most (the
//   smallest block that does);
// - the end of the section, CLOSING_LEAST bars or more alike (a chord held):
//   half of them written, played twice; after a block too.
// Never in a section without chords. chartXml() keeps a way only where it
// saves a line.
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
  let block = null;
  for (let p = FOLD_LEAST; 2 * p <= L && !block; p++) {
    for (let k = Math.min(MAX_LINES, Math.floor(L / p)); k >= 2 && !block; k--) {
      const rest = L - k * p;
      if (rest > p / 2) continue;
      const alike = (q) => span(0, p - 1).every((d) => sigs[q * p + d] === sigs[d]);
      if (span(1, k - 1).every(alike)) block = { p, k, t: 0, rest };
      else if (k === 2) {
        for (const t of [1, 2]) {
          if (p - t >= FOLD_LEAST - 1 && span(0, p - t - 1).every((d) => sigs[p + d] === sigs[d])) {
            block = { p, k: 2, t, rest };
            break;
          }
        }
      }
    }
  }
  if (block) {
    const run = { at: 0, p: block.p, k: block.k, t: block.t };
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
export const MAX_LINES = 4; // the times a block is played in a repeat, at most: the lines of words under it
export function chartPlan(grid, { compact = false, repeats = false, ways: chosen = null } = {}) {
  const n = grid.bars.length;
  const chords = [];
  let before = null;
  for (let i = 0; i < n; i++) {
    chords.push(barSlots(grid, i, before));
    before = chords[i];
  }
  const titles = sectionTitles(grid.sections || []);
  const sections = (grid.sections || [])
    .map((s, k) => ({ lo: Math.max(0, s.lo), hi: Math.min(n - 1, s.hi), title: titles[k], name: s.label ? `label:${String(s.label).toLowerCase()}` : `kind:${s.kind}` }))
    .filter((s) => s.lo <= s.hi)
    .sort((a, b) => a.lo - b.lo);
  let first = 0;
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
    if (sections.length && fc === first && fc === fs - 1) {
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
  const ways = blocks.map((b, q) => (repeats ? foldOptions(sigs[q], chorded[q]) : [[{ at: 0, p: b.hi - b.lo + 1, k: 1, t: 0 }]]));

  const plan = [];
  if (pickup) plan.push({ i: pickup.i, from: pickup.from, pickup: true, group: -1, passes: [pickup.i], fold: null });
  let folds = 0;
  const put = (i, block, more = {}) => {
    const b = blocks[block];
    plan.push({ i, from: 0, group: block, sectionStart: i === b.lo && b.name !== "", passes: [i], fold: null, ...more });
  };
  blocks.forEach((b, q) => {
    // Each section (or stretch) in the way chosen: its runs, each played once
    // or between repeat signs.
    const runs = ways[q][Math.min(ways[q].length - 1, (chosen && chosen.get(q)) || 0)];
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
  plan.ways = ways.map((list) => list.map((runs) => runs.filter((r) => r.k >= 2).length));
  return plan;
}

// The words of the chart (3.8.0): for each measure of the plan, the <lyric>
// elements of each slash written (notes[k][n], n from the measure's first
// slash written), and their texts (words[k][n][line]). A measure played once has its words on line 1; a repeat has
// those of each time on lines 1, 2… ("1.", "2." before its first word in
// each), or on line 1 when it is sung the same each time (a chorus: each
// section of a repeat on its own). The words of a beat past the slashes of
// its measure (a bar shorter than its meter) go under its last slash.
function lyricsOf(plan, lyrics, grid) {
  const differ = new Set(); // fold:group (a section of a repeat) sung with other words
  for (const m of plan) {
    const bars = m.passes.filter((b) => b != null); // not the endings: each its own
    if (m.fold == null || bars.length < 2) continue;
    const key = sungKey(lyrics, bars[0]);
    if (bars.some((b) => sungKey(lyrics, b) !== key)) differ.add(`${m.fold}:${m.group}`);
  }
  const numbered = new Set(); // fold:group:line already numbered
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
        texts[n][r] = texts[n][r] ? `${texts[n][r]} ${t}` : t;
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
          x += slash(dur, hold, key.fifths < 0, lyr);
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
      // The bar line at its end: a repeat, an ending, a double bar line before
      // a section (none before a repeat), the final one at the end.
      const style = k === plan.length - 1 ? "light-heavy" : m.repeatEnd ? "light-heavy" : next && next.sectionStart && !next.repeatStart ? "light-light" : "";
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
  let plan = chartPlan(grid, { compact, repeats });
  if (repeats && plan.length) {
    const chosen = new Map();
    plan.ways.forEach((reps, q) => {
      if (reps.length < 2) return;
      let best = null;
      reps.forEach((r, c) => {
        const p = c ? chartPlan(grid, { compact, repeats, ways: new Map([[q, c]]) }) : plan;
        const at = p.map((m, k) => (m.group === q ? k : -1)).filter((k) => k >= 0);
        const count = runLines(p, at[0], at[at.length - 1], cap, widthOf(p, write(p).widths), spread);
        if (!best || count < best.count || (count === best.count && r < best.r)) best = { c, count, r };
      });
      if (best.c) chosen.set(q, best.c);
    });
    if (chosen.size) plan = chartPlan(grid, { compact, repeats, ways: chosen });
  }
  const { measures, widths } = write(plan);
  const breaks = plan.length ? fitLines(plan, cap, widthOf(plan, widths), spread) : new Set();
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
    ...measures.map(([open, x], k) => `${open}${breaks.has(k) ? '<print new-system="yes"/>' : ""}${x}</measure>`),
    "</part>",
    "</score-partwise>",
    "",
  ].join("\n");
}
