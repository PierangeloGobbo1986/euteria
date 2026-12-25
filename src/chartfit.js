// The lines of the chord chart as MuseScore 4 lays them out (3.8.0): the
// width a line of measures takes in MuseScore 4 at its default style (staff
// space 1.75 mm, A4, 15 mm margins: 180 mm of line), so that the chart starts
// its lines where MuseScore keeps them whole (src/musicxml.js). MuseScore puts
// a measure on a new line by itself when the line with it is wider than the
// page, and a measure alone on a line is then stretched across the page.
//
// The widths follow MuseScore's own spacing (horizontalspacing.cpp in
// MuseScore 4.7): a quarter note 3.5 staff spaces, longer and shorter notes
// 1.5 times as much for each doubling; the words of a note centred under it in
// Edwin 10 pt, a note moved right until its words clear those of the notes
// before it (in its measure and the one before) by 0.25 spaces, the move shared
// among the notes between; chord symbols centred over their note, 0.5 spaces
// apart. Checked against MuseScore 4 on 66 lines of three charts printed (the
// lines it kept whole and those it broke): the same, every one.

const SP_PT = (1.75 / 25.4) * 72; // a staff space in points
export const LINE_SPACES = 510.236 / SP_PT; // the line: 180 mm, 102.86 spaces

// Edwin Roman (the text font of MuseScore 4; SIL Open Font License), the
// advance of each character from U+0020 to U+017F in 1/1000 em (0: none).
const EDWIN_FROM = 0x20;
const EDWIN = [
  278, 296, 389, 556, 556, 833, 815, 204, 333, 333, 500, 606, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 606, 606, 606, 444, 737, 722, 722, 722, 778, 722, 667, 778, 833, 407, 556, 778, 667, 944, 815, 778,
  667, 778, 722, 630, 667, 815, 722, 981, 704, 704, 611, 333, 606, 333, 606, 500, 333, 556, 556, 444, 574, 500, 333, 537,
  611, 315, 296, 593, 315, 889, 611, 500, 574, 556, 444, 463, 389, 611, 537, 778, 537, 537, 481, 333, 606, 333, 606, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 278, 296, 556, 556, 556, 556, 606, 500, 333, 737, 334, 426, 606, 333, 737, 333,
  400, 606, 333, 333, 333, 611, 606, 278, 333, 333, 300, 426, 834, 834, 834, 444, 722, 722, 722, 722, 722, 722, 1000, 722,
  722, 722, 722, 722, 407, 407, 407, 407, 778, 815, 778, 778, 778, 778, 778, 606, 778, 815, 815, 815, 815, 704, 667, 574,
  556, 556, 556, 556, 556, 556, 796, 444, 500, 500, 500, 500, 315, 315, 315, 315, 500, 611, 500, 500, 500, 500, 500, 606,
  500, 611, 611, 611, 611, 537, 574, 537, 722, 556, 722, 556, 722, 556, 722, 444, 722, 444, 722, 444, 722, 444, 778, 664,
  778, 574, 722, 500, 722, 500, 722, 500, 722, 500, 722, 500, 778, 537, 778, 537, 778, 537, 778, 537, 833, 611, 833, 611,
  407, 315, 407, 315, 407, 315, 407, 315, 407, 315, 963, 581, 556, 296, 778, 593, 593, 667, 315, 667, 315, 667, 400, 667,
  315, 667, 315, 815, 611, 815, 611, 815, 611, 713, 815, 559, 778, 500, 778, 500, 778, 500, 1000, 833, 722, 444, 722, 444,
  722, 444, 630, 463, 630, 463, 630, 463, 630, 463, 667, 389, 667, 389, 667, 389, 815, 611, 815, 611, 815, 611, 815, 611,
  815, 611, 815, 611, 981, 778, 704, 537, 704, 611, 481, 611, 481, 611, 481, 333,
];
const EDWIN_MORE = { 0x2018: 204, 0x2019: 204, 0x201c: 389, 0x201d: 389, 0x2013: 556, 0x2014: 1000, 0x2026: 1000 };
const EDWIN_AVERAGE = 558;

