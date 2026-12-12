// How EUTERIA writes the chords (3.15.0): one way for each chord, the one
// MuseScore prints from the chart (src/musicxml.js), so that the chords the
// app shows are those the chart prints. In letters and without brackets: C,
// Cm, Cdim, Caug, Csus4, Csus2, C5, C6, Cm6, C69, Cm69, C7, Cmaj7, Cm7,
// Cm7b5, Cdim7, Cm(maj7), C7#5, Cmaj7#5, C9, Cmaj9, Cm9, C11, Cm11, C13,
// Cmaj13, Cm13, C7sus4, C9sus4, C7b9, C7#9, C7b5, C7#11, C7b13, C7b9b13,
// C13#11, Cmaj7#11, Cm9b5, Cadd9, Cmadd9, C7add13, C7no3, C7alt. The notes
// altered or added come after the chord from the lowest (C7#5#9, not C7#9#5);
// brackets only where MuseScore writes them: Cm(maj7), Cm(maj9), Cdim(maj7),
// and the notes altered of a triad (C(b5), Cm(#5)).
//
// A chord typed is read whichever way it is written (m, mi, min or - for a
// minor; maj, M, Δ or ^ for a major seventh; dim, o or °; aug or +; ø; the
// notes altered in brackets, with commas, with + and - for # and b; add9, (9)
// or /9) and written again the one way. A suffix read so is its parts
// (readSuffix()): the third (major or minor), the seventh (minor, major or
// diminished) and how far the chord goes (7, 9, 11, 13), the sixth, sus, the
// notes altered (the 5th, 9th, 11th, 13th, flat or sharp), those added (2, 4,
// 9, 11, 13) and those left out (3, 5), alt. A suffix it cannot read (two
// ninths, a word of one's own) stays as it is typed, and so goes to the chart
// (as its text, which MuseScore prints as it is).

const SEVENTH_KINDS = {
  dominant: { 7: "dominant", 9: "dominant-ninth", 11: "dominant-11th", 13: "dominant-13th" },
  major: { 7: "major-seventh", 9: "major-ninth", 11: "major-11th", 13: "major-13th" },
  minor: { 7: "minor-seventh", 9: "minor-ninth", 11: "minor-11th", 13: "minor-13th" },
};

