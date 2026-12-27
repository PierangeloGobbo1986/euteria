// The bar grid and the chords of a song as a project keeps them in
// manifest.music: the times of the beats and of the bars in seconds, the
// shift of the bar numbers (bar_number_offset: the first bar is number
// offset + 1), the chords keyed by the bar's index, the sections of the song
// (its form, src/sections.js) and its notes (2.21, src/notes.js). The chords
// of a bar are kept beat by beat,
// as its slots: a text for each beat a chord may start on (four in 4/4, three
// in 3/4, two in 6/8 on its beats 1 and 4), "" where none starts. A project
// saved before EUTERIA Web 2.7.0 has one text a bar ("C G"): its chords are
// spread over the bar, two on beats 1 and 3 (spread()). The grid is edited
// here too: rebuilt from its anchor (the first beat of a bar), tempo and meter.
//
// The grid in parts (3.4.0): a song whose tempo or meter changes (a live
// recording, an interlude in 3/4, a stop) has, after its first part (its
// tempo, meter and anchor: bpm, meter, firstBeat, going both ways), the
// others in `parts`: [{at (seconds: its first bar line), bpm, meter, hold}],
// in order, each from its first bar line up to the next one's. Where a part
// starts off the bar lines of the one before, the bar before it is longer
// or shorter: what is left of a bar there goes to the bar before it when it
// is less than half a bar (a stop held a little longer), else it is a bar
// of its own (a bar of two beats); hold: the bar before is the rest of a
// stop, held with the one before it. Such a bar is irregular (barShape()):
// its beats are those of its part's tempo, the last one longer or the bar
// cut short. The chords of a bar are the slots of its own part's meter. In
// manifest.music the parts are grid_parts: [{start, bpm, time_signature,
// hold}]; the beats and the bars, as always, every one of them (a reader
// that knows nothing of parts has the grid all the same).
//
// Bars corrected by hand (3.5.0, fixBars()): bars merged, split, or the
// start of one moved by a beat, as bar lines added or taken away at given
// times (`fixes`: [{at, cut}], cut: a bar line there; manifest.music
// bar_fixes: [{time, bar_line}]). The beats do not move: only where the bars
// fall. The fixes are made again over the bars the parts make whenever the
// grid is rebuilt; those in a part whose tempo, meter or first beat changes,
// and those after the playhead of Detect tempo from here, go.

import { readSections, sectionsFields, shiftSections } from "./sections.js";
import { spellChords } from "./chordnames.js";
import { readNotes, notesFields, shiftNotes } from "./notes.js";

const METER_BEATS = { "4/4": 4, "3/4": 3, "6/8": 6 };
export const METERS = Object.keys(METER_BEATS);
// The beats of a bar a chord may start on, counted from 0: each beat in 4/4
// and 3/4; in 6/8 the two beats of the bar, on its eighth notes 1 and 4.
const SLOT_BEATS = { "4/4": [0, 1, 2, 3], "3/4": [0, 1, 2], "6/8": [0, 3] };
export const beatsPerBar = (meter) => METER_BEATS[meter] || 4;
export const slotBeats = (meter) => SLOT_BEATS[meter] || SLOT_BEATS["4/4"];
export const slotCount = (meter) => slotBeats(meter).length;
export const BPM_RANGE = [20, 400];
export const DEFAULT_BPM = 180; // EUTERIA (Python), for a song without one

// build_grid() of EUTERIA (Python): beats from `anchor` at `bpm`, both ways,
// and a bar every `meter` beats, within the song (3.4.0: up to the first of
// `parts`, then each part from its first bar line up to the next).
function buildGrid(anchor, bpm, meter, duration, parts = []) {
  if (!(bpm > 0) || !(duration > 0)) return { beats: [], bars: [] };
  const perBar = METER_BEATS[meter] || 4;
  const period = 60 / bpm;
  const first = +anchor || 0;
  const beats = [];
  for (let i = Math.floor(-first / period) - 2; i <= Math.ceil((duration - first) / period) + 2; i++) {
    const t = first + i * period;
    if (t >= 0 && t <= duration) beats.push(t);
  }
  const barPeriod = perBar * period;
  const bars = [];
  for (let i = Math.floor(-first / barPeriod) - 2; i <= Math.ceil((duration - first) / barPeriod) + 2; i++) {
    const t = first + i * barPeriod;
    if (t >= 0 && t <= duration) bars.push(t);
  }
  // 3.20.0: the beats before the first bar line, a bar of their own (the
  // lead bar, leadBeats()).
  if (bars.length && beats.length && beats[0] < bars[0] - 0.25 * period) bars.unshift(beats[0]);
  if (!parts || !parts.length) return { beats, bars };
  // The first part up to the second, then the others.
  const out = { beats: [], bars: [] };
  const list = [{ at: first, bpm, meter, beats, bars }, ...parts];
  for (let p = 0; p < list.length; p++) {
    const P = list[p];
    const T = 60 / P.bpm;
    const B = (METER_BEATS[P.meter] || 4) * T;
    const next = list[p + 1];
    const end = next ? next.at - 0.25 * T : duration + 1e-9;
    let pb;
    let pk;
    if (p === 0) {
      pb = bars.filter((t) => t < end);
      pk = beats.filter((t) => t < end);
    } else {
      pb = [];
      pk = [];
      for (let i = 0; P.at + i * B <= Math.min(end, duration) + 1e-9; i++) pb.push(P.at + i * B);
      for (let i = 0; P.at + i * T <= Math.min(end, duration) + 1e-9; i++) pk.push(P.at + i * T);
    }
    // What is left of a bar before the next part: to the bar before it when
    // less than half a bar, or the rest of a stop; else a bar of its own.
    if (next && pb.length > 1) {
      const left = next.at - pb[pb.length - 1];
      if (left < B / 2 - 0.25 * T || next.hold) pb.pop();
    }
    out.bars.push(...pb);
    out.beats.push(...pk);
  }
  return out;
}