// The width of a text in Edwin at size pt, in staff spaces.
export function textSpaces(text, pt = 10) {
  let units = 0;
  for (const ch of String(text)) {
    const c = ch.codePointAt(0);
    let w = c >= EDWIN_FROM && c - EDWIN_FROM < EDWIN.length ? EDWIN[c - EDWIN_FROM] : EDWIN_MORE[c];
    if (!(w > 0)) w = EDWIN_AVERAGE;
    units += w;
  }
  return ((units / 1000) * pt) / SP_PT;
}

// The width of a chord symbol as MuseScore writes it (its flats and sharps
// from the music font), in staff spaces.
export function chordSpaces(text) {
  let w = 0;
  for (const ch of String(text)) w += ch === "♭" || ch === "♯" ? 0.97 : textSpaces(ch);
  return w;
}

const QUARTER = 3.5; // the space of a quarter note
const SLOPE = 1.5; // for each doubling of the length
const NOTEHEAD = 2.127; // the slash
const BAR_GAP = 1.84; // a bar line between two measures of a line
const BAR_TAIL = 0.4; // the space before the bar line at the end of a line
const REPEAT_SIGN = 1.6; // the dots and the thick line of a repeat sign
const LYRICS_GAP = 0.25;
const CHORDS_GAP = 0.5;
const BARLINE = { "": 0.17, "light-light": 0.71, "light-heavy": 1.07, "heavy-light": 1.07 };
const TIME_DIGIT = { 1: 1.2, 2: 1.568, 3: 1.516, 4: 1.828, 5: 1.6, 6: 1.608, 7: 1.5, 8: 1.632, 9: 1.6, 0: 1.6 };

// The space of a note of the given length in quarter notes.
export const noteSpaces = (quarters) => QUARTER * Math.pow(SLOPE, Math.log2(quarters));

function timeSpaces(time) {
  const digits = (s) => String(s).split("").reduce((t, d) => t + (TIME_DIGIT[d] || 1.6), 0);
  return Math.max(digits(time[0]), digits(time[1]));
}

// The space before the first note of a line: clef, key signature (fifths),
// on the first line its indent and the time signature ([beats, type]).
export function headerSpaces(fifths, first, time) {
  let w = 0.75 + 2.56; // the margin and the treble clef
  const n = Math.abs(fifths || 0);
  if (n) w += 0.75 + n * (fifths > 0 ? 0.976 : 0.848) + (n - 1) * 0.11;
  if (first) w += 5 + (time ? timeSpaces(time) + 0.38 : 0);
  else if (time) w += timeSpaces(time) + 0.38;
  return w + 2.07;
}

// The words of a note from its x: centred under the slash; a verse number
// ("1. ") hangs left of it.
function lyricBox(text, pt) {
  const half = NOTEHEAD / 2;
  const number = /^(\d+\.\s*)/.exec(text);
  if (number) return [-textSpaces(number[1], pt), textSpaces(text.slice(number[1].length), pt)];
  const w = textSpaces(text, pt);
  return [half - w / 2, half + w / 2];
}