// Brackets that open and close in order.
function balanced(s) {
  let depth = 0;
  for (const ch of s) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

// The parts of a chord's suffix (what follows its root), or null when it
// cannot be read: {power, minor (the third), seventh (null, "minor", "major",
// "dim"), ext (7, 9, 11, 13; 0 without a seventh), six, sus (0, 2, 4), alt
// ({5, 9, 11, 13}: -1 flat, 1 sharp), adds (a Set of 2, 4, 9, 11, 13), no (a
// Set of 3, 5), altered (7alt)}.
export function readSuffix(suffix) {
  let s = String(suffix ?? "")
    .replace(/♭/g, "b")
    .replace(/♯/g, "#")
    .replace(/[−–]/g, "-")
    .replace(/∆/g, "Δ")
    .replace(/Ø/g, "ø")
    .replace(/\s+/g, "")
    .replace(/\[/g, "(")
    .replace(/]/g, ")");
  if (!balanced(s)) return null;
  const p = { power: false, minor: false, seventh: null, ext: 0, six: false, sus: 0, alt: {}, adds: new Set(), no: new Set(), altered: false };
  let i = 0;
  let m = null;
  const take = (re) => {
    m = re.exec(s.slice(i));
    if (m) i += m[0].length;
    return !!m;
  };
  // A note altered: once, and not the one the chord goes up to (9b9).
  const alter = (d, a) => {
    if ((p.alt[d] && p.alt[d] !== a) || d === p.ext) return false;
    p.alt[d] = a;
    return true;
  };
  const MAJ = "(?:maj|Maj|MAJ|ma|Ma|M|Δ|\\^)";
  // The third, and the seventh when the quality brings it.
  if (/^5$/.test(s)) {
    p.power = true;
    return p;
  }
  if (take(/^ø(7|9|11|13)?/)) {
    p.minor = true;
    p.seventh = "minor";
    p.ext = m[1] ? +m[1] : 7;
    p.alt[5] = -1;
  } else if (take(/^(?:dim|o(?!mit)|°)7/)) {
    p.minor = true;
    p.seventh = "dim";
    p.ext = 7;
    p.alt[5] = -1;
  } else if (take(/^(?:dim|o(?!mit)|°)/)) {
    p.minor = true;
    p.alt[5] = -1;
  } else if (take(/^(?:aug|\+)/)) {
    p.alt[5] = 1;
  } else if (take(new RegExp(`^(?:min|mi|m|-)\\(?${MAJ}(7|9|11|13)\\)?`))) {
    p.minor = true;
    p.seventh = "major";
    p.ext = +m[1];
  } else if (take(/^(?:min|mi|m(?!aj|a(?:\d|$))|-)/)) {
    p.minor = true;
  } else if (take(new RegExp(`^${MAJ}(7|9|11|13)`))) {
    p.seventh = "major";
    p.ext = +m[1];
  } else if (take(/^(?:Δ|\^)(?!\d)/)) {
    p.seventh = "major";
    p.ext = 7;
  } else take(/^(?:maj|Maj|MAJ|ma|Ma|M)(?!\d)/); // the major triad, said
  // The sixth or the seventh, right after.
  if (!p.seventh) {
    if (take(/^6/)) p.six = true;
    else if (take(new RegExp(`^\\(?${MAJ}(7|9|11|13)\\)?`))) {
      p.seventh = "major";
      p.ext = +m[1];
    } else if (take(/^(7|9|11|13)/)) {
      // dim9 and the like: not a chord read here.
      if (p.alt[5] === -1) return null;
      p.seventh = "minor";
      p.ext = +m[1];
    }
  }
  // What follows, in any order; brackets, commas and slashes between.
  while (i < s.length) {
    if (take(/^[(),./]/)) continue;
    if (take(/^sus(2|4)?/)) {
      if (p.sus) return null;
      p.sus = m[1] ? +m[1] : 4;
    } else if (take(/^add([#b+-]?)(2|4|9|11|13)/)) {
      if (m[1]) {
        if (!alter(+m[2], m[1] === "#" || m[1] === "+" ? 1 : -1)) return null;
      } else p.adds.add(+m[2]);
    } else if (take(/^(?:no|omit)(3|5)/)) p.no.add(+m[1]);
    else if (take(/^alt/)) p.altered = true;
    else if (take(/^([#b+-])(5|9|11|13)/)) {
      if (!alter(+m[2], m[1] === "#" || m[1] === "+" ? 1 : -1)) return null;
    } else if (take(/^(?:aug|\+)(?!\d)/)) {
      if (!alter(5, 1)) return null;
    } else if (take(/^(13|11|9|7|6|4|2)/)) {
      const d = +m[1];
      if (d === 7) {
        // Csus7: the seventh after the sus.
        if (p.seventh || p.six) return null;
        p.seventh = "minor";
        p.ext = 7;
      } else if (d === 6) {
        if (p.seventh) p.adds.add(13);
        else if (p.six) return null;
        else p.six = true;
      } else if (p.seventh && (d === 9 || ((d === 11 || d === 13) && p.ext >= 9))) {
        // 7(9) is a ninth, 9(13) a thirteenth; 7(13) a seventh with the 13th added.
        if (p.alt[d]) return null;
        p.ext = Math.max(p.ext, d);
      } else p.adds.add(d);
    } else return null;
  }
  // What does not go together.
  if (p.sus && (p.minor || p.alt[5] || p.seventh === "dim")) return null;
  if (p.altered && (p.seventh !== "minor" || p.ext !== 7 || p.minor || p.six || p.sus)) return null;
  if (p.six && (p.seventh || p.alt[5])) return null;
  if (p.seventh === "dim" && p.ext !== 7) return null;
  for (const d of [9, 11, 13]) if (p.adds.has(d) && (p.alt[d] || (p.seventh && d <= p.ext))) p.adds.delete(d);
  if (p.no.has(3) && (p.adds.has(2) || p.adds.has(4))) return null; // MuseScore writes those as sus
  if (p.altered && (Object.keys(p.alt).length || p.adds.size || p.no.size)) return null;
  return p;
}

// The chord itself, before the notes altered or added: its quality, seventh
// and how far it goes ("" for a major triad), and the fifth it leaves to them
// (dim and aug take theirs in).
function body(p) {
  let five = p.alt[5] || 0;
  let base;
  if (p.power) base = "5";
  else if (p.seventh === "dim") {
    base = "dim7";
    five = 0;
  } else if (p.minor && five === -1 && !p.seventh && !p.six) {
    base = "dim";
    five = 0;
  } else if (p.minor && five === -1 && p.seventh === "major" && p.ext === 7) {
    base = "dim(maj7)";
    five = 0;
  } else if (!p.minor && five === 1 && !p.seventh && !p.six && !p.sus) {
    base = "aug";
    five = 0;
  } else if (p.six) base = (p.minor ? "m6" : "6") + (p.adds.has(9) ? "9" : "");
  else if (p.sus) base = (p.seventh === "minor" ? String(p.ext) : p.seventh === "major" ? `maj${p.ext}` : "") + `sus${p.sus}`;
  else if (p.seventh === "minor") base = (p.minor ? "m" : "") + p.ext;
  else if (p.seventh === "major") base = p.minor ? `m(maj${p.ext})` : `maj${p.ext}`;
  else base = p.minor ? "m" : "";
  return { base, five };
}

// The notes altered, added and left out, from the lowest: ["#5", "b9",
// "add13", "no5", "alt"].
function marks(p, five) {
  const out = [];
  for (const d of [2, 4, 5, 9, 11, 13]) {
    const a = d === 5 ? five : p.alt[d] || 0;
    if (a) out.push((a < 0 ? "b" : "#") + d);
    else if (p.adds.has(d) && !(d === 9 && p.six)) out.push(`add${d}`);
  }
  for (const d of [3, 5]) if (p.no.has(d)) out.push(`no${d}`);
  if (p.altered) out.push("alt");
  return out;
}

// The parts written the one way. glyphs: the flats and sharps as ♭ and ♯ (a
// chord typed so).
export function spellParts(p, glyphs = false) {
  const { base, five } = body(p);
  const list = marks(p, five);
  let tail = list.join("");
  // MuseScore brackets the notes altered of a chord without a seventh, a
  // sixth or a sus (C(b5), Cm(#5), Cdim(b9); Csus4b9).
  if (!p.power && !p.seventh && !p.six && !p.sus && list.length && /^[b#]/.test(list[0])) tail = `(${tail})`;
  if (glyphs) tail = tail.replace(/b(?=\d)/g, "♭").replace(/#/g, "♯");
  return base + tail;
}

// A suffix written the one way; one it cannot read, as it is.
export function spellSuffix(suffix, glyphs = false) {
  const p = readSuffix(suffix);
  return p ? spellParts(p, glyphs) : String(suffix ?? "");
}

// A chord's parts as the chart writes them (MusicXML), so that MuseScore
// prints the chord as spellParts() writes it: {kind, text (the text of the
// kind), degrees: [{value, alter, type}]}, or null when MuseScore would print
// it otherwise (Cm(maj9), Cdim(maj7), C7alt, Cmaj7sus4): then the chord goes
// as its text (the kind "other"). The kind's text is the chord itself, the
// notes altered and added follow as degrees (the 5th altered, the others
// added, as MuseScore writes them), so that it writes them after it.
export function xmlParts(p) {
  if (!p || p.altered) return null;
  if (p.power) return Object.keys(p.alt).length || p.adds.size || p.no.size ? null : { kind: "power", text: "5", degrees: [] };
  let five = p.alt[5] || 0;
  let kind;
  let text;
  const degrees = [];
  if (p.seventh === "dim") {
    kind = "diminished-seventh";
    text = "dim7";
    five = 0;
  } else if (p.minor && five === -1 && !p.seventh && !p.six) {
    kind = "diminished";
    text = "dim";
    five = 0;
  } else if (p.minor && five === -1 && p.seventh === "major") return null;
  else if (!p.minor && five === 1 && !p.seventh && !p.six && !p.sus) {
    kind = "augmented";
    text = "aug";
    five = 0;
  } else if (p.six) {
    kind = p.minor ? "minor-sixth" : "major-sixth";
    text = p.minor ? "m6" : "6";
    // C69: the sixth and the 9th added, which MuseScore writes 69.
    if (p.adds.has(9)) degrees.push({ value: 9, alter: 0, type: "add" });
  } else if (p.sus) {
    if (p.seventh === "major") return null;
    // MuseScore takes a 9th, 11th or 13th added to a sus with a seventh as how far it goes.
    if (p.seventh && [9, 11, 13].some((d) => p.adds.has(d))) return null;
    kind = p.sus === 2 ? "suspended-second" : "suspended-fourth";
    text = `sus${p.sus}`;
    if (p.seventh) for (const v of [7, 9, 11, 13]) if (v <= p.ext) degrees.push({ value: v, alter: 0, type: "add" });
  } else if (p.seventh === "minor") {
    // Cm7b5 alone: half-diminished. With more (Cm7b5b9): a minor seventh, its
    // 5th lowered, as MuseScore writes the others after m7b5 in brackets.
    if (p.minor && p.ext === 7 && five === -1 && marks(p, 0).length === 0) {
      kind = "half-diminished";
      text = "m7b5";
      five = 0;
    } else {
      kind = SEVENTH_KINDS[p.minor ? "minor" : "dominant"][p.ext];
      text = (p.minor ? "m" : "") + p.ext;
    }
  } else if (p.seventh === "major") {
    if (p.minor) {
      // Cm(maj7) alone: MuseScore writes any more of it otherwise.
      if (p.ext !== 7 || five || marks(p, 0).length) return null;
      kind = "major-minor";
      text = "m(maj7)";
    } else {
      kind = SEVENTH_KINDS.major[p.ext];
      text = `maj${p.ext}`;
    }
  } else {
    kind = p.minor ? "minor" : "major";
    text = p.minor ? "m" : "";
  }
  for (const d of [2, 4, 5, 9, 11, 13]) {
    const a = d === 5 ? five : p.alt[d] || 0;
    if (a) degrees.push({ value: d, alter: a, type: d === 5 ? "alter" : "add" });
    else if (p.adds.has(d) && !(d === 9 && p.six)) degrees.push({ value: d, alter: 0, type: "add" });
  }
  for (const d of [3, 5]) if (p.no.has(d)) degrees.push({ value: d, alter: 0, type: "subtract" });
  return { kind, text, degrees };
}