// The parts of a grid read or edited: in order, each starting at least a
// bar after the one before and within the song, with a tempo and a meter.
// [] for none.
function cleanParts(list, grid, duration) {
  if (!Array.isArray(list) || !(grid.bpm > 0)) return [];
  const out = [];
  let prev = { at: +grid.firstBeat || 0, bpm: grid.bpm, meter: grid.meter };
  for (const x of [...list].sort((a, b) => +(a && a.at) - +(b && b.at))) {
    if (!x || typeof x !== "object") continue;
    const at = +x.at;
    const bpm = +x.bpm;
    const meter = METER_BEATS[x.meter] ? x.meter : null;
    if (!Number.isFinite(at) || !(bpm >= BPM_RANGE[0] && bpm <= BPM_RANGE[1]) || !meter) continue;
    if (!(at > 0.25) || at >= duration) continue;
    // A bar after the start of the part before (the first part goes back
    // from its anchor: any time in the song).
    if (out.length && at < prev.at + (beatsPerBar(prev.meter) * 60) / prev.bpm - 1e-6) continue;
    const part = { at, bpm, meter, ...(x.hold ? { hold: true } : {}) };
    out.push(part);
    prev = part;
  }
  return out;
}

// Whether the bars of a grid may be irregular (a grid in parts, or bars
// corrected by hand): its bars are then read one by one (barShape()).
export const shaped = (grid) => !!((grid.parts && grid.parts.length) || (grid.fixes && grid.fixes.length));

// Every part of a grid, the first one too ({at: its anchor, first: true}).
export const allParts = (grid) => [{ at: +grid.firstBeat || 0, bpm: grid.bpm, meter: grid.meter, first: true }, ...(grid.parts || [])];

// Index in allParts() of the part of time t (the first one before the
// second starts).
export function partAt(grid, t) {
  const parts = grid.parts || [];
  let p = 0;
  for (let k = 0; k < parts.length; k++) if (t >= parts[k].at - 1e-6) p = k + 1;
  return p;
}

// The part of bar i (its index in allParts()).
export const barPart = (grid, i) => (grid.parts && grid.parts.length && i >= 0 && i < grid.bars.length ? partAt(grid, grid.bars[i]) : 0);

// The meter of bar i: its part's.
export function barMeter(grid, i) {
  const p = barPart(grid, i);
  return p ? grid.parts[p - 1].meter : grid.meter;
}

// The slots of bar i: as many as its meter has.
export const barSlotCount = (grid, i) => slotCount(barMeter(grid, i));

// Bar i as its part makes it: {meter, bpm, beats (how many beats long it is,
// at its part's tempo), irregular ("long": longer than its meter by more
// than half a beat, a stop held; "short": shorter; null)}.
export function barShape(grid, i) {
  const all = allParts(grid);
  const part = all[barPart(grid, i)] || all[0];
  const T = part.bpm > 0 ? 60 / part.bpm : 0.5;
  const per = beatsPerBar(part.meter);
  const beats = T ? barLength(grid, i) / T : per;
  const lead = i === 0 && leadBeats(grid) > 0; // 3.20.0: short in any grid
  const irregular = (!shaped(grid) && !lead) || Math.abs(beats - per) <= 0.5 ? null : beats > per ? "long" : "short";
  return { meter: part.meter, bpm: part.bpm, beats, irregular };
}

const times = (list, duration) =>
  (Array.isArray(list) ? list.map(Number) : []).filter((t) => Number.isFinite(t) && t >= 0 && t <= duration + 1e-6).sort((a, b) => a - b);

// The words of a chord text: the chords one after the other.
export const chordWords = (text) => String(text || "").trim().split(/\s+/).filter(Boolean);

