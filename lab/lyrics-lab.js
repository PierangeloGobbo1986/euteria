// EUTERIA lab: the test page of the lyrics (before 3.8). A project's voice
// track and the lyrics pasted: Whisper hears the voice, the lyrics are lined
// up with what it heard (pass 1), then it reads the lyrics themselves over the
// voice (pass 2); the lines light up as the song plays, each line is judged
// right or wrong, and a report (times and counts, no audio) is downloaded.
// The chord chart with the words under the beats can be downloaded too.

import { openZip } from "../src/zip.js";
import { checkAlignment } from "../src/project.js";
import { readGrid, barAt, barNumber, slotTimes } from "../src/grid.js";
import { chartXml, chartPlan, readCredits } from "../src/musicxml.js";
import { RATE, parseLyrics, wordKey, alignWords, activity, placeWords, hearingWindows, readingWindows, guessLanguage, sungBefore } from "./lyrics-align.js";
import { MODELS, loadEngine, kindFor } from "./whisper-engine.js";

const $ = (id) => document.getElementById(id);
const NAMES = { original: "Originale", vocals: "Voce", drums: "Batteria", bass: "Basso", guitar: "Chitarra", piano: "Piano", other: "Altro" };
const STEMS = ["vocals", "drums", "bass", "guitar", "piano", "other"];

const state = {
  ctx: null,
  song: null, // { fileName, title, composer, transcriber, manifest, zip, tracks: [{ key, member }], grid, duration }
  buffers: new Map(), // key -> AudioBuffer (trimmed as the app does)
  voice: null, // { key, samples (16 kHz mono), act }
  engine: null,
  engineKey: "",
  result: null,
  marks: { 1: new Map(), 2: new Map() },
  shown: 2,
  player: { src: null, t0: 0, pos: 0, playing: false, key: null },
};

// A stand-in for Whisper (the tests of the page: window.__lyricsEngine).
const engineFor = async (model, cpu, onProgress) => {
  if (window.__lyricsEngine) return window.__lyricsEngine;
  const key = `${model}:${cpu}`;
  if (state.engine && state.engineKey === key) return state.engine;
  state.engine = await loadEngine({ model, cpu, onProgress });
  state.engineKey = key;
  return state.engine;
};