// The width of a line of measures in MuseScore 4, in staff spaces. measures:
// [{ notes: [{ quarters, words: [text of each line of words or null],
// chord: text or null }], time (a time signature written in it, not the
// first), bar (its closing bar line: "", "light-light", "light-heavy"),
// repeatStart, repeatEnd }]; header: headerSpaces().
export function lineSpaces(measures, header, pt = 10) {
  const placed = []; // { x, m, words: [[left, right] by line], chord: [left, right] }
  let xCur = header;
  let first = true;
  measures.forEach((measure, mi) => {
    if (mi === 0 && measure.repeatStart) xCur += REPEAT_SIGN;
    if (mi > 0) {
      const before = measures[mi - 1];
      xCur += BAR_GAP + (BARLINE[before.bar || ""] || 0.17) - 0.17;
      if (before.repeatEnd) xCur += REPEAT_SIGN;
      if (measure.repeatStart) xCur += REPEAT_SIGN;
      if (measure.time) xCur += timeSpaces(measure.time) + 1.0;
    }
    for (const note of measure.notes) {
      const words = (note.words || []).map((t) => (t ? lyricBox(t, pt) : null));
      const cw = note.chord ? chordSpaces(note.chord) : 0;
      const chord = note.chord ? [NOTEHEAD / 2 - cw / 2, NOTEHEAD / 2 + cw / 2] : null;
      if (first) for (const b of words) if (b) xCur = Math.max(xCur, -b[0]); // not left of the line
      let count = 0;
      for (let p = placed.length - 1; p >= 0; p--) {
        const prev = placed[p];
        if (prev.m < mi - 1) break;
        count++;
        let need = -Infinity;
        words.forEach((b, r) => {
          const a = prev.words[r];
          if (a && b) need = Math.max(need, prev.x + a[1] - b[0] + LYRICS_GAP);
        });
        if (prev.chord && chord) need = Math.max(need, prev.x + prev.chord[1] - chord[0] + CHORDS_GAP);
        if (need > xCur) {
          const step = (need - xCur) / count;
          let move = step;
          for (let q = p + 1; q < placed.length; q++) {
            placed[q].x += move;
            move += step;
          }
          xCur = need;
        }
      }
      placed.push({ x: xCur, m: mi, words, chord });
      first = false;
      xCur += noteSpaces(note.quarters);
    }
  });
  const last = measures[measures.length - 1];
  return xCur + BAR_TAIL + (BARLINE[last.bar || ""] || 0.17) + (last.repeatEnd ? REPEAT_SIGN / 2 : 0);
}

const MARGIN = 1; // spaces kept free on each line, for what the widths miss