// `words` (chords, one after the other) spread over `n` slots: k chords take
// n / k slots each, the first ones a slot more when they do not divide
// evenly (in 4/4 two chords on beats 1 and 3, three on 1, 3 and 4); with more
// chords than slots, the last slots take two (the changes quicken toward the
// end of a bar).
export function spread(words, n) {
  const out = new Array(Math.max(0, n)).fill("");
  const k = words.length;
  if (!k || !n) return out;
  if (k <= n) {
    const base = Math.floor(n / k);
    const extra = n % k;
    let at = 0;
    for (let i = 0; i < k; i++) {
      out[at] = words[i];
      at += base + (i < extra ? 1 : 0);
    }
  } else {
    const base = Math.floor(k / n);
    const extra = k % n;
    let w = 0;
    for (let j = 0; j < n; j++) {
      const take = base + (j >= n - extra ? 1 : 0);
      out[j] = words.slice(w, w + take).join(" ");
      w += take;
    }
  }
  return out;
}

// A bar's chords as the slots of `meter`, or null when it has none: from the
// text of a whole bar (a project saved before 2.7.0) spread over it, or from
// slots, moved to those of another meter by where they fall in the bar (two
// chords landing in one slot share it).
export function toSlots(value, meter) {
  const n = slotCount(meter);
  let out;
  if (typeof value === "string") out = spread(chordWords(value), n);
  else if (Array.isArray(value)) {
    const list = value.map((v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : ""));
    if (list.length === n) out = list;
    else {
      out = new Array(n).fill("");
      list.forEach((text, j) => {
        if (!text) return;
        const to = Math.min(n - 1, Math.round((j * n) / list.length));
        out[to] = out[to] ? `${out[to]} ${text}` : text;
      });
    }
  } else return null;
  return out.some(Boolean) ? out : null;
}

// The chords of a project, or of the edits kept in this browser ({bar index:
// slots, or a text}), as the slots of `meter` (a function of the bar's
// index, in a grid in parts): Map(bar index -> slots). 3.15.0: written the
// one way EUTERIA writes them (src/chordspell.js: Dm7(b5) as Dm7b5), those
// of a project saved before too.
function readChords(fields, meter) {
  const chords = new Map();
  if (!fields || typeof fields !== "object") return chords;
  const meterOf = typeof meter === "function" ? meter : () => meter;
  for (const [k, v] of Object.entries(fields)) {
    if (!/^-?\d+$/.test(String(k).trim())) continue;
    const i = parseInt(k, 10);
    const slots = toSlots(v, meterOf(i));
    if (slots) chords.set(i, slots.map(spellChords));
  }
  return chords;
}

// The chords moved to the slots of another meter.
export function chordsInMeter(chords, meter) {
  const out = new Map();
  for (const [i, slots] of chords) {
    const s = toSlots(slots, meter);
    if (s) out.set(i, s);
  }
  return out;
}

// The chords on the slots of the meter of their bars (a grid in parts).
export function chordsInBars(chords, grid) {
  if (!grid.parts || !grid.parts.length) return chordsInMeter(chords, grid.meter);
  const out = new Map();
  for (const [i, slots] of chords) {
    const s = toSlots(slots, barMeter(grid, i));
    if (s) out.set(i, s);
  }
  return out;
}

// Every chord text of the chords (for the key they are in).
export function chordTexts(chords) {
  const out = [];
  for (const slots of chords.values()) for (const text of slots) if (text) out.push(text);
  return out;
}

// The grid of a project (an audio file has none): {beats, bars, offset,
// chords: Map(bar index -> slots), sections, notes (2.21), meter, bpm,
// firstBeat, parts (3.4.0)}. The saved beats and bars are the grid; a project
// saved without them has none.
export function readGrid(manifest, duration) {
  const m = (manifest && manifest.music) || {};
  const meter = METER_BEATS[m.time_signature] ? m.time_signature : "4/4";
  const offset = Number.isInteger(+m.bar_number_offset) ? +m.bar_number_offset : 0;
  const grid = {
    beats: times(m.beats, duration),
    bars: times(m.bars, duration),
    offset,
    chords: new Map(),
    sections: readSections(m.sections),
    notes: readNotes(m.notes),
    meter,
    bpm: +m.bpm > 0 ? +m.bpm : null,
    firstBeat: +m.first_beat >= 0 ? +m.first_beat : 0,
    parts: [],
  };
  const saved = Array.isArray(m.grid_parts) ? m.grid_parts.map((x) => x && { at: x.start, bpm: x.bpm, meter: x.time_signature, hold: x.hold === true }) : [];
  grid.parts = cleanParts(saved, grid, Number.isFinite(duration) ? duration : Infinity);
  // 3.5.0: the bars corrected by hand (the bars saved have them already).
  grid.fixes = cleanFixes(Array.isArray(m.bar_fixes) ? m.bar_fixes.map((x) => x && { at: x.time, cut: x.bar_line }) : [], duration);
  grid.chords = readChords(m.chords, grid.parts.length ? (i) => barMeter(grid, i) : meter);
  // 3.20.0: a project saved before, the song starting in the middle of a bar:
  // its lead bar added, what is kept by bar a bar on, the numbers as they
  // were (the first whole bar still 1).
  if (grid.bars.length && grid.beats.length && grid.bpm > 0 && grid.beats[0] < grid.bars[0] - 0.25 * (60 / grid.bpm)) {
    const bars = [grid.beats[0], ...grid.bars];
    if (leadBeats({ ...grid, bars })) {
      grid.bars = bars;
      grid.chords = new Map([...grid.chords].map(([i, slots]) => [i + 1, slots]));
      grid.sections = shiftSections(grid.sections, 1);
      grid.notes = shiftNotes(grid.notes, 1);
      grid.offset -= 1;
    }
  }
  // 3.20.1: the chords of the lead bar as 3.20.0 wrote them (from its first
  // beat) on its beats as they are now (the last of the bar).
  grid.chords = liftLead(grid, grid.chords);
  return grid;
}