const clock = (t) => {
  if (!Number.isFinite(t)) return "–";
  const s = Math.max(0, t);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
const status = (text, error = false) => {
  const el = $("progress");
  el.textContent = text;
  el.classList.toggle("error", error);
};

// ---- the song ----

function context() {
  if (!state.ctx) state.ctx = new AudioContext();
  return state.ctx;
}

async function decodeTrack(key) {
  if (state.buffers.has(key)) return state.buffers.get(key);
  const song = state.song;
  const ctx = context();
  let buffer;
  if (song.zip) {
    const t = song.tracks.find((x) => x.key === key);
    const bytes = await song.zip.bytes(t.member);
    const decoded = await ctx.decodeAudioData(bytes.buffer);
    const info = ((song.manifest.audio || {}).tracks || {})[t.member];
    const align = checkAlignment(decoded.length, info, ctx.sampleRate);
    buffer = new AudioBuffer({ length: Math.max(1, align.length), numberOfChannels: decoded.numberOfChannels, sampleRate: decoded.sampleRate });
    for (let c = 0; c < decoded.numberOfChannels; c++) buffer.copyToChannel(decoded.getChannelData(c).subarray(align.trimStart, align.trimStart + align.length), c);
  } else {
    buffer = await ctx.decodeAudioData(await song.file.arrayBuffer());
  }
  state.buffers.set(key, buffer);
  return buffer;
}

// The voice at 16 kHz, one channel.
async function toVoice(buffer) {
  const length = Math.max(1, Math.ceil(buffer.duration * RATE));
  const off = new OfflineAudioContext(1, length, RATE);
  const src = off.createBufferSource();
  src.buffer = buffer;
  src.connect(off.destination);
  src.start();
  const out = await off.startRendering();
  return out.getChannelData(0);
}

async function openSong(file) {
  stop();
  state.buffers.clear();
  state.voice = null;
  state.result = null;
  $("step-result").hidden = true;
  $("song-info").textContent = "Apro…";
  const song = { fileName: file.name, file, title: file.name.replace(/\.[^.]+$/, ""), composer: "", transcriber: "", tracks: [], grid: null, manifest: null, zip: null };
  if (/\.(euteria|musicproj)$/i.test(file.name)) {
    const zip = await openZip(file);
    if (!zip.has("manifest.json")) throw new Error("Non è un progetto EUTERIA (manca manifest.json).");
    const manifest = JSON.parse(await zip.text("manifest.json"));
    const audio = manifest.audio || {};
    if (audio.original_member && zip.has(audio.original_member)) song.tracks.push({ key: "original", member: audio.original_member });
    for (const k of STEMS) {
      const m = (audio.stems || {})[k];
      if (m && zip.has(m)) song.tracks.push({ key: k, member: m });
    }
    if (!song.tracks.length) throw new Error("Il progetto non ha tracce audio.");
    const credits = readCredits((manifest.music || {}).chart_credits);
    song.title = credits.title || manifest.title || song.title;
    song.composer = credits.composer || "";
    song.transcriber = credits.transcriber || "";
    song.manifest = manifest;
    song.zip = zip;
  } else {
    song.tracks.push({ key: "file", member: null });
  }
  state.song = song;
  const pick = $("track");
  pick.replaceChildren(...song.tracks.map((t) => new Option(NAMES[t.key] || file.name, t.key)));
  pick.value = song.tracks.some((t) => t.key === "vocals") ? "vocals" : song.tracks[0].key;
  const listen = $("listen");
  listen.replaceChildren(...song.tracks.map((t) => new Option(NAMES[t.key] || "Il file", t.key)));
  listen.value = pick.value;
  const first = await decodeTrack(pick.value);
  song.duration = first.duration;
  if (song.manifest) song.grid = readGrid(song.manifest, song.duration);
  const bars = song.grid ? song.grid.bars.length : 0;
  $("song-name").textContent = song.title;
  $("song-info").textContent = `${clock(Math.round(song.duration))}${bars ? ` · ${bars} battute` : " · senza battute (un file audio)"}${song.tracks.some((t) => t.key === "vocals") ? "" : " · nessuna traccia Voce: separa prima il brano, se puoi"}`;
  refresh();
}

// ---- running ----

function lyricWords() {
  const lines = parseLyrics($("lyrics").value);
  const words = [];
  lines.forEach((line, l) => line.words.forEach((w, k) => words.push({ line: l, k, text: w.text, key: w.key })));
  return { lines, words };
}

function refresh() {
  const { lines, words } = lyricWords();
  $("text-info").textContent = lines.length ? `${lines.length} righe, ${words.filter((w) => w.key).length} parole` : "";
  $("run").disabled = !state.song || !lines.length;
  showSize();
}

async function showSize() {
  const model = $("model").value;
  const kind = await kindFor(model, $("cpu").checked);
  const spec = MODELS[model];
  $("model-info").textContent = kind
    ? `${kind === "cpu" ? "Processore (WebAssembly)" : "GPU (WebGPU)"} · da scaricare la prima volta: circa ${spec.mb[kind] >= 1000 ? (spec.mb[kind] / 1000).toFixed(1).replace(".", ",") + " GB" : spec.mb[kind] + " MB"}`
    : "Serve la GPU (WebGPU): Chrome o Edge su computer.";
}

async function run() {
  const song = state.song;
  const { lines, words } = lyricWords();
  if (!song || !lines.length) return;
  stop();
  $("run").disabled = true;
  $("step-result").hidden = true;
  const times = {};
  const t0 = performance.now();
  try {
    const voiceKey = $("track").value;
    if (!state.voice || state.voice.key !== voiceKey) {
      status("Preparo la traccia…");
      const buffer = await decodeTrack(voiceKey);
      const samples = await toVoice(buffer);
      state.voice = { key: voiceKey, samples, act: activity(samples) };
    }
    const { samples, act } = state.voice;
    const language = $("language").value === "auto" ? guessLanguage($("lyrics").value) : $("language").value;
    const model = $("model").value;
    const cpu = $("cpu").checked;
    const files = new Map();
    const tl = performance.now();
    const engine = await engineFor(model, cpu, (p) => {
      if (p.status === "progress" && p.file) {
        files.set(p.file, [p.loaded || 0, p.total || 0]);
        let a = 0;
        let b = 0;
        for (const [x, y] of files.values()) {
          a += x;
          b += y;
        }
        status(`Scarico il modello: ${Math.round(a / 1e6)} di ${Math.round(b / 1e6)} MB (solo la prima volta)`);
      } else if (p.status === "ready") status("Modello pronto.");
      else if (p.status === "initiate" && !files.size) status("Carico il modello…");
    });
    times.load = (performance.now() - tl) / 1000;

    // Pass 1: what Whisper hears.
    const t1 = performance.now();
    const windows1 = hearingWindows(act);
    const heard = [];
    for (let k = 0; k < windows1.length; k++) {
      const w = windows1[k];
      status(`Passata 1, ascolto: finestra ${k + 1} di ${windows1.length} (${clock(w.from)}–${clock(w.to)})`);
      const got = await engine.recognize(samples, w.from, w.to, language);
      w.words = got.length;
      for (const x of got) {
        // a word heard where the voice is silent: invented
        const near = sungBefore(act, x.start + 0.3) - sungBefore(act, x.start - 0.3);
        if (near > 0) heard.push(x);
      }
    }
    times.pass1 = (performance.now() - t1) / 1000;
    const keyed = words.map((w, i) => i).filter((i) => words[i].key);
    const heardKeyed = heard.map((h) => ({ ...h, key: wordKey(h.text) })).filter((h) => h.key);
    const { anchors, pairs } = alignWords(keyed.map((i) => words[i].key), heardKeyed.map((h) => h.key));
    const placed = placeWords(keyed.map((i) => words[i].key), heardKeyed, anchors, act);
    const p1 = new Float64Array(words.length);
    const anchored = new Uint8Array(words.length);
    keyed.forEach((i, k) => {
      p1[i] = placed.start[k];
      anchored[i] = placed.known[k];
    });

    // Pass 2: Whisper reads the lyrics over the voice.
    let p2 = null;
    let windows2 = [];
    let refineError = "";
    if ($("refine").checked && keyed.length) {
      const t2 = performance.now();
      try {
        const start = keyed.map((i) => p1[i]);
        windows2 = readingWindows(start, keyed.map((i) => words[i].key), song.duration);
        const got = Float64Array.from(start);
        for (let k = 0; k < windows2.length; k++) {
          const w = windows2[k];
          status(`Passata 2, lettura: finestra ${k + 1} di ${windows2.length} (${clock(w.from)}–${clock(w.to)})`);
          const at = await engine.force(samples, w.from, w.to, language, w.words.map((q) => words[keyed[q]].text));
          w.words.forEach((q, j) => {
            if (Number.isFinite(at[j]) && at[j] >= w.from - 0.05 && at[j] <= w.to + 0.05) got[q] = at[j];
          });
        }
        for (let q = 1; q < got.length; q++) if (got[q] < got[q - 1]) got[q] = got[q - 1];
        p2 = new Float64Array(words.length);
        keyed.forEach((i, k) => (p2[i] = got[k]));
      } catch (e) {
        refineError = String((e && e.message) || e);
        console.error(e);
      }
      times.pass2 = (performance.now() - t2) / 1000;
    }
    // Punctuation alone: with the word after it.
    for (const arr of [p1, p2]) {
      if (!arr) continue;
      for (let i = words.length - 1; i >= 0; i--) if (!words[i].key) arr[i] = i + 1 < words.length ? arr[i + 1] : arr[i - 1] || 0;
    }
    times.total = (performance.now() - t0) / 1000;
    state.result = {
      language,
      engine: engine.info,
      lines,
      words,
      heard,
      anchors: anchored,
      matchedPairs: pairs.length,
      p1,
      p2,
      windows1,
      windows2,
      refineError,
      times,
      sung: act.total,
    };
    state.marks = { 1: new Map(), 2: new Map() };
    state.shown = p2 ? 2 : 1;
    $("pass").value = String(state.shown);
    $("pass").disabled = !p2;
    status(refineError ? `Fatto, ma la passata 2 non è riuscita: ${refineError}` : `Fatto in ${Math.round(times.total)} s.`, !!refineError);
    render();
  } catch (e) {
    console.error(e);
    status(`Errore: ${(e && e.message) || e}`, true);
  } finally {
    $("run").disabled = false;
  }
}

// ---- the result ----

const shownTimes = () => (state.shown === 2 && state.result.p2 ? state.result.p2 : state.result.p1);

function lineStarts() {
  const r = state.result;
  const t = shownTimes();
  return r.lines.map((line, l) => {
    const i = r.words.findIndex((w) => w.line === l && w.key);
    return i < 0 ? null : t[i];
  });
}

// The bar of time t and its beat (the slot a chord may start on, the slash
// the chart writes for it): { bar, slot }, bar -1 before the first.
function beatOf(t) {
  const grid = state.song.grid;
  const bar = barAt(grid, t);
  if (bar < 0) return { bar, slot: 0 };
  const at = slotTimes(grid, bar);
  let slot = 0;
  for (let k = 1; k < at.length; k++) if (t >= at[k] - 1e-6 && at[k] > at[k - 1]) slot = k;
  return { bar, slot };
}

// Bar and beat of time t as the app numbers bars ("b. 12.3"), or "".
function barBeat(t) {
  const grid = state.song && state.song.grid;
  if (!grid || !grid.bars.length) return "";
  const { bar, slot } = beatOf(t);
  if (bar < 0) return "prima della 1ª battuta";
  return `b. ${barNumber(grid, bar)}.${slot + 1}`;
}

function render() {
  const r = state.result;
  $("step-result").hidden = false;
  const view = $("lyrics-view");
  const starts = lineStarts();
  const t = shownTimes();
  const marks = state.marks[state.shown];
  view.replaceChildren();
  let stanza = 0;
  r.lines.forEach((line, l) => {
    const row = document.createElement("div");
    row.className = "line";
    if (line.stanza !== stanza) row.classList.add("stanza");
    stanza = line.stanza;
    row.dataset.line = l;
    const when = document.createElement("span");
    when.className = "when";
    when.textContent = starts[l] == null ? "" : `${clock(starts[l])}${barBeat(starts[l]) ? " · " + barBeat(starts[l]) : ""}`;
    const text = document.createElement("span");
    text.className = "text";
    r.words.forEach((w, i) => {
      if (w.line !== l) return;
      const span = document.createElement("span");
      span.className = "w";
      if (r.anchors[i]) span.classList.add("heard");
      span.dataset.w = i;
      span.textContent = w.text;
      span.title = `${clock(t[i])}${state.song.grid ? " · " + barBeat(t[i]) : ""}${r.anchors[i] ? " · sentita da Whisper" : ""}`;
      text.append(span, " ");
    });
    const judge = document.createElement("span");
    judge.className = "judge";
    for (const [value, label, title] of [["ok", "✓", "Riga giusta"], ["bad", "✗", "Riga sbagliata"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = value;
      b.textContent = label;
      b.title = title;
      b.classList.toggle("on", marks.get(l) === value);
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        marks.get(l) === value ? marks.delete(l) : marks.set(l, value);
        render();
      });
      judge.append(b);
    }
    row.append(when, text, judge);
    row.addEventListener("click", () => {
      if (starts[l] != null) play(Math.max(0, starts[l] - 0.5));
    });
    view.append(row);
  });
  const heardShare = r.words.filter((w) => w.key).length ? Math.round((100 * [...r.anchors].filter(Boolean).length) / r.words.filter((w) => w.key).length) : 0;
  $("stats").textContent = `${r.words.filter((w) => w.key).length} parole incollate · ${r.heard.length} sentite · ${heardShare}% agganciate · lingua ${r.language === "it" ? "italiano" : "inglese"}`;
  const ok = [...marks.values()].filter((v) => v === "ok").length;
  const bad = [...marks.values()].filter((v) => v === "bad").length;
  $("marks").textContent = `Passata ${state.shown}: ${ok} giuste, ${bad} sbagliate, ${r.lines.length - ok - bad} da giudicare`;
  state.current = { line: -1, word: -1 };
  follow(true);
}

// ---- playing ----

async function play(at) {
  const ctx = context();
  await ctx.resume();
  stop(false);
  const key = $("listen").value;
  const buffer = await decodeTrack(key);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  const from = Math.max(0, Math.min(at ?? state.player.pos, buffer.duration - 0.01));
  src.start(0, from);
  src.onended = () => {
    if (state.player.src === src) {
      state.player.playing = false;
      state.player.pos = 0;
      $("play").textContent = "▶";
    }
  };
  Object.assign(state.player, { src, t0: ctx.currentTime - from, playing: true, key });
  $("play").textContent = "❚❚";
  requestAnimationFrame(tick);
}

function stop(keep = true) {
  const p = state.player;
  if (p.src) {
    if (keep && p.playing && state.ctx) p.pos = state.ctx.currentTime - p.t0;
    p.src.onended = null;
    try {
      p.src.stop();
    } catch {
      /* not started */
    }
    p.src = null;
  }
  p.playing = false;
  if ($("play")) $("play").textContent = "▶";
}

const now = () => (state.player.playing && state.ctx ? state.ctx.currentTime - state.player.t0 : state.player.pos);

function tick() {
  if (!state.player.playing) return;
  follow();
  requestAnimationFrame(tick);
}

// Lights the line sung (and its word), the box keeping it in the middle.
function follow(force = false) {
  const r = state.result;
  if (!r) return;
  const t = now();
  $("clock").textContent = clock(t);
  const times = shownTimes();
  let word = -1;
  for (let i = 0; i < r.words.length; i++) {
    if (times[i] <= t + 0.08) word = i;
    else break;
  }
  const line = word < 0 ? -1 : r.words[word].line;
  const cur = state.current || { line: -1, word: -1 };
  if (!force && cur.line === line && cur.word === word) return;
  const view = $("lyrics-view");
  if (cur.word !== word || force) {
    view.querySelectorAll(".w.now").forEach((x) => x.classList.remove("now"));
    if (word >= 0) view.querySelector(`.w[data-w="${word}"]`)?.classList.add("now");
  }
  if (cur.line !== line || force) {
    view.querySelectorAll(".line.now").forEach((x) => x.classList.remove("now"));
    const row = line >= 0 ? view.querySelector(`.line[data-line="${line}"]`) : null;
    if (row) {
      row.classList.add("now");
      view.scrollTo({ top: row.offsetTop - view.clientHeight / 2 + row.offsetHeight / 2, behavior: force ? "auto" : "smooth" });
    }
  }
  state.current = { line, word };
}

// ---- downloads ----

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const r2 = (x) => Math.round(x * 100) / 100;

function report() {
  const r = state.result;
  const song = state.song;
  const grid = song.grid;
  const words = r.words.map((w, i) => ({
    w: w.text,
    line: w.line,
    p1: r2(r.p1[i]),
    p2: r.p2 ? r2(r.p2[i]) : null,
    heard: !!r.anchors[i],
    at1: grid ? barBeat(r.p1[i]) : "",
    at2: grid && r.p2 ? barBeat(r.p2[i]) : "",
  }));
  const data = {
    page: "EUTERIA lab, testo",
    date: new Date().toISOString(),
    browser: navigator.userAgent,
    song: { title: song.title, track: state.voice && state.voice.key, duration: r2(song.duration), bpm: grid ? grid.bpm : null, meter: grid ? grid.meter : null, bars: grid ? grid.bars.length : 0, sung_s: r2(r.sung) },
    engine: r.engine,
    language: r.language,
    times_s: Object.fromEntries(Object.entries(r.times).map(([k, v]) => [k, r2(v)])),
    windows1: r.windows1.map((w) => ({ from: r2(w.from), to: r2(w.to), sung: r2(w.sung), words: w.words })),
    windows2: r.windows2.map((w) => ({ from: r2(w.from), to: r2(w.to), words: w.words.length })),
    refine_error: r.refineError || null,
    marks: {
      1: Object.fromEntries(state.marks[1]),
      2: Object.fromEntries(state.marks[2]),
    },
    lines: r.lines.map((l) => l.text),
    words,
    heard: r.heard.map((h) => ({ w: h.text, s: r2(h.start), e: r2(h.end) })),
  };
  const name = `EUTERIA prova testo - ${song.title}.json`.replace(/[\\/:*?"<>|]+/g, " ");
  download(name, JSON.stringify(data, null, 1), "application/json");
}

// The chord chart of the project with the words under the beats they start
// on, a line of the chart for each line of the lyrics (4 bars at most).
function chart() {
  const r = state.result;
  const song = state.song;
  const grid = song.grid;
  if (!grid) return;
  const times = shownTimes();
  const plan = chartPlan(grid);
  let xml = chartXml({
    title: song.title,
    subtitle: song.transcriber ? `Trascritto da: ${song.transcriber}` : "",
    composer: song.composer,
    grid,
    barsPerLine: 4,
  });
  // the words of each bar, by beat (those before the first bar on its first)
  const byBar = new Map();
  r.words.forEach((w, i) => {
    let { bar, slot } = beatOf(times[i]);
    if (bar < 0) [bar, slot] = [0, 0];
    if (!byBar.has(bar)) byBar.set(bar, new Map());
    const beats = byBar.get(bar);
    beats.set(slot, beats.has(slot) ? `${beats.get(slot)} ${w.text}` : w.text);
  });
  // where each line of the lyrics starts: its first word's bar, the next
  // bar when that word is on the last beat of it (a pickup)
  const lineBars = new Set();
  r.lines.forEach((line, l) => {
    const i = r.words.findIndex((w) => w.line === l && w.key);
    if (i < 0) return;
    const { bar, slot } = beatOf(times[i]);
    if (bar < 0) return;
    const last = slotTimes(grid, bar).length - 1;
    lineBars.add(slot >= last && last > 0 ? bar + 1 : bar);
  });
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let k = -1;
  let since = 0;
  xml = xml.replace(/<print new-system="yes"\/>/g, "").replace(/<measure number="([^"]*)"([^>]*)>([\s\S]*?)<\/measure>/g, (all, num, attrs, body) => {
    k++;
    const i = plan[k] ? plan[k].i : -1;
    let beat = 0;
    const beats = byBar.get(i);
    const count = (body.match(/<\/notehead>/g) || []).length;
    body = body.replace(/<\/notehead>(<notations>[\s\S]*?<\/notations>)?<\/note>/g, (x, notations = "") => {
      // the words of the beats past the slashes written: on the last one
      let text = beats && beats.get(beat);
      if (beats && beat === count - 1) for (const [s, v] of beats) if (s > beat) text = text ? `${text} ${v}` : v;
      beat++;
      return `</notehead>${notations}${text ? `<lyric number="1" placement="below"><syllabic>single</syllabic><text>${esc(text)}</text></lyric>` : ""}</note>`;
    });
    since++;
    const brk = k > 0 && (lineBars.has(i) || since > 4);
    if (brk) since = 1;
    return `<measure number="${num}"${attrs}>${brk ? '<print new-system="yes"/>' : ""}${body}</measure>`;
  });
  const name = `${song.title} - testo.musicxml`.replace(/[\\/:*?"<>|]+/g, " ");
  download(name, xml, "application/vnd.recordare.musicxml+xml");
}

// ---- the page ----

function setup() {
  const model = $("model");
  model.replaceChildren(...Object.entries(MODELS).map(([k, m]) => new Option(m.name, k)));
  $("song-file").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      await openSong(file);
    } catch (err) {
      console.error(err);
      $("song-info").textContent = `Errore: ${(err && err.message) || err}`;
    }
    e.target.value = "";
  });
  $("lyrics").addEventListener("input", refresh);
  $("model").addEventListener("change", refresh);
  $("cpu").addEventListener("change", refresh);
  $("run").addEventListener("click", run);
  $("play").addEventListener("click", () => (state.player.playing ? stop() : play()));
  $("listen").addEventListener("change", () => {
    if (state.player.playing) play(now());
  });
  $("pass").addEventListener("change", () => {
    state.shown = +$("pass").value;
    render();
  });
  $("report").addEventListener("click", report);
  $("chart").addEventListener("click", chart);
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && e.target === document.body && state.result) {
      e.preventDefault();
      state.player.playing ? stop() : play();
    }
  });
  refresh();
}

setup();
window.lyricsLab = { state, run, play, stop, report, chart };
