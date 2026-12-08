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
// - repeats: a section, or a run of sections, played again the same one after
//   the other (the same name, the same chords on the same beats, the same
//   bars) is written once between repeat signs, "x3" over its end when played
//   more than twice; two the same but for their last bar or two, with first
//   and second endings; a section made of one stretch played again (4 + 4 the
//   same, a vamp of two bars four times), that stretch between repeat signs,
//   or with first and second endings when only its end differs. Repeats are
//   never nested; their sections' names are joined (Verse 1-2);
// - lines optimised: each section on a line of its own, its bars spread
//   evenly over lines of up to one more than the bars per line asked (with 4:
//   5 bars on one line, 6 as 3 + 3, 10 as 5 + 5, 12 as 4 + 4 + 4).
// The measures are then numbered from 1 (the pickup 0).
//
// The words of the song (the lyrics, 3.8; the test page of lab/ before it),
// when given: each word under the slash of the beat it starts on (the words of
// one beat together), the structure of the chart as without them. A repeat
// has the words of each time one line under the other (1. and 2., as a
// songbook has the verses), or one line when they are the same (a chorus);
// a run played more than MAX_LINES times with other words each time (a vamp
// sung over) is folded only where its words are the same too, so that no more
// lines than that stand under it. The lines of the chart leave room for the
// words: a line takes fewer bars when its words would not fit (an estimate of
// their width), so that MuseScore needs no breaks of its own.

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
const same = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
const span = (lo, hi) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, k) => lo + k);

// The names of sections repeated, as one: Verse 1 and Verse 2 as Verse 1-2,
// A1 and A2 as A1-2; others joined with a slash.
function joinTitles(titles) {
  const list = titles.filter(Boolean);
  if (!list.length) return null;
  if (list.every((t) => t === list[0])) return list[0];
  const parts = list.map((t) => /^(.*?)(\d+)$/.exec(t));
  if (parts.every((m) => m && m[1] === parts[0][1])) return `${parts[0][1]}${parts[0][2]}-${parts[parts.length - 1][2]}`;
  return list.join(" / ");
}

// The shortest stretch a run of bars (their signatures) is made of, played
// again and again: {period, times}, or null.
function periodOf(sigs) {
  const n = sigs.length;
  for (let p = 1; p <= n / 2; p++) {
    if (n % p) continue;
    if (sigs.every((x, k) => x === sigs[k % p])) return { period: p, times: n / p };
  }
  return null;
}

// Two halves of a run of bars the same but for their last bar or two: how
// many (1 or 2), or 0.
function endingsOf(a, b) {
  if (a.length !== b.length || same(a, b)) return 0;
  for (const t of [1, 2]) if (a.length - t >= 1 && same(a.slice(0, a.length - t), b.slice(0, b.length - t))) return t;
  return 0;
}

// The bars of a section (or of a stretch without one) folded where a run of
// them is played again, from left to right (the run saving most bars first;
// never nested): [{at (the first bar, from 0), p (its bars), k (times; 1:
// written as it is), t (the bars of its endings, 0 none)}]. A run is folded
// when it saves 2 bars at least, a single bar when played 3 times at least,
// and never one without chords (`chorded`: which bars have some).
function foldRun(sigs, chorded) {
  const n = sigs.length;
  const out = [];
  for (let q = 0; q < n; ) {
    let best = null;
    for (let p = 1; q + 2 * p <= n; p++) {
      if (sigs[q] !== sigs[q + p]) continue; // a run played again starts the same
      if (!chorded.slice(q, q + p).some(Boolean)) continue;
      let k = 1;
      while (q + (k + 1) * p <= n && same(sigs.slice(q, q + p), sigs.slice(q + k * p, q + (k + 1) * p))) k++;
      if (k >= 2) {
        const saving = p * (k - 1);
        if (saving >= 2 && (p >= 2 || k >= 3) && (!best || saving > best.saving)) best = { p, k, t: 0, saving };
        continue;
      }
      if (p < 2) continue;
      const t = endingsOf(sigs.slice(q, q + p), sigs.slice(q + p, q + 2 * p));
      if (t && t < p && p - t >= 2 && (!best || p - t > best.saving)) best = { p, k: 2, t, saving: p - t };
    }
    out.push(best ? { at: q, p: best.p, k: best.k, t: best.t } : { at: q, p: 1, k: 1, t: 0 });
    q += best ? best.p * best.k : 1;
  }
  return out;
}