// The lead bar (3.20.0). A song that starts in the middle of a bar, its first
// bar line after its first beat, has the beats before that bar line as a bar
// of their own, bar 0, shorter than its meter: numbered 0 (the first whole
// bar is still 1), its chords written as in any bar; the metronome counts its
// beats as the last ones of a bar (src/metronome.js), and so do its slots
// (3.20.1, slotTimes(): one beat in 4/4 is beat 4; 3.20.0 had them from its
// first beat), those of the beats the song does not have (leadFrom()) empty,
// at its start, taking no chord and no word. The chart for MuseScore writes
// it as a whole bar when it has chords or words, rests on the beats the song
// does not have, and leaves it out otherwise (src/musicxml.js). buildGrid()
// makes it; readGrid() adds it to a project saved before. A bar 0 is the lead
// bar when it starts on the first beat of the song, off the bar lines of the
// first part (its anchor, tempo and meter), and bar 1 on one. How many beats
// it has; 0 when the grid has none.
export function leadBeats(grid) {
  const bars = grid.bars || [];
  const beats = grid.beats || [];
  const first = allParts(grid)[0];
  if (bars.length < 2 || !beats.length || !(first.bpm > 0)) return 0;
  const T = 60 / first.bpm;
  const B = beatsPerBar(first.meter) * T;
  const onLine = (t) => {
    const k = (t - first.at) / B;
    return Math.abs(k - Math.round(k)) * B < 0.25 * T;
  };
  if (Math.abs(bars[0] - beats[0]) > 0.25 * T || onLine(bars[0]) || !onLine(bars[1])) return 0;
  const n = Math.round((bars[1] - bars[0]) / T);
  return n > 0 && n < beatsPerBar(first.meter) ? n : 0;
}

// The first slot of the lead bar the song has (3.20.1): the slot its first
// beat falls in, its beats being the last of the bar (in 4/4, one beat: 3,
// beat 4; three beats: 1, beat 2); the slots before it are of beats the song
// does not have. 0 without a lead bar.
export function leadFrom(grid) {
  const n = leadBeats(grid);
  if (!n) return 0;
  const meter = allParts(grid)[0].meter;
  const per = beatsPerBar(meter);
  let k0 = 0;
  slotBeats(meter).forEach((b, k) => {
    if (b <= per - n) k0 = k;
  });
  return k0;
}

// The chords of the lead bar on the beats the song does not have (before
// leadFrom()), when written there (3.20.1): the one sounding on its first
// beat goes there, unless it has one of its own; the others go. As the
// chords are written (app/editor.js); the same map when there are none.
export function foldLead(grid, chords) {
  const k0 = leadFrom(grid);
  const slots = k0 ? chords.get(0) : null;
  if (!slots || !slots.slice(0, k0).some(Boolean)) return chords;
  const row = [...slots];
  const sounding = row.slice(0, k0 + 1).filter(Boolean).pop();
  for (let k = 0; k < k0; k++) row[k] = "";
  row[k0] = sounding;
  const out = new Map(chords);
  out.set(0, row);
  return out;
}

// The chords of the lead bar as 3.20.0 wrote them, from its first beat (on
// the slots from 0), moved to its beats as they are now, the last of the bar
// (leadFrom() on): there are chords on the beats the song does not have only
// then. As a project, the edits kept in the browser or a shared analysis are
// read; the same map otherwise.
export function liftLead(grid, chords) {
  const k0 = leadFrom(grid);
  const slots = k0 ? chords.get(0) : null;
  if (!slots || !slots.slice(0, k0).some(Boolean)) return chords;
  const n = slots.length;
  const row = new Array(n).fill("");
  slots.forEach((t, j) => {
    if (!t) return;
    const q = Math.min(n - 1, j + k0);
    row[q] = row[q] ? `${row[q]} ${t}` : t;
  });
  const out = new Map(chords);
  out.set(0, row);
  return out;
}