// The lines of a chart: each section (a group of the plan) starts a line.
// Spread (even, Optimize): each section cut into lines of at most cap
// measures, none wider than MuseScore's line, none shorter than least
// measures where that can be (else 3, 2, 1), the fewest lines, the shortest
// as long as can be, then as even as can be; a section shorter than least
// ends the line before it when it fits there, or else is cut with the
// section before it (the first, with the one after it); 3.18.0: neither
// when one of them has a repeat on one line, which keeps it. 3.19.0: a
// section that opens with the repeat of its cell has the repeat on lines of
// its own, one bar after it at the end of its last line, more bars on the
// next (cutCell()); before it, an intro of one bar goes in front of its first
// line where it fits there, an intro of more bars on a line of its own.
// 3.19.1: sections with the same music go to a new line at the same points.
// Not spread (as before 3.8.0): a new line at each named section and after
// cap measures, or before a measure that does not fit.
// widthOf(a, b): the width of the measures a..b of the plan as a line.
// Returns the plan indices that start a line (not the first).
export const LEAST_MEASURES = 4;
export function fitLines(plan, cap, widthOf, { even = true, least = LEAST_MEASURES } = {}) {
  const firstFull = plan.length && plan[0].pickup ? 1 : 0;
  const fits = (a, b) => fitsLine(plan, widthOf, a, b);
  if (!even) {
    const breaks = new Set();
    let start = firstFull;
    for (let k = firstFull + 1; k < plan.length; k++) {
      if (plan[k].sectionStart || k - start >= cap || !fits(start, k)) {
        breaks.add(k);
        start = k;
      }
    }
    return breaks;
  }
  least = Math.max(1, Math.min(least, cap));
  const sections = []; // [lo, hi]
  for (let k = firstFull; k < plan.length; ) {
    let end = k;
    while (end + 1 < plan.length && plan[end + 1].group === plan[k].group) end++;
    sections.push([k, end]);
    k = end + 1;
  }
  // 3.18.0: a section with a repeat that fits on a line (its cell between
  // repeat signs, the bars after it) keeps that line to itself: no short
  // section goes on it, nor it on another's. A longer one is cut into lines
  // as before, and shares them as before.
  const own = (lo, hi) => plan.slice(lo, hi + 1).some((m) => m.fold != null) && cutCell(plan, lo, hi, cap, least, fits).length === 1;
  // 3.19.0: an intro of one bar goes in front of the first line of the
  // section after it, when that opens with a repeat and the bar fits there
  // (the line one measure more than cap at most); an intro of more bars is
  // not cut with a repeat (below): it has a line of its own.
  let intro = null;
  if (sections.length > 1 && sections[0][1] === sections[0][0] && plan[sections[1][0]].repeatStart) {
    const [a] = sections[0];
    const first = cutCell(plan, sections[1][0], sections[1][1], cap, least, fits)[0];
    if (first[1] - a + 1 <= cap + 1 && fits(a, first[1])) intro = sections.shift();
  }
  if (sections.length > 1 && sections[0][1] - sections[0][0] + 1 < least && !own(...sections[0]) && !own(...sections[1]) && !plan[sections[1][0]].repeatStart) sections.splice(0, 2, [sections[0][0], sections[1][1]]);
  const runs = []; // the runs of measures cut into lines: { lo, hi, own, lines: [[first, last]] }
  for (const [lo, hi] of sections) {
    const before = runs[runs.length - 1];
    if (hi - lo + 1 < least && before && !before.own && !own(lo, hi)) {
      const last = before.lines[before.lines.length - 1];
      if (hi - last[0] + 1 <= cap && fits(last[0], hi)) {
        last[1] = hi;
        before.hi = hi;
      } else {
        before.hi = hi;
        before.lines = cutCell(plan, before.lo, hi, cap, least, fits);
      }
      continue;
    }
    runs.push({ lo, hi, own: own(lo, hi), lines: cutCell(plan, lo, hi, cap, least, fits) });
  }
  // 3.19.1: sections with the same music (the same bars, measure by measure:
  // chords, meter, tempo; plan[k].sig) go to a new line at the same points,
  // the cut that fits all of them: a verse with one verse of words under it
  // as the verses before it with two, written once. The section after a
  // pickup, which has it on its first line, is left to itself.
  const single = (r) => sections.some(([a, b]) => a === r.lo && b === r.hi);
  const music = (r) => plan.slice(r.lo, r.hi + 1).map((m) => m.sig).join("|");
  const alike = new Map();
  for (const r of runs) {
    if (!single(r) || r.hi === r.lo || (firstFull > 0 && r.lo === firstFull)) continue;
    const k = music(r);
    if (!alike.has(k)) alike.set(k, []);
    alike.get(k).push(r);
  }
  for (const group of alike.values()) {
    if (group.length < 2) continue;
    const [g] = group;
    const at = (r, a) => r.lo + a - g.lo;
    const all = (a, b) => group.every((r) => fits(at(r, a), at(r, b)));
    const lines = cutCell(plan, g.lo, g.hi, cap, least, all);
    for (const r of group) r.lines = lines.map(([a, b]) => [at(r, a), at(r, b)]);
  }
  if (intro) {
    const first = runs[0].lines[0];
    if (first[1] - intro[0] + 1 <= cap + 1 && fits(intro[0], first[1])) first[0] = intro[0];
    else runs.unshift({ lo: intro[0], hi: intro[1], own: false, lines: [[intro[0], intro[1]]] });
  }
  const breaks = new Set();
  for (const run of runs) for (const [a] of run.lines) if (a > firstFull) breaks.add(a);
  return breaks;
}