// The measures of the chart, in order: [{i (the bar), from (the slot it
// starts at: 0 but in a pickup), pickup, mark (a rehearsal mark), group (the
// section or stretch it belongs to, for the lines), repeatStart, repeatEnd
// (how many times: 0 none), times (said over it: 3 and more), ending ({n,
// start, stop: "stop" or "discontinue"}), sectionStart (a section starts at
// it), passes (the bars it stands for, one a time it is played: [i] when
// played once; a second ending [null, i]), fold (the repeat it belongs to,
// the same for all its measures; null none)}]. Options: compact (trim and
// the pickup), repeats, lyrics (Map bar -> Map slot -> text: a run played
// more than MAX_LINES times, sung with other words each time, folded only
// where sung the same).
export const MAX_LINES = 4; // the lines of words under a repeat, at most (but for a run of sections played again)
export function chartPlan(grid, { compact = false, repeats = false, lyrics = null } = {}) {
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
  // With the words: the bars compared with their words too, for a run played
  // more than MAX_LINES times; whether bars are sung the same.
  const runSigs = lyrics ? blocks.map((b) => span(b.lo, b.hi).map((i) => `${sig(i)}|${sungKey(lyrics, i)}`)) : sigs;
  const sungAlike = (bars) => !lyrics || bars.every((b) => sungKey(lyrics, b) === sungKey(lyrics, bars[0]));
  const sameBlock = (a, b) => blocks[a].name === blocks[b].name && same(sigs[a], sigs[b]);
  const size = (p, L) => span(p, p + L - 1).reduce((t, q) => t + sigs[q].length, 0);
  const chorded = blocks.map((b) => span(b.lo, b.hi).map((i) => hasChord(chords[i])));

  // Runs of sections played again: [{from, L, k, t}] (t: the bars of the
  // endings, 0 none).
  const units = [];
  for (let p = 0; p < blocks.length; ) {
    let best = null;
    for (let L = 1; repeats && p + 2 * L <= blocks.length; L++) {
      if (!span(p, p + L - 1).some((q) => chorded[q].some(Boolean))) continue; // sections without chords stay as they are
      let k = 1;
      while (p + (k + 1) * L <= blocks.length && span(0, L - 1).every((j) => sameBlock(p + j, p + k * L + j))) k++;
      if (k >= 2) {
        const saving = size(p, L) * (k - 1);
        if (!best || saving > best.saving) best = { L, k, t: 0, saving };
        continue;
      }
      const a = p + L - 1;
      const b = p + 2 * L - 1;
      if (!span(0, L - 2).every((j) => sameBlock(p + j, p + L + j)) || blocks[a].name !== blocks[b].name) continue;
      const t = endingsOf(sigs[a], sigs[b]);
      const saving = size(p, L) - t;
      if (t && saving > 0 && (!best || saving > best.saving)) best = { L, k: 2, t, saving };
    }
    units.push(best ? { from: p, L: best.L, k: best.k, t: best.t } : { from: p, L: 1, k: 1, t: 0 });
    p += best ? best.L * best.k : 1;
  }

  // The runs of bars played again inside a section (foldRun); with the words,
  // one played more than MAX_LINES times with other words each time folded
  // again with its words.
  const runsOf = (q) => {
    const runs = foldRun(sigs[q], chorded[q]);
    if (!lyrics) return runs;
    const out = [];
    for (const r of runs) {
      const lo = blocks[q].lo + r.at;
      if (r.k <= MAX_LINES || span(0, r.p - 1).every((d) => sungAlike(span(0, r.k - 1).map((x) => lo + x * r.p + d)))) {
        out.push(r);
        continue;
      }
      const n = r.p * r.k;
      for (const x of foldRun(runSigs[q].slice(r.at, r.at + n), chorded[q].slice(r.at, r.at + n))) out.push({ ...x, at: x.at + r.at });
    }
    return out;
  };

  const plan = [];
  if (pickup) plan.push({ i: pickup.i, from: pickup.from, pickup: true, group: -1, passes: [pickup.i], fold: null });
  let folds = 0;
  const put = (i, block, more = {}) => {
    const b = blocks[block];
    plan.push({ i, from: 0, group: block, sectionStart: i === b.lo && b.name !== "", passes: [i], fold: null, ...more });
  };
  for (const u of units) {
    const names = (j) => joinTitles(span(0, u.k - 1).map((r) => blocks[u.from + r * u.L + j].title));
    const startAt = plan.length;
    if (u.k >= 2 && !u.t) {
      // The run once; a single section made of one stretch, that stretch (not
      // when that would stand more than MAX_LINES lines of words under it).
      let one = u.L === 1 ? periodOf(sigs[u.from]) : null;
      if (one && lyrics && u.k * one.times > MAX_LINES) {
        const pass = (d) => span(0, u.k - 1).flatMap((r) => span(0, one.times - 1).map((q) => blocks[u.from + r].lo + q * one.period + d));
        if (!span(0, one.period - 1).every((d) => sungAlike(pass(d)))) one = null;
      }
      const fold = folds++;
      for (let j = 0; j < u.L; j++) {
        const b = blocks[u.from + j];
        const hi = one ? b.lo + one.period - 1 : b.hi;
        for (const i of span(b.lo, hi)) {
          const d = i - b.lo;
          const passes = [];
          for (let r = 0; r < u.k; r++) {
            const lo = blocks[u.from + r * u.L + j].lo;
            for (let q = 0; q < (one ? one.times : 1); q++) passes.push(lo + q * (one ? one.period : 0) + d);
          }
          put(i, u.from + j, { passes, fold, ...(i === b.lo && b.title ? { mark: names(j) } : {}) });
        }
      }
      const times = u.k * (one ? one.times : 1);
      plan[startAt].repeatStart = true;
      Object.assign(plan[plan.length - 1], { repeatEnd: times, times: times > 2 ? times : 0 });
      continue;
    }
    if (u.t) {
      // Twice, but for the last bars: first and second endings.
      const fold = folds++;
      for (let j = 0; j < u.L; j++) {
        const b = blocks[u.from + j];
        const again = blocks[u.from + u.L + j];
        for (const i of span(b.lo, b.hi)) {
          const d = i - b.lo;
          const ending = j === u.L - 1 && i > b.hi - u.t;
          put(i, u.from + j, { passes: ending ? [i] : [i, again.lo + d], fold, ...(i === b.lo && b.title ? { mark: names(j) } : {}) });
        }
      }
      plan[startAt].repeatStart = true;
      plan[plan.length - u.t].ending = { n: 1, start: true };
      const end1 = plan[plan.length - 1];
      end1.ending = { ...(end1.ending || { n: 1 }), stop: "stop" };
      end1.repeatEnd = 2;
      const second = blocks[u.from + 2 * u.L - 1];
      const tail = span(second.hi - u.t + 1, second.hi);
      tail.forEach((i, k) => put(i, u.from + u.L - 1, { passes: [null, i], fold, ending: { n: 2, start: k === 0, stop: k === tail.length - 1 ? "discontinue" : null } }));
      continue;
    }
    // One section (or stretch) as it is: inside it, runs of bars played again.
    const b = blocks[u.from];
    const runs = repeats ? runsOf(u.from) : [{ at: 0, p: b.hi - b.lo + 1, k: 1, t: 0 }];
    for (const r of runs) {
      const lo = b.lo + r.at;
      const at = plan.length;
      const fold = r.k >= 2 ? folds++ : null;
      for (const i of span(lo, lo + r.p - 1)) {
        const d = i - lo;
        const passes = r.k < 2 ? [i] : r.t ? (d < r.p - r.t ? [i, i + r.p] : [i]) : span(0, r.k - 1).map((q) => lo + q * r.p + d);
        put(i, u.from, { passes, fold, ...(i === b.lo && b.title ? { mark: b.title } : {}) });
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
      tail.forEach((i, k) => put(i, u.from, { passes: [null, i], fold, ending: { n: 2, start: k === 0, stop: k === tail.length - 1 ? "discontinue" : null } }));
    }
  }
  return plan;
}

// Where the lines of the chart break (the measures starting one): a new line
// at each section and every `perLine` measures (the count starting again at
// each section); optimised (3.6.0), each section or stretch spread evenly
// over lines of up to perLine + 1 measures. The pickup stays on the first
// line. sizes (the words, 3.8: {widths, bases}, how wide each measure is
// with its words and without, in mm; null without words): more lines where
// the words make a line wider than the page (LINE_MM) and than it is without
// them, so that a line without words breaks as before.
const LINE_MM = 170; // the width of a line of the page for the measures (A4, without the clef and the key)
function lineBreaks(plan, perLine, optimize, sizes = null) {
  const breaks = new Set();
  const firstFull = plan.length && plan[0].pickup ? 1 : 0;
  const sum = (list, a, b) => list.slice(a, b).reduce((t, x) => t + x, 0);
  const over = (a, b) => !!sizes && sum(sizes.widths, a, b) > Math.max(LINE_MM, sum(sizes.bases, a, b));
  // `count` measures from `from` spread evenly over `lines` lines: where each starts.
  const layout = (from, count, lines) => {
    const base = Math.floor(count / lines);
    const extra = count % lines;
    const starts = [];
    let at = from;
    for (let l = 0; l < lines; l++) {
      starts.push(at);
      at += base + (l < extra ? 1 : 0);
    }
    return starts;
  };
  if (optimize) {
    let k = firstFull;
    while (k < plan.length) {
      let end = k;
      while (end + 1 < plan.length && plan[end + 1].group === plan[k].group) end++;
      const count = end - k + 1;
      const lines = layout(k, count, Math.ceil(count / (perLine + 1)));
      lines.forEach((a, l) => {
        // A line too wide for its words: spread over as few more lines as fit.
        const b = l + 1 < lines.length ? lines[l + 1] : end + 1;
        let sub = [a];
        while (sub.length < b - a && sub.some((x, q) => over(x, q + 1 < sub.length ? sub[q + 1] : b))) sub = layout(a, b - a, sub.length + 1);
        for (const at of sub) if (at > firstFull) breaks.add(at);
      });
      k = end + 1;
    }
    return breaks;
  }
  let inLine = 0;
  let lineStart = firstFull;
  for (let k = firstFull; k < plan.length; k++) {
    const full = inLine >= perLine || (inLine > 0 && over(lineStart, k + 1));
    if (k > firstFull && (plan[k].sectionStart || full)) {
      breaks.add(k);
      inLine = 0;
      lineStart = k;
    }
    if (plan[k].sectionStart) {
      inLine = 0;
      lineStart = k;
    }
    inLine++;
  }
  return breaks;
}

// The width of the words under a slash, in mm (a character of the lyrics'
// type about 2 mm), the least a slash takes, and a bar line: as MuseScore
// spaces them (8 bars of 4/4 on a line of A4, not 9).
const CHAR_MM = 2;
const SLASH_MM = 4.5;
const BAR_MM = 2;
const textMm = (text) => (text ? text.length * CHAR_MM + 2 : 0);

// The words of the chart (3.8): for each measure of the plan, the <lyric>
// elements of each slash written (notes[k][n], n from the measure's first
// slash written), how wide the measure is with them and without (widths[k],
// bases[k], mm). A measure played once has its words on line 1; a repeat has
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
  const widths = [];
  const bases = [];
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
    notes.push(
      texts.map((byLine) =>
        byLine
          .map((t, r) => (t ? `<lyric number="${r + 1}" placement="below"><syllabic>single</syllabic><text>${esc(t)}</text></lyric>` : ""))
          .join(""),
      ),
    );
    widths.push(texts.reduce((sum, byLine) => sum + Math.max(SLASH_MM, ...byLine.filter(Boolean).map(textMm)), BAR_MM));
    bases.push(count * SLASH_MM + BAR_MM);
  }
  return { notes, widths, bases };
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
  const plan = chartPlan(grid, { compact, repeats, lyrics });
  const sung = lyrics ? lyricsOf(plan, lyrics, grid) : null;
  const breaks = lineBreaks(plan, lines, optimize, sung);
  const resolved = new Map();
  let before = null;
  for (let i = 0; i < grid.bars.length; i++) {
    before = barSlots(grid, i, before);
    resolved.set(i, before);
  }
  const measures = [];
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
    if (breaks.has(k)) x += '<print new-system="yes"/>';
    const from = Math.min(m.from || 0, starts.length - 1);
    const time = `<time><beats>${w.beats}</beats><beat-type>${w.beatType}</beat-type></time>`;
    if (k === 0) {
      x += `<attributes><divisions>${DIVISIONS}</divisions><key><fifths>${key.fifths}</fifths><mode>${key.mode}</mode></key>${time}<clef><sign>G</sign><line>2</line></clef></attributes>`;
    } else if (time !== written) x += `<attributes>${time}</attributes>`;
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
      if (m.times && s === starts.length - 1) x += words(`x${m.times}`);
      const list = slots && slots[s] ? chordWords(view.show(slots[s])) : [];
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
    const label = compact ? String(m.pickup ? 0 : ++number) : barNumber(grid, i);
    measures.push(`<measure number="${esc(label)}"${m.pickup ? ' implicit="yes"' : ""}>${x}</measure>`);
  });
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
    ...measures,
    "</part>",
    "</score-partwise>",
    "",
  ].join("\n");
}