export const emptyGrid = () => ({ beats: [], bars: [], offset: 0, chords: new Map(), sections: [], notes: [], meter: "4/4", bpm: null, firstBeat: 0, parts: [], fixes: [] });

// The fixes of a grid read or kept: in order, within the song, one a place.
function cleanFixes(list, duration) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const x of list) {
    if (!x || typeof x !== "object" || !Number.isFinite(+x.at) || +x.at <= 0 || (Number.isFinite(duration) && +x.at >= duration)) continue;
    out.push({ at: +x.at, cut: x.cut === true });
  }
  out.sort((a, b) => a.at - b.at);
  return out.filter((f, k) => k === 0 || f.at - out[k - 1].at > 0.02);
}

// The length of a beat at time t (its part's).
function beatAt(grid, t) {
  const part = allParts(grid)[partAt(grid, t)];
  return part && part.bpm > 0 ? 60 / part.bpm : 0.5;
}

// The bars with the fixes made over them: a bar line added where a fix cuts
// (unless one is there, within a quarter of a beat), taken away where one
// does not. The same bars when made again (a fix made twice is made once).
function applyFixes(grid, bars) {
  let out = [...bars];
  for (const f of grid.fixes || []) {
    const tol = 0.25 * beatAt(grid, f.at);
    if (f.cut) {
      if (!out.some((t) => Math.abs(t - f.at) < tol)) {
        const i = out.findIndex((t) => t > f.at);
        if (i < 0) out.push(f.at);
        else out.splice(i, 0, f.at);
      }
    } else out = out.filter((t) => Math.abs(t - f.at) >= tol);
  }
  return out;
}

// What was kept by bar (the chords, the sections, the notes) moved to the
// bars of `next` by time: each chord to the bar and the beat it falls on
// (two on one beat share it), each section and note over the bars its own
// covered.
function moveByTime(old, next) {
  const chords = new Map();
  const n = old.bars.length;
  for (const [i, slots] of old.chords) {
    if (i < 0 || i >= n) {
      if (!chords.has(i)) chords.set(i, slots);
      continue;
    }
    const at = slotTimes(old, i);
    slots.forEach((text, k) => {
      if (!text) return;
      const t = at[Math.min(k, at.length - 1)];
      const j = barAt(next, t + 1e-6);
      if (j < 0) return;
      const q = slotAt(next, j, t);
      const row = chords.get(j) ? [...chords.get(j)] : new Array(slotCount(barMeter(next, j))).fill("");
      row[q] = row[q] ? `${row[q]} ${text}` : text;
      chords.set(j, row);
    });
  }
  const end = (i) => (i + 1 < n ? old.bars[i + 1] : old.bars[n - 1] + barLength(old, n - 1));
  const range = (list, make) => {
    const out = [];
    for (const x of list || []) {
      if (x.lo >= n) {
        out.push(x);
        continue;
      }
      const lo = Math.max(0, barAt(next, old.bars[Math.max(0, x.lo)] + 1e-6));
      const hi = barAt(next, end(Math.min(x.hi, n - 1)) - 1e-6);
      if (hi >= lo) out.push({ ...x, lo, hi });
    }
    return make(out);
  };
  return {
    chords,
    sections: range(old.sections, (l) => readSections(sectionsFields(l))),
    notes: range(old.notes, (l) => readNotes(notesFields(l))),
  };
}

// The grid with bar lines added (cut) or taken away at `changes` ([{at,
// cut}], seconds, on beats of the grid), corrected by hand (3.5.0): a new
// grid, the beats as they were, the fixes with these (a fix at the same place
// replaced), the chords, sections and notes moved by time.
export function fixBars(grid, changes) {
  let fixes = [...(grid.fixes || [])];
  for (const c of changes) {
    const tol = 0.25 * beatAt(grid, c.at);
    fixes = fixes.filter((f) => Math.abs(f.at - c.at) >= tol);
    fixes.push({ at: c.at, cut: !!c.cut });
  }
  fixes.sort((a, b) => a.at - b.at);
  const changed = { ...grid, fixes };
  const bars = applyFixes({ ...grid, fixes: changes.map((c) => ({ at: c.at, cut: !!c.cut })) }, grid.bars);
  const next = { ...changed, bars };
  return { ...next, ...moveByTime(grid, next) };
}

// The fixes of a grid but those from `from` to `to` (seconds).
export const fixesOutside = (grid, from, to) => (grid.fixes || []).filter((f) => f.at < from - 1e-6 || f.at >= to - 1e-6);

