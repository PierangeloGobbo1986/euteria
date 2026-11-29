// The grid of a song made from the beats and downbeats the tempo detection
// found (src/beats-worker.js).
//
// gridFromBeats(): one tempo for the whole song, the beats fitted on a
// straight line (beat k at a + k T); the meter, from the number of beats
// between downbeats seen most often; the anchor, a bar start on that line
// near the first downbeat. The line is fitted first on the middle of the
// song and then widened step by step, each beat numbered by the line of the
// step before: a beat missed, a spurious one, or a tempo drifting slowly do
// not shift the numbering; `driftMs` says how far the beats stray from it.
//
// tempoMap() (3.4.0): the grid in parts, each with its tempo, meter and
// first bar line, so that a live recording is followed where the band
// speeds up or slows down, stops longer, plays a bar more or less, or goes
// into another meter (a 3/4 interlude in a 4/4 song). The beats are
// numbered one after the other; a part is a run of them on one straight
// line, its bar lines every 3 or 4 of them (in 6/8, the song's), and the
// parts are those that explain the beats and the downbeats best at the
// least cost (a dynamic programme over the downbeats, where a part may
// start): a beat off its part's line costs (up to a cap), a downbeat off its
// part's bar lines, a bar line without a downbeat, a part in another meter,
// a new part. A song whose beats are steady stays one part; one whose beats
// stray from beat to beat (the model unsure) too. From the playhead
// (`from`): what comes before it stays, a bar starts there (on the beat
// found nearest), and the parts are found from there on.

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? s[(n - 1) >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

function mode(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  let best = null;
  let count = 0;
  for (const [v, c] of counts) if (c > count || (c === count && v < best)) [best, count] = [v, c];
  return { value: best, share: values.length ? count / values.length : 0 };
}

// Least squares fit of t = a + T k.
function fitLine(points) {
  const n = points.length;
  let sk = 0;
  let st = 0;
  let skk = 0;
  let skt = 0;
  for (const { k, t } of points) {
    sk += k;
    st += t;
    skk += k * k;
    skt += k * t;
  }
  const den = n * skk - sk * sk;
  if (n < 2 || !(den > 0)) return null;
  const T = (n * skt - sk * st) / den;
  return { a: (st - T * sk) / n, T };
}

// The beats of [lo, hi] numbered by `line` (the nearest whole k), those
// within `tol` periods of it, one per number (the nearest).
function numbered(beats, lo, hi, line, tol) {
  const byK = new Map();
  for (let i = lo; i <= hi; i++) {
    const t = beats[i];
    const k = Math.round((t - line.a) / line.T);
    const off = Math.abs(t - (line.a + k * line.T));
    if (off > tol * line.T) continue;
    const had = byK.get(k);
    if (!had || off < had.off) byK.set(k, { k, t, off });
  }
  return [...byK.values()];
}

// The meters of EUTERIA's grid, from the beats in a bar: two beats are
// taken as the dotted quarters of a 6/8 (the grid counts its eighths).
function meterFor(perBar) {
  if (perBar === 3) return { meter: "3/4", sub: 1 };
  if (perBar === 2) return { meter: "6/8", sub: 3 };
  if (perBar === 6) return { meter: "6/8", sub: 1 };
  return { meter: "4/4", sub: 1 };
}

const r3 = (x) => Math.round(x * 1000) / 1000;

// beats, downbeats: times in seconds; duration of the song. Null when there
// are too few beats to tell a tempo.
export function gridFromBeats(beatTimes, downbeatTimes, duration) {
  const beats = [...beatTimes].filter((t) => t >= 0 && t <= duration).sort((a, b) => a - b);
  const n = beats.length;
  if (n < 8) return null;
  const T0 = median(beats.slice(1).map((t, i) => t - beats[i]));
  if (!(T0 > 0)) return null;

  // The middle of the song first, then wider and wider.
  const mid = n >> 1;
  let lo = Math.max(0, mid - 8);
  let hi = Math.min(n - 1, mid + 8);
  let line = { a: beats[mid], T: T0 };
  for (;;) {
    const pts = numbered(beats, lo, hi, line, 0.3);
    const fitted = pts.length >= 4 ? fitLine(pts) : null;
    if (fitted && fitted.T > 0) line = fitted;
    if (lo === 0 && hi === n - 1) break;
    const grow = Math.max(4, Math.ceil((hi - lo + 1) * 0.25));
    lo = Math.max(0, lo - grow);
    hi = Math.min(n - 1, hi + grow);
  }
  // The whole song, the beats far from the line left out.
  let pts = numbered(beats, 0, n - 1, line, 0.3);
  for (const tol of [0.25, 0.2]) {
    const fitted = fitLine(pts);
    if (!fitted || !(fitted.T > 0)) return null;
    line = fitted;
    pts = numbered(beats, 0, n - 1, line, tol);
  }
  if (pts.length < 8) return null;
  const fitted = fitLine(pts);
  if (fitted && fitted.T > 0) line = fitted;
  const { a, T } = line;
  const offs = pts.map((p) => Math.abs(p.t - (a + p.k * T))).sort((x, y) => x - y);
  const p95 = offs[Math.min(offs.length - 1, Math.floor(offs.length * 0.95))];

  // The downbeats numbered on the line.
  const downs = [...downbeatTimes].filter((t) => t >= 0 && t <= duration).sort((x, y) => x - y);
  const dk = [...new Set(downs.map((t) => Math.round((t - a) / T)))].sort((x, y) => x - y);
  let perBar = 4;
  let agreement = 0;
  if (dk.length >= 2) {
    const gaps = dk.slice(1).map((v, i) => v - dk[i]).filter((g) => g >= 2 && g <= 8);
    if (gaps.length) ({ value: perBar, share: agreement } = mode(gaps));
  }
  const { meter, sub } = meterFor(perBar);
  // The bar starts: the numbers with the remainder most downbeats have; the
  // anchor is the one at or before the first downbeat (or the first beat).
  const rem = (v) => ((v % perBar) + perBar) % perBar;
  const phase = dk.length ? mode(dk.map(rem)).value : rem(pts[0].k);
  let first = dk.length ? dk[0] : pts[0].k;
  first -= rem(first - phase);
  let anchor = a + T * first;
  while (anchor < 0) anchor += perBar * T;
  return {
    bpm: r3((60 / T) * sub),
    meter,
    anchor: Math.round(anchor * 1e6) / 1e6,
    beatsPerBar: perBar,
    quality: {
      beats: n,
      used: pts.length,
      driftMs: Math.round(p95 * 1000),
      downbeatAgreement: Math.round(agreement * 100) / 100,
    },
  };
}

// ----- the tempo map (3.4.0) -----------------------------------------------------------

// What the parts cost, in squared errors of a beat over SIGMA (a beat found
// is that far from where it falls, at most, on a steady recording).
const SIGMA = 0.06; // beats
const CAP = 0.3; // beats: a beat further off costs as much as one this far
const COST_OFF = 3; // a downbeat found off its part's bar lines
const COST_MISS = 0.6; // a bar line of a part without a downbeat found on it
const COST_METER = 10; // a part in another meter than the song's
const COST_PART = 14; // a new part
const COST_ODD = 2; // and a bar longer or shorter before it (it starts off the bar lines)
const MIN_BARS = 4; // bars of a part (but the one from the playhead)
// The downbeats a part may span in the search, so that a long recording is
// read at once (parts cut there only for that are joined again after).
const SPAN = 64;
// Beats that stray more than this from beat to beat (beats) are the model
// unsure, not a band changing tempo: the song is one part.
const UNSTEADY = 0.08;
// How far from the song's tempo a part may be (beats found astray in an
// intro played freely, or in a fermata, are not a part).
const TEMPO_RANGE = [0.85, 1.18]; // its beat's length over the song's

const beatsPerBar = (meter) => ({ "4/4": 4, "3/4": 3, "6/8": 6 })[meter] || 4;

// Index of the first value of `list` (sorted) >= v, by `key`.
function lowerBound(list, v, key = (x) => x) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (key(list[mid]) < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// The beats numbered one after the other: k goes up by as many beats as a
// gap holds at the tempo there (that of its last gaps of one beat, kept
// within a quarter of the song's `T0`); a beat closer than two thirds of a
// beat to the one before (a subdivision found in a strummed intro, a beat
// found twice) is left out. [{k, t}].
function numberBeats(times, T0) {
  const out = [];
  const gaps = [];
  let T = T0;
  for (const t of times) {
    if (!out.length) {
      out.push({ k: 0, t });
      continue;
    }
    const last = out[out.length - 1];
    const gap = t - last.t;
    if (gap < 0.65 * T) continue;
    const steps = Math.max(1, Math.round(gap / T));
    out.push({ k: last.k + steps, t });
    if (steps === 1 && gap > 0.75 * T0 && gap < 1.33 * T0) {
      gaps.push(gap);
      if (gaps.length > 8) gaps.shift();
      T = Math.min(1.25 * T0, Math.max(0.8 * T0, median(gaps)));
    }
  }
  return out;
}

// The number of the beat at time t: the beat found nearest, within a third
// of a beat; else counted from the one before.
function beatNumber(nb, t, T0) {
  const i = lowerBound(nb, t, (b) => b.t);
  let best = null;
  for (const j of [i - 1, i]) if (j >= 0 && j < nb.length && (best === null || Math.abs(nb[j].t - t) < Math.abs(nb[best].t - t))) best = j;
  if (best !== null && Math.abs(nb[best].t - t) <= T0 / 3) return nb[best].k;
  const before = Math.max(0, i - 1);
  return nb[before].k + Math.round((t - nb[before].t) / T0);
}

// The meters a part may have: in a song in 4/4 or 3/4, either (the beats
// found are its quarter notes); in 6/8, the song's own. n: beats found in a
// bar; sub: eighths in a beat found (the grid of a 6/8 counts eighths).
function partMeters(base) {
  if (base.meter === "6/8") return [base.beatsPerBar === 6 ? { meter: "6/8", n: 6, sub: 1 } : { meter: "6/8", n: 2, sub: 3 }];
  return [
    { meter: "4/4", n: 4, sub: 1 },
    { meter: "3/4", n: 3, sub: 1 },
  ];
}

// beats, downbeats: seconds (Beat This!); duration of the song; from: the
// playhead (a bar starts there, on the beat found nearest), or null for the
// whole song. {bpm, meter, anchor (the first part: from its anchor both ways;
// from the playhead, its start), beatsPerBar, parts ([{at (its first bar
// line), bpm, meter, hold (the bar before it is the rest of a stop)}], the
// others in order), quality} or null when no tempo is found.
export function tempoMap(beatTimes, downbeatTimes, duration, { from = null } = {}) {
  let beatsIn = beatTimes.filter((t) => t >= 0 && t <= duration);
  let downsIn = downbeatTimes.filter((t) => t >= 0 && t <= duration);
  if (from !== null) {
    beatsIn = beatsIn.filter((t) => t >= from - 0.5);
    downsIn = downsIn.filter((t) => t >= from - 0.5);
  }
  // The tempo of the song (from the playhead: of what comes after it), and
  // its meter, by the straight line.
  const base = gridFromBeats(beatsIn, downsIn, duration);
  if (!base) return null;
  const meters = partMeters(base);
  const T0 = (60 / base.bpm) * meters[0].sub; // seconds of a beat found
  const N0 = (meters.find((m) => m.meter === base.meter) || meters[0]).n;
  const nb = numberBeats([...beatsIn].sort((a, b) => a - b), T0);
  const n = nb.length;
  if (n < 8) return null;
  const K = nb.map((b) => b.k);
  const Tt = nb.map((b) => b.t);
  const single = () => ({ ...base, parts: [], ...(from !== null ? { anchor: atBeat(from) } : {}), quality: { ...base.quality, parts: 1 } });

  // The playhead on the beat found nearest, within a third of a beat (as Set
  // first beat), else as it is.
  function atBeat(t) {
    const i = lowerBound(Tt, t);
    let b = null;
    for (const j of [i - 1, i]) if (j >= 0 && j < n && Math.abs(Tt[j] - t) <= T0 / 3 && (b === null || Math.abs(Tt[j] - t) < Math.abs(b - t))) b = Tt[j];
    return b === null ? t : b;
  }

  // How much the beats found stray from beat to beat: their second
  // differences, which a tempo drifting slowly leaves near nothing.
  const d2 = [];
  for (let i = 1; i + 1 < n; i++) if (K[i] - K[i - 1] === 1 && K[i + 1] - K[i] === 1) d2.push(Math.abs(Tt[i + 1] - 2 * Tt[i] + Tt[i - 1]));
  const jitter = d2.length >= 8 ? (1.4826 * median(d2)) / Math.sqrt(6) / T0 : 0;
  if (jitter > UNSTEADY) return single();
  const sigma = Math.max(SIGMA, 1.5 * jitter);
  const capSq = (Math.max(CAP, 3 * sigma) / sigma) ** 2;

  // The line t = a + T k of beats lo..hi-1 (indexes of nb), fitted again
  // without those a third of a beat or more from it, and its cost.
  const S = { c: [0], k: [0], t: [0], kk: [0], kt: [0] };
  for (let i = 0; i < n; i++) {
    S.c.push(S.c[i] + 1);
    S.k.push(S.k[i] + K[i]);
    S.t.push(S.t[i] + Tt[i]);
    S.kk.push(S.kk[i] + K[i] * K[i]);
    S.kt.push(S.kt[i] + K[i] * Tt[i]);
  }
  const lineOf = (c, sk, st, skk, skt) => {
    const den = c * skk - sk * sk;
    if (c < 2 || !(den > 0)) return null;
    const T = (c * skt - sk * st) / den;
    return { a: (st - T * sk) / c, T };
  };
  const fits = new Map();
  function fit(lo, hi) {
    const key = lo * (n + 1) + hi;
    if (fits.has(key)) return fits.get(key);
    let line = lineOf(S.c[hi] - S.c[lo], S.k[hi] - S.k[lo], S.t[hi] - S.t[lo], S.kk[hi] - S.kk[lo], S.kt[hi] - S.kt[lo]);
    if (!line || !(line.T > 0)) line = { a: Tt[lo] - T0 * K[lo], T: T0 };
    for (let pass = 0; pass < 2; pass++) {
      let c = 0;
      let sk = 0;
      let st = 0;
      let skk = 0;
      let skt = 0;
      for (let i = lo; i < hi; i++) {
        if (Math.abs(Tt[i] - (line.a + line.T * K[i])) > 0.3 * line.T) continue;
        c++;
        sk += K[i];
        st += Tt[i];
        skk += K[i] * K[i];
        skt += K[i] * Tt[i];
      }
      const next = lineOf(c, sk, st, skk, skt);
      if (next && next.T > 0.5 * T0 && next.T < 2 * T0) line = next;
    }
    let cost = 0;
    for (let i = lo; i < hi; i++) cost += Math.min(capSq, ((Tt[i] - (line.a + line.T * K[i])) / line.T / sigma) ** 2);
    const out = { ...line, cost };
    fits.set(key, out);
    return out;
  }

  // The downbeats as beat numbers, one per number. From the playhead, a bar
  // starts there; the downbeats are taken as they stand to it only when
  // they keep another place in it all along (the model a beat or two off in
  // the rest of the song): none on its first beat in its first two bars,
  // and four in five in one other place in the next sixteen. Else they are
  // the bar lines (a jump right after the playhead is a jump; a few
  // downbeats astray are astray).
  let downK = [...new Set(downsIn.map((t) => beatNumber(nb, t, T0)))].sort((a, b) => a - b);
  let start = null;
  let offset = 0;
  if (from !== null) {
    start = beatNumber(nb, from, T0);
    const rel = (k) => (((k - start) % N0) + N0) % N0;
    const first = downK.filter((k) => k >= start && k < start + 2 * N0).map(rel);
    const window = downK.filter((k) => k >= start && k < start + 16 * N0).map(rel);
    if (window.length >= 4 && !first.includes(0)) {
      const counts = new Map();
      for (const o of window) counts.set(o, (counts.get(o) || 0) + 1);
      const [o, c] = [...counts].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0];
      if (o !== 0 && c >= 0.8 * window.length) offset = o;
    }
    downK = downK.map((k) => k - offset).filter((k) => k > start);
  }
  const endK = K[n - 1] + 1;
  // Where a part may start: the bar line at the playhead and the downbeats.
  const cands = from !== null ? [start, ...downK] : downK.length ? downK : [K[0]];
  const m = cands.length;
  const beatIdx = (k) => lowerBound(K, k);
  const downIdx = (k) => lowerBound(downK, k);

  // A part from cands[i] up to beat number e: its cost, meter and line, or
  // null. The first part of the whole song also answers for what comes
  // before it (its bars go on backwards there): the beats and downbeats
  // before it count.
  function part(i, e, last, first) {
    const s = cands[i];
    const lo = first ? 0 : beatIdx(s);
    const hi = beatIdx(e);
    if (hi - beatIdx(s) < 4) return null;
    const line = fit(lo, hi);
    if (line.T < TEMPO_RANGE[0] * T0 || line.T > TEMPO_RANGE[1] * T0) return null;
    const d0 = first ? 0 : downIdx(s);
    const d1 = downIdx(e);
    const fewest = from !== null && i === 0 ? 1 : MIN_BARS;
    let best = null;
    for (const mt of meters) {
      const bars = Math.ceil((e - s) / mt.n);
      if (bars < fewest) continue;
      let on = 0;
      for (let j = d0; j < d1; j++) if ((((downK[j] - s) % mt.n) + mt.n) % mt.n === 0) on++;
      const before = first ? Math.max(0, Math.ceil((s - K[0]) / mt.n)) : 0;
      const cost = line.cost + COST_OFF * (d1 - d0 - on) + COST_MISS * Math.max(0, bars + before - on) + (mt.n !== N0 ? COST_METER : 0);
      if (!best || cost < best.cost) best = { cost, mt, line, s, i, e, last, first };
    }
    return best;
  }
  // best[j]: the least cost of what comes before cands[j], with a part
  // starting there after others. The first part may start at any of the
  // first candidates (before the music, the downbeats found may be astray),
  // or at the playhead.
  const best = new Array(m).fill(Infinity);
  const back = new Array(m).fill(null);
  const canStart = (i) => (from !== null ? i === 0 : i < Math.max(1, Math.ceil(m * 0.4)));
  const ways = (i) => {
    const out = [];
    if (best[i] < Infinity) out.push({ before: best[i], here: false });
    if (canStart(i)) out.push({ before: from !== null ? 0 : 0.01 * i, here: true });
    return out;
  };
  for (let j = 1; j < m; j++) {
    for (let i = Math.max(0, j - SPAN); i < j; i++) {
      for (const w of ways(i)) {
        const p = part(i, cands[j], false, w.here && from === null);
        if (!p) continue;
        const odd = (((cands[j] - cands[i]) % p.mt.n) + p.mt.n) % p.mt.n !== 0;
        const total = w.before + p.cost + COST_PART + (odd ? COST_ODD : 0);
        if (total < best[j]) {
          best[j] = total;
          back[j] = { i, p, here: w.here };
        }
      }
    }
  }
  let end = null;
  for (let i = Math.max(0, m - SPAN); i < m; i++) {
    for (const w of ways(i)) {
      const p = part(i, endK, true, w.here && from === null);
      if (!p) continue;
      const total = w.before + p.cost;
      if (!end || total < end.total) end = { total, i, p, here: w.here };
    }
  }
  if (!end) return single();
  const chain = [end.p];
  if (!end.here) {
    for (let j = end.i; ; ) {
      const b = back[j];
      chain.unshift(b.p);
      if (b.here) break;
      j = b.i;
    }
  }
  // Two parts one after the other on the same bar lines, in one meter, are
  // one part when one line costs less than two (a part cut at SPAN, or a
  // change too small to be worth a part).
  for (;;) {
    let bestGain = 0;
    let at = -1;
    let joined = null;
    for (let q = 0; q + 1 < chain.length; q++) {
      const a = chain[q];
      const b = chain[q + 1];
      if (a.mt.n !== b.mt.n || (((b.s - a.s) % a.mt.n) + a.mt.n) % a.mt.n !== 0) continue;
      const p = part(a.i, b.e, b.last, a.first);
      if (!p || p.mt.n !== a.mt.n) continue;
      const gain = a.cost + b.cost + COST_PART - p.cost;
      if (gain > bestGain) {
        bestGain = gain;
        at = q;
        joined = p;
      }
    }
    if (at < 0) break;
    chain.splice(at, 2, joined);
  }
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  const parts = chain.map((p, q) => ({
    at: r6(q === 0 && from !== null ? atBeat(from) : p.line.a + p.line.T * p.s),
    bpm: r3((60 / p.line.T) * p.mt.sub),
    meter: p.mt.meter,
    T: p.line.T,
    n: p.mt.n,
  }));
  // The bar before a part, when it is the rest of a stop (no beat found in
  // it): one with the bar before it, held.
  for (let q = 1; q < parts.length; q++) {
    const prev = parts[q - 1];
    const B = prev.n * prev.T;
    const at = parts[q].at;
    const lastBar = prev.at + Math.floor((at - prev.at - 0.25 * prev.T) / B) * B;
    if (at - lastBar >= B / 2 - 0.25 * prev.T && lowerBound(Tt, at - 0.25 * prev.T) <= lowerBound(Tt, lastBar + 0.5 * prev.T)) parts[q].hold = true;
  }
  const head = parts[0];
  // One part for the whole song, on the bar lines of the straight line: the
  // straight line's grid (as before 3.4.0).
  if (from === null && parts.length === 1) {
    const bar = (beatsPerBar(base.meter) * 60) / base.bpm;
    const off = (head.at - base.anchor) / bar;
    if (Math.abs(off - Math.round(off)) < 0.1) return single();
  }
  // How far the beats stray from their parts' lines (the 95th percentile of
  // those on them, within a third of a beat).
  const offs = [];
  for (let q = 0; q < chain.length; q++) {
    const p = chain[q];
    const lo = q === 0 && from === null ? 0 : beatIdx(p.s);
    const hi = q + 1 < chain.length ? beatIdx(chain[q + 1].s) : n;
    for (let i = lo; i < hi; i++) {
      const off = Math.abs(Tt[i] - (p.line.a + p.line.T * K[i]));
      if (off <= 0.3 * p.line.T) offs.push(off);
    }
  }
  offs.sort((x, y) => x - y);
  const p95 = offs.length ? offs[Math.min(offs.length - 1, Math.floor(offs.length * 0.95))] : 0;
  return {
    bpm: head.bpm,
    meter: head.meter,
    anchor: head.at,
    beatsPerBar: head.n,
    parts: parts.slice(1).map((p) => ({ at: p.at, bpm: p.bpm, meter: p.meter, ...(p.hold ? { hold: true } : {}) })),
    quality: { ...base.quality, driftMs: Math.round(p95 * 1000), parts: parts.length, jitter: Math.round(jitter * 1000) / 1000, offset },
  };
}