// How many lines the measures lo..hi of a plan take, cut as fitLines() cuts
// a section.
export function runLines(plan, lo, hi, cap, widthOf, { even = true, least = LEAST_MEASURES } = {}) {
  const fits = (a, b) => fitsLine(plan, widthOf, a, b);
  return (even ? cutCell(plan, lo, hi, cap, Math.max(1, Math.min(least, cap)), fits) : fillRun(lo, hi, cap, fits)).length;
}

// Whether the measures a..b of a plan fit on one line, no wider than
// MuseScore's (the first full measure with the pickup before it; 3.19.0).
export function fitsLine(plan, widthOf, a, b) {
  const firstFull = plan.length && plan[0].pickup ? 1 : 0;
  return widthOf(a === firstFull ? 0 : a, b) <= LINE_SPACES - MARGIN;
}

// A run that opens with the repeat of a cell (3.19.0): the repeat (its
// endings too) on lines of its own; after it, one bar at the end of its last
// line where it fits (the line one measure more than cap at most), more bars
// on lines of their own. Any other run as cutRun() cuts it.
function cutCell(plan, lo, hi, cap, least, fits) {
  if (!plan[lo].repeatStart) return cutRun(lo, hi, cap, least, fits);
  let end = lo;
  while (end < hi && plan[end + 1].fold === plan[lo].fold) end++;
  if (end >= hi) return cutRun(lo, hi, cap, least, fits);
  const lines = cutRun(lo, end, cap, least, fits);
  const last = lines[lines.length - 1];
  if (hi === end + 1 && hi - last[0] + 1 <= cap + 1 && fits(last[0], hi)) last[1] = hi;
  else lines.push(...cutRun(end + 1, hi, cap, least, fits));
  return lines;
}

// The measures lo..hi as lines of cap measures, each cut where it fits.
function fillRun(lo, hi, cap, fits) {
  const lines = [];
  for (let at = lo; at <= hi; ) {
    let n = Math.min(cap, hi - at + 1);
    while (n > 1 && !fits(at, at + n - 1)) n--;
    lines.push([at, at + n - 1]);
    at += n;
  }
  return lines;
}

// The measures lo..hi as lines [[first, last]]: least measures a line at
// least where that can be, else fewer; a measure too wide for a line alone
// on its own.
function cutRun(lo, hi, cap, least, fits) {
  let sizes = null;
  for (let min = Math.min(least, hi - lo + 1); min >= 1 && !sizes; min--) sizes = cutSection(lo, hi, cap, min, fits);
  if (!sizes) sizes = cutSection(lo, hi, cap, 1, (a, b) => a === b || fits(a, b));
  const lines = [];
  let at = lo;
  for (const n of sizes) {
    lines.push([at, at + n - 1]);
    at += n;
  }
  return lines;
}

// The measures lo..hi cut into lines of min..cap measures that fit: the
// fewest lines, then the shortest as long as can be, then the most even, the
// longer lines first; null if none.
function cutSection(lo, hi, cap, min, fits) {
  const best = new Map();
  const solve = (a) => {
    if (a > hi) return { lines: 0, shortest: Infinity, square: 0, sizes: [] };
    if (best.has(a)) return best.get(a);
    let found = null;
    for (let n = Math.min(cap, hi - a + 1); n >= min; n--) {
      if (a + n - 1 < hi && hi - (a + n) + 1 < min) continue;
      if (!fits(a, a + n - 1)) continue;
      const rest = solve(a + n);
      if (!rest) continue;
      const option = { lines: rest.lines + 1, shortest: Math.min(rest.shortest, n), square: rest.square + n * n, sizes: [n, ...rest.sizes] };
      if (!found || better(option, found)) found = option;
    }
    best.set(a, found);
    return found;
  };
  const r = solve(lo);
  return r ? r.sizes : null;
}
const better = (a, b) => a.lines < b.lines || (a.lines === b.lines && (a.shortest > b.shortest || (a.shortest === b.shortest && a.square < b.square)));