// The span of part p of a grid (its index in allParts()): [from, to) in
// seconds (the first part from 0).
export function partSpan(grid, p) {
  const parts = grid.parts || [];
  return [p === 0 ? 0 : parts[p - 1].at, p < parts.length ? parts[p].at : Infinity];
}

// Index of the bar starting nearest to `t` (-1 without bars).
export function nearestBar(bars, t) {
  if (!bars.length) return -1;
  let lo = 0;
  let hi = bars.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && t - bars[lo - 1] < bars[lo] - t ? lo - 1 : lo;
}

// What is kept by bar (the chords, the sections, the notes) moved to the
// bars of `next` by `to` (old index -> new index, or null: that bar is
// gone): the chords on the slots of their new bars' meter.
function moveByBar(old, next, to) {
  const chords = new Map();
  for (const [i, slots] of old.chords) {
    const j = to(i);
    if (j === null || chords.has(j)) continue;
    const s = toSlots(slots, barMeter(next, j));
    if (s) chords.set(j, s);
  }
  const range = (list, make) => {
    const out = [];
    for (const x of list || []) {
      let lo = to(x.lo);
      let hi = to(x.hi);
      // A bar gone at an end: the nearest one kept inside.
      for (let i = x.lo + 1; lo === null && i <= x.hi; i++) lo = to(i);
      for (let i = x.hi - 1; hi === null && i >= x.lo; i--) hi = to(i);
      if (lo === null || hi === null || hi < 0 || hi < lo) continue;
      out.push({ ...x, lo: Math.max(0, lo), hi });
    }
    return make(out);
  };
  return {
    chords,
    sections: range(old.sections, (l) => readSections(sectionsFields(l))),
    notes: range(old.notes, (l) => readNotes(notesFields(l))),
  };
}

// The first bar of each part of a grid (indexes of grid.bars; the first part
// from its first bar, 0).
function partStarts(grid) {
  const out = [0];
  for (const p of grid.parts || []) out.push(Math.max(0, nearestBar(grid.bars, p.at)));
  return out;
}

// The grid rebuilt from its anchor, tempo and meter (fields `firstBeat`,
// `bpm`, `meter` already changed; in a grid in parts, those of part `part`
// in `parts`, 3.4.0): a new grid. The chords (and the sections) stay with the
// bars they belong to, measured at the anchor, so that a bar appearing or
// vanishing at the start of the song (the anchor moved by a few hundredths,
// the tempo changed) shifts nothing; with another meter they move to its
// slots. In a grid in parts, those of each part stay with its bars, counted
// from its first bar (the first part's, from the anchor); those of the bars
// a part no longer has go. `to`: old index -> new index (or null).
export function rebuildGrid(old, duration) {
  const parts = cleanParts(old.parts || [], old, duration);
  const built = buildGrid(old.firstBeat, old.bpm, old.meter, duration, parts);
  const fixes = cleanFixes(old.fixes || [], duration);
  const beats = built.beats;
  const bars = applyFixes({ ...old, parts, fixes }, built.bars);
  const next = { ...old, beats, bars, parts, fixes };
  let shift = 0;
  const before = nearestBar(old.bars, old.firstBeat);
  const after = nearestBar(bars, old.firstBeat);
  if (before >= 0 && after >= 0) shift = after - before;
  let to;
  if (!parts.length && !(old.parts && old.parts.length)) to = (i) => i + shift;
  else {
    // Each old bar in the part of its time (the parts as they are now), its
    // place in it kept.
    const was = partStarts({ ...old, parts });
    const now = partStarts(next);
    const count = parts.length + 1;
    to = (i) => {
      const t = i >= 0 && i < old.bars.length ? old.bars[i] : null;
      const p = t === null ? (i < 0 ? 0 : count - 1) : partAt(next, t);
      const j = p === 0 ? i + shift : now[p] + (i - was[p]);
      const end = p + 1 < count ? now[p + 1] : Infinity;
      return j < (p === 0 ? -Infinity : now[p]) || j >= end ? null : j;
    };
  }
  const moved = moveByBar(old, next, to);
  const out = { ...next, ...moved, offset: old.offset - shift, shift, to };
  out.chords = foldLead(out, out.chords); // 3.20.1: none on the beats the song does not have
  return out;
}

// "Detect tempo from here" (3.4.0): the grid as it is up to `from` (the
// playhead on a beat: map.anchor), and from there on the parts of `map`
// (src/tempo.js tempoMap() {bpm, meter, anchor, parts}). The bars before stay
// (their numbers, chords, sections and notes); what was kept by bar after it
// goes to the new bar nearest in time.
export function spliceGrid(old, map, duration) {
  const from = map.anchor;
  // The parts that start before it, but one less than a bar before it (it
  // takes that one's place).
  const kept = (old.parts || []).filter((p) => p.at < from);
  while (kept.length && from < kept[kept.length - 1].at + (beatsPerBar(kept[kept.length - 1].meter) * 60) / kept[kept.length - 1].bpm) kept.pop();
  const parts = cleanParts([...kept, { at: from, bpm: map.bpm, meter: map.meter }, ...(map.parts || [])], old, duration);
  // The bars corrected by hand before the playhead stay corrected.
  const fixes = (old.fixes || []).filter((f) => f.at < from - 0.05);
  const built = buildGrid(old.firstBeat, old.bpm, old.meter, duration, parts);
  const beats = built.beats;
  const bars = applyFixes({ ...old, parts, fixes }, built.bars);
  const next = { ...old, beats, bars, parts, fixes };
  // Each new bar takes what the old bar nearest in time had, the nearest one
  // when two would come to it.
  const near = new Map();
  for (let i = 0; i < old.bars.length; i++) {
    const j = nearestBar(bars, old.bars[i]);
    if (j < 0) continue;
    const d = Math.abs(bars[j] - old.bars[i]);
    const had = near.get(j);
    if (!had || d < had.d) near.set(j, { i, d });
  }
  const back = new Map([...near].map(([j, { i }]) => [i, j]));
  const to = (i) => (back.has(i) ? back.get(i) : null);
  const out = { ...next, ...moveByBar(old, next, to), to };
  out.chords = foldLead(out, out.chords); // 3.20.1: none on the beats the song does not have
  return out;
}

// The grid fitted to a song that grew (a take recorded past its end: it goes
// on at its tempo) or went back (the bars past the end go; the chords stay
// with their bars, for when it grows again); the same grid if nothing
// changes.
export function extendGrid(grid, duration) {
  if (!grid.bars.length || !grid.beats.length || !(grid.bpm > 0)) return grid;
  // The last part's tempo and meter.
  const last = allParts(grid).pop();
  const period = 60 / last.bpm;
  const barPeriod = (METER_BEATS[last.meter] || 4) * period;
  const fit = (list, step) => {
    const out = list.filter((t) => t <= duration + 1e-9);
    const last = out.length ? out[out.length - 1] : list[0] - step;
    for (let k = 1; last + k * step <= duration + 1e-9; k++) out.push(last + k * step);
    return out;
  };
  const beats = fit(grid.beats, period);
  const bars = fit(grid.bars, barPeriod);
  const same = (a, b) => a.length === b.length && a[a.length - 1] === b[b.length - 1];
  if (same(beats, grid.beats) && same(bars, grid.bars)) return grid;
  return { ...grid, beats, bars };
}

// A grid at `bpm` in `meter`, its first bar at 0 s, over `duration` seconds:
// the one an empty project starts with.
export function newGrid(bpm, meter, duration) {
  return { ...emptyGrid(), bpm, meter, firstBeat: 0, ...buildGrid(0, bpm, meter, duration) };
}

// The edits of a grid as this browser keeps them until they are saved in the
// project: everything but the beats and the bars, which are rebuilt from them
// (`built`), or the project's own.
export function gridEdits(grid, built) {
  return {
    built: !!built,
    bpm: grid.bpm,
    meter: grid.meter,
    firstBeat: grid.firstBeat,
    parts: (grid.parts || []).map((p) => ({ ...p })),
    fixes: (grid.fixes || []).map((f) => ({ ...f })),
    offset: grid.offset,
    chords: Object.fromEntries(grid.chords),
    sections: sectionsFields(grid.sections),
    notes: notesFields(grid.notes),
    empty: !grid.bars.length,
    lead: leadBeats(grid), // 3.20.0: edits kept before it have none (applyGridEdits())
  };
}

export function applyGridEdits(grid, edits, duration) {
  if (!edits || typeof edits !== "object") return grid;
  const out = { ...grid };
  if (+edits.bpm > 0) out.bpm = +edits.bpm;
  if (METER_BEATS[edits.meter]) out.meter = edits.meter;
  if (+edits.firstBeat >= 0) out.firstBeat = +edits.firstBeat;
  if (Array.isArray(edits.parts)) out.parts = cleanParts(edits.parts, out, duration);
  else if (!out.parts) out.parts = [];
  if (Array.isArray(edits.fixes)) out.fixes = cleanFixes(edits.fixes, duration);
  else if (!out.fixes) out.fixes = [];
  if (edits.empty) {
    out.beats = [];
    out.bars = [];
  } else if (edits.built && out.bpm) {
    Object.assign(out, buildGrid(out.firstBeat, out.bpm, out.meter, duration, out.parts));
    out.bars = applyFixes(out, out.bars);
  } else if (out.fixes.length) out.bars = applyFixes(out, out.bars);
  // Edits kept before 3.20.0 (no `lead`), the grid now with its lead bar:
  // what they keep by bar a bar on, the numbers as they were.
  const on = !("lead" in edits) && leadBeats(out) > 0 ? 1 : 0;
  if (Number.isInteger(edits.offset)) out.offset = edits.offset - on;
  if (Array.isArray(edits.sections)) out.sections = shiftSections(readSections(edits.sections), on);
  if (Array.isArray(edits.notes)) out.notes = shiftNotes(readNotes(edits.notes), on);
  // The chords on the slots of their bars' meter (the bars as they are now).
  const meterOf = out.parts.length ? (i) => barMeter(out, i) : out.meter;
  if (edits.chords && typeof edits.chords === "object") out.chords = readChords(on ? Object.fromEntries(Object.entries(edits.chords).map(([i, v]) => [String(+i + on), v])) : edits.chords, meterOf);
  else if (out.meter !== grid.meter || out.parts.length) out.chords = chordsInBars(out.chords, out);
  out.chords = liftLead(out, out.chords); // 3.20.1: kept by 3.20.0, its lead bar from its first beat
  return out;
}

const r6 = (t) => Math.round(t * 1e6) / 1e6;

// The grid as manifest.music writes it: the chords of each bar as its slots.
export function musicFields(grid) {
  return {
    bpm: grid.bpm,
    time_signature: grid.meter,
    first_beat: r6(grid.firstBeat),
    beats: grid.beats.map(r6),
    bars: grid.bars.map(r6),
    bar_number_offset: grid.offset,
    chords: Object.fromEntries([...grid.chords].sort((a, b) => a[0] - b[0]).map(([k, v]) => [String(k), v])),
    sections: sectionsFields(grid.sections),
    notes: notesFields(grid.notes),
    // 3.4.0: the parts after the first, when there are any.
    ...(grid.parts && grid.parts.length ? { grid_parts: grid.parts.map((p) => ({ start: r6(p.at), bpm: p.bpm, time_signature: p.meter, ...(p.hold ? { hold: true } : {}) })) } : {}),
    // 3.5.0: the bars corrected by hand, when there are any.
    ...(grid.fixes && grid.fixes.length ? { bar_fixes: grid.fixes.map((f) => ({ time: r6(f.at), bar_line: !!f.cut })) } : {}),
  };
}

// How long bar i lasts: to the next bar; the last one as long as the one
// before it (or as the tempo says).
export function barLength(grid, i) {
  const bars = grid.bars;
  if (i + 1 < bars.length) return bars[i + 1] - bars[i];
  if (shaped(grid) && i === bars.length - 1) {
    const last = allParts(grid)[barPart(grid, i)];
    return (60 / last.bpm) * beatsPerBar(last.meter);
  }
  if (bars.length > 1) return bars[bars.length - 1] - bars[bars.length - 2];
  return grid.bpm ? (60 / grid.bpm) * beatsPerBar(grid.meter) : 2;
}

// The times the slots of bar i start at (its beats a chord may start on):
// spread over the bar, or (an irregular bar of a grid in parts, 3.4.0) on its
// part's beats, those past its end at its end; the lead bar (3.20.1), on its
// beats counted from its end.
export function slotTimes(grid, i) {
  const a = grid.bars[i];
  const len = barLength(grid, i);
  // 3.20.1: the lead bar, its beats the last of the bar: each slot on its
  // beat counted back from its end; those of the beats the song does not
  // have (before leadFrom()) at its start, with the first it has.
  const lead = i === 0 ? leadBeats(grid) : 0;
  if (lead) {
    const meter = allParts(grid)[0].meter;
    const per = beatsPerBar(meter);
    const k0 = leadFrom(grid);
    const beat = len / lead;
    return slotBeats(meter).map((b, k) => (k <= k0 ? a : a + len - (per - b) * beat));
  }
  if (shaped(grid)) {
    const shape = barShape(grid, i);
    if (shape.irregular) {
      const T = 60 / shape.bpm;
      return slotBeats(shape.meter).map((b) => Math.min(a + b * T, a + len));
    }
    const per = beatsPerBar(shape.meter);
    return slotBeats(shape.meter).map((b) => a + (len * b) / per);
  }
  const per = beatsPerBar(grid.meter);
  return slotBeats(grid.meter).map((b) => a + (len * b) / per);
}

// The slot of bar i that time t falls in (the first one before its start).
export function slotAt(grid, i, t) {
  const at = slotTimes(grid, i);
  let k = 0;
  for (let j = 1; j < at.length; j++) if (t >= at[j] - 1e-9) k = j;
  return k;
}

// The number shown on bar `index`.
export const barNumber = (grid, index) => index + 1 + grid.offset;

// Index of the last bar that starts at or before `t` (-1 before the first).
export function barAt(grid, t) {
  const bars = grid.bars;
  let lo = 0;
  let hi = bars.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid] <= t + 1e-9) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}
