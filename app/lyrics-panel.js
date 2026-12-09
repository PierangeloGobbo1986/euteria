// The Lyrics tab (3.9.0): the words of the song (src/lyrics.js), lit as it
// plays, line by line under the sections of the song they are sung in, the
// word sung in gold, the line sung kept in the middle; a click on a line
// goes to just before it (the phone, and a computer while stopped).
//
// A computer also makes and corrects them. Edit text: a box for the words
// (pasted from anywhere: a line per line sung, a blank line between
// verses); Done keeps them (the words still there keep their times). Align:
// Whisper, in this browser (src/whisper-engine.js: downloaded once, then
// kept by the browser; nothing leaves the computer), listens to the Vocals
// track and finds where each word starts (src/lyrics.js alignLyrics());
// Stop stops it. By hand: while the song plays, a click on a line as it
// starts sets its start there (on the attack of the voice the click most
// likely meant: the hand comes a little after what it hears), its words with
// it; stopped, a click on a word selects it, and ‹ › move it, or its line, by
// a beat. A line set by hand is pinned (its pin, at its left, lets it go, or
// pins another); Realign aligns the others again around the pinned ones
// (without listening to the whole song again, when it already did in this
// session). Every change is a step to undo, saved with the song
// (manifest.music.lyrics).

import { tr, trn } from "../src/i18n.js";
import { makeLyrics, retext, withTimes, withLanguage, withFixed, placedCount, languageOf, lineStart, wordAt, moveWords, setLineStart, tapTime, lineParts, beatOf, voiceOf, alignLyrics, LYRICS_LANGUAGES } from "../src/lyrics.js";
import { RATE } from "../src/lyrics-align.js";
import { MODELS, loadEngine, kindFor } from "../src/whisper-engine.js";
import { barNumber } from "../src/grid.js";
import { fmtTime, fmtSize } from "./controls.js";

const $ = (id) => document.getElementById(id);
const MODEL_KEY = "euteria-lyrics-model";
const LEAD = 1; // s before a line that a click on it goes to
const MOVES = [
  ["lyrics-line-back", true, -1],
  ["lyrics-line-on", true, 1],
  ["lyrics-word-back", false, -1],
  ["lyrics-word-on", false, 1],
];

const languageName = (code) =>
  ({
    "": tr("Language: from the words"),
    en: tr("English"),
    it: tr("Italian"),
    es: tr("Spanish"),
    fr: tr("French"),
    de: tr("German"),
    pt: tr("Portuguese"),
  })[code] || code;

const setText = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const setOff = (el, off) => {
  if (el.disabled !== off) el.disabled = off;
};

export class LyricsPanel {
  // ctx: {phone, player, grid() (the song's), lyrics() (the song's, or
  // null), set(lyrics) (the song's lyrics now: a step), seek(t), open()
  // (whether the panel is open), busy() (the Lyrics tab's busy dot changed)}.
  constructor(ctx) {
    this.ctx = ctx;
    this.view = $("lyrics-view");
    this.box = $("lyrics-text");
    this.status = $("lyrics-status");
    this.song = null; // the song the panel shows
    this.editing = false;
    this.sel = -1; // the word selected (a computer)
    this.drawn = null; // what the view shows: {lyrics, grid, sel}
    this.current = { line: -1, word: -1 };
    this.wasOpen = false;
    this.job = null; // the alignment running: {abort, song}
    this.voices = new WeakMap(); // the Vocals track -> a promise of its voice (voiceOf())
    this.engines = new Map(); // model -> a promise of Whisper
    this.heard = null; // pass 1 of the last alignment: {voice, language, model, heard}
    this.language = ""; // chosen before the song has lyrics
    this.modelsShown = false;
    this.wire();
  }

  get busy() {
    return !!this.job;
  }

  wire() {
    this.fillModels();
    this.fillLanguages();
    if (this.ctx.phone) {
      this.view.addEventListener("click", (e) => this.clicked(e));
      return;
    }
    $("lyrics-edit").addEventListener("click", () => this.toggleEdit());
    $("lyrics-align").addEventListener("click", () => this.align(false));
    $("lyrics-realign").addEventListener("click", () => this.align(true));
    $("lyrics-stop").addEventListener("click", () => this.job && this.job.abort.abort());
    for (const [id, line, step] of MOVES) $(id).addEventListener("click", () => this.move(line, step));
    // Typing in the box is editing: it stays open (and the buttons where they
    // are) until Done or Align, though what is typed is kept as it is left.
    this.box.addEventListener("input", () => {
      this.editing = true;
      this.render();
    });
    // The words typed or pasted kept as the box is left (Done closes it).
    this.box.addEventListener("change", () => {
      if (!this.job) this.applyText();
    });
    $("lyrics-model").addEventListener("change", (e) => {
      try {
        localStorage.setItem(MODEL_KEY, e.target.value);
      } catch (_) {}
    });
    $("lyrics-language").addEventListener("change", (e) => this.setLanguage(e.target.value));
    this.view.addEventListener("click", (e) => this.clicked(e));
  }

  // The page in another language.
  relabel() {
    this.fillLanguages();
    this.modelsShown = false;
    this.fillModels();
    this.drawn = null;
    this.render();
  }

  fillModels() {
    const sel = $("lyrics-model");
    let kept = "small";
    try {
      kept = localStorage.getItem(MODEL_KEY) || kept;
    } catch (_) {}
    sel.replaceChildren(...Object.entries(MODELS).map(([k, m]) => new Option(m.label, k)));
    sel.title = tr("Whisper, downloaded the first time and then kept by the browser. The large one hears better, on the GPU (WebGPU) only.");
    sel.value = MODELS[kept] ? kept : "small";
  }

  // What each model downloads here, the first time (asked of the GPU only
  // once the panel is open: a computer with two may wake the bigger one).
  async showModels() {
    if (this.modelsShown || this.ctx.phone) return;
    this.modelsShown = true;
    const sel = $("lyrics-model");
    for (const opt of [...sel.options]) {
      const spec = MODELS[opt.value];
      const kind = await kindFor(opt.value);
      opt.textContent = kind ? `${spec.label} · ${fmtSize(spec.mb[kind] * 1e6)}` : `${spec.label} · ${tr("needs WebGPU")}`;
      opt.disabled = !kind;
    }
    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) sel.value = "small";
  }

  fillLanguages() {
    const sel = $("lyrics-language");
    const v = sel.value;
    sel.replaceChildren(...LYRICS_LANGUAGES.map((k) => new Option(languageName(k), k)));
    sel.value = LYRICS_LANGUAGES.includes(v) ? v : "";
  }

  setLanguage(code) {
    const lyrics = this.ctx.lyrics();
    if (lyrics) {
      if (lyrics.language !== code) this.ctx.set(withLanguage(lyrics, code));
    } else this.language = code;
  }

  // Another song (or none): the panel as it starts for it; an alignment
  // under way stops.
  reset() {
    if (this.job) this.job.abort.abort();
    this.song = this.ctx.player.song;
    this.editing = false;
    this.sel = -1;
    this.box.value = "";
    if (this.drawn) this.view.replaceChildren();
    this.drawn = null;
    this.heard = null;
    this.language = "";
    this.say("");
  }

  say(text, kind = "") {
    const el = this.status;
    setText(el, text);
    el.hidden = !text;
    el.className = `status lyrics-status${kind ? ` ${kind}` : ""}`;
  }

  selected(lyrics) {
    return lyrics && this.sel >= 0 && this.sel < lyrics.words.length ? this.sel : -1;
  }

  // The panel as the song and its lyrics are now; the line sung lit. Cheap
  // when nothing changed (called as the page is updated).
  render() {
    const { phone, player } = this.ctx;
    const song = player.song;
    if (song !== this.song) this.reset();
    const lyrics = song ? this.ctx.lyrics() : null;
    const grid = this.ctx.grid();
    const running = !!this.job;
    const editing = !phone && !!song && (this.editing || !lyrics);
    if (this.box.hidden !== !editing) this.box.hidden = !editing;
    setOff(this.box, running);
    const open = this.ctx.open();
    if (open && !this.modelsShown) this.showModels();
    if (!lyrics || editing) {
      if (this.drawn) {
        this.view.replaceChildren();
        this.drawn = null;
      }
    } else if (!this.drawn || this.drawn.lyrics !== lyrics || this.drawn.grid !== grid) this.draw(lyrics, grid);
    else if (this.drawn.sel !== this.selected(lyrics)) this.showSelection(lyrics);
    if (!phone) {
      setText($("lyrics-edit"), editing ? tr("Done") : tr("Edit text"));
      setOff($("lyrics-edit"), running || !song || (editing && !lyrics && !this.box.value.trim()));
      const text = editing ? this.box.value.trim() : lyrics ? lyrics.text : "";
      setOff($("lyrics-align"), running || !song || !text);
      setOff($("lyrics-realign"), running || !lyrics || !lyrics.fixed.size || !placedCount(lyrics));
      if ($("lyrics-stop").hidden !== !running) $("lyrics-stop").hidden = !running;
      setOff($("lyrics-model"), running);
      const language = $("lyrics-language");
      setOff(language, running || !song);
      const code = lyrics ? lyrics.language : this.language;
      if (language.value !== code) language.value = code;
      const sel = this.selected(lyrics);
      const off = running || sel < 0 || !Number.isFinite(lyrics.times[sel]);
      for (const [id] of MOVES) setOff($(id), off);
    }
    if (open && !this.wasOpen) this.follow(true);
    else this.follow();
    this.wasOpen = open;
  }

  // The lines of the lyrics, under the sections they are sung in (once
  // they have times; before, a gap between verses).
  draw(lyrics, grid) {
    const phone = this.ctx.phone;
    const parts = placedCount(lyrics) ? lineParts(lyrics, grid) : null;
    const sel = this.selected(lyrics);
    const out = document.createDocumentFragment();
    let part = -2;
    let stanza = 0;
    lyrics.lines.forEach((line, l) => {
      if (parts) {
        const p = parts.parts[l];
        if (p >= 0 && p !== part) {
          const head = document.createElement("div");
          head.className = "lyrics-part";
          head.textContent = parts.titles[p];
          out.append(head);
        }
        part = p;
      }
      const row = document.createElement("div");
      row.className = "lyrics-line";
      row.dataset.line = String(l);
      if (!parts && l > 0 && line.stanza !== stanza) row.classList.add("stanza");
      stanza = line.stanza;
      const start = lineStart(lyrics, l);
      if (!phone) {
        const fixed = lyrics.fixed.has(l);
        row.classList.toggle("fixed", fixed);
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = "lyrics-pin";
        pin.dataset.pin = String(l);
        pin.disabled = !Number.isFinite(start);
        pin.setAttribute("aria-pressed", String(fixed));
        pin.setAttribute("aria-label", fixed ? tr("Pinned line: Realign keeps it where it is") : tr("Pin the line: Realign keeps it where it is"));
        pin.title = fixed ? tr("Set by hand: Realign keeps it where it is. Click to let it go.") : tr("Pin the line where it is: Realign keeps it.");
        const when = document.createElement("span");
        when.className = "lyrics-when";
        when.textContent = this.when(grid, start);
        row.append(pin, when);
      }
      const words = document.createElement("span");
      words.className = "lyrics-words";
      const [lo, hi] = lyrics.spans[l];
      for (let i = lo; i <= hi; i++) {
        const w = document.createElement("span");
        w.className = i === sel ? "lw sel" : "lw";
        w.dataset.w = String(i);
        w.textContent = lyrics.words[i].text;
        words.append(w);
        if (i < hi) words.append(" ");
      }
      row.append(words);
      out.append(row);
    });
    this.view.replaceChildren(out);
    this.drawn = { lyrics, grid, sel };
    this.current = { line: -1, word: -1 };
    this.follow(true);
  }

  // Where a line starts: its time, and its bar and beat ("1:23 · 12.3").
  when(grid, t) {
    if (!Number.isFinite(t)) return "";
    const at = grid.bars.length ? beatOf(grid, t) : null;
    const time = fmtTime(Math.round(t));
    return at && at.bar >= 0 ? `${time} · ${barNumber(grid, at.bar)}.${at.slot + 1}` : time;
  }

  showSelection(lyrics) {
    const sel = this.selected(lyrics);
    for (const el of this.view.querySelectorAll(".lw.sel")) el.classList.remove("sel");
    const el = sel >= 0 ? this.view.querySelector(`.lw[data-w="${sel}"]`) : null;
    if (el) el.classList.add("sel");
    this.drawn.sel = sel;
  }

  // The line sung lit, and its word; the line kept in the middle while the
  // song plays.
  follow(force = false) {
    const lyrics = this.drawn && this.drawn.lyrics;
    if (!lyrics || !this.ctx.open()) return;
    const player = this.ctx.player;
    const word = wordAt(lyrics, player.position);
    const line = word < 0 ? -1 : lyrics.words[word].line;
    const cur = this.current;
    if (!force && cur.line === line && cur.word === word) return;
    if (cur.word !== word || force) {
      for (const el of this.view.querySelectorAll(".lw.lit")) el.classList.remove("lit");
      const el = word >= 0 ? this.view.querySelector(`.lw[data-w="${word}"]`) : null;
      if (el) el.classList.add("lit");
    }
    if (cur.line !== line || force) {
      for (const row of this.view.querySelectorAll(".lyrics-line")) {
        const l = +row.dataset.line;
        row.classList.toggle("lit", l === line);
        row.classList.toggle("past", line >= 0 && l < line);
      }
      const row = line >= 0 ? this.view.querySelector(`.lyrics-line[data-line="${line}"]`) : null;
      if (row) {
        const top = row.offsetTop - this.view.clientHeight / 2 + row.offsetHeight / 2;
        this.view.scrollTo({ top: Math.max(0, top), behavior: force ? "auto" : "smooth" });
      }
    }
    this.current = { line, word };
  }

  // A click in the view: a pin; a line while the song plays (a computer: it
  // starts there); a word or a line (a computer, stopped: selected; the
  // song to just before its line).
  clicked(e) {
    const lyrics = this.drawn && this.drawn.lyrics;
    if (!lyrics) return;
    const pin = e.target.closest(".lyrics-pin");
    if (pin) {
      this.togglePin(+pin.dataset.pin);
      pin.blur(); // the Space bar plays and pauses again
      return;
    }
    const row = e.target.closest(".lyrics-line");
    if (!row) return;
    const l = +row.dataset.line;
    const player = this.ctx.player;
    if (!this.ctx.phone) {
      if (this.job) return;
      if (player.playing) {
        this.tap(l, player.position);
        return;
      }
      const w = e.target.closest(".lw");
      this.sel = w ? +w.dataset.w : lyrics.spans[l][0];
      this.say("");
    }
    const t = lineStart(lyrics, l);
    if (Number.isFinite(t)) this.ctx.seek(Math.max(0, t - LEAD));
    this.render();
  }

  // The voice of the Vocals track (voiceOf()), read once; null without one.
  voice() {
    const player = this.ctx.player;
    const track = player.track("vocals");
    if (!track) return Promise.resolve(null);
    if (!this.voices.has(track)) {
      const made = player.trackMono("vocals", RATE).then((samples) => {
        if (!samples) {
          this.voices.delete(track);
          return null;
        }
        return voiceOf(samples);
      });
      made.catch(() => this.voices.delete(track));
      this.voices.set(track, made);
    }
    return this.voices.get(track);
  }

  // Line l starts where the song is (the click a little after it): on the
  // attack of the voice the click most likely meant.
  async tap(l, t) {
    const song = this.ctx.player.song;
    let voice = null;
    try {
      voice = await this.voice();
    } catch (_) {}
    const lyrics = this.ctx.lyrics();
    if (this.ctx.player.song !== song || !lyrics || l >= lyrics.lines.length) return;
    const next = setLineStart(lyrics, l, tapTime(t, voice ? voice.attacks : null));
    if (next) this.ctx.set(next);
  }

  // The word selected, or its line, a beat earlier (step -1) or later.
  move(line, step) {
    const lyrics = this.ctx.lyrics();
    const i = this.selected(lyrics);
    if (i < 0 || this.job) return;
    const [lo, hi] = line ? lyrics.spans[lyrics.words[i].line] : [i, i];
    const next = moveWords(lyrics, lo, hi, step, this.ctx.grid());
    if (!next) {
      this.say(line ? tr("The line cannot go further: the lines around it stop it.") : tr("The word cannot go further: the words around it stop it. Move its line instead."), "error");
      return;
    }
    this.say("");
    this.ctx.set(next);
  }

  togglePin(l) {
    const lyrics = this.ctx.lyrics();
    if (!lyrics || this.job || !Number.isFinite(lineStart(lyrics, l))) return;
    const fixed = new Set(lyrics.fixed);
    if (fixed.has(l)) fixed.delete(l);
    else fixed.add(l);
    this.ctx.set(withFixed(lyrics, fixed));
  }

  toggleEdit() {
    if (this.job) return;
    const lyrics = this.ctx.lyrics();
    if (!this.editing && lyrics) {
      this.editing = true;
      this.sel = -1;
      this.box.value = lyrics.text;
      this.render();
      this.box.focus();
      return;
    }
    const kept = this.applyText();
    if (kept) this.editing = false;
    this.render();
  }

  // The words in the box kept as the song's lyrics (a step: the words still
  // there keep their times), none when it is emptied. The lyrics now.
  applyText() {
    const lyrics = this.ctx.lyrics();
    const text = this.box.value;
    if (lyrics && text === lyrics.text) return lyrics;
    const next = text.trim() ? (lyrics ? retext(lyrics, text) : makeLyrics(text, { language: this.language })) : null;
    if (next !== lyrics) {
      this.sel = -1;
      this.ctx.set(next);
    }
    return next;
  }

  // Whisper, as the model chosen (a stand-in in the tests:
  // window.__lyricsEngine); the other model let go.
  engine(model, onProgress) {
    if (window.__lyricsEngine) return Promise.resolve(window.__lyricsEngine);
    for (const [k, made] of this.engines) {
      if (k === model) continue;
      made.then((e) => e.dispose && e.dispose()).catch(() => {});
      this.engines.delete(k);
    }
    if (!this.engines.has(model)) {
      const made = loadEngine({ model, onProgress: (p) => this.onProgress && this.onProgress(p) });
      made.catch(() => this.engines.delete(model));
      this.engines.set(model, made);
    }
    this.onProgress = onProgress;
    return this.engines.get(model);
  }

  // Align (again: Realign, the pinned lines kept where they are).
  async align(again) {
    if (this.job || this.ctx.phone) return;
    const player = this.ctx.player;
    const song = player.song;
    if (!song) return;
    const lyrics = this.editing || !this.ctx.lyrics() ? this.applyText() : this.ctx.lyrics();
    if (!lyrics) return;
    this.editing = false;
    if (!player.track("vocals")) {
      this.say(tr("Align listens to the Vocals track: separate the song first (Separate, in Song analysis)."), "error");
      this.render();
      return;
    }
    const model = $("lyrics-model").value;
    const language = languageOf(lyrics);
    const abort = new AbortController();
    this.job = { abort, song };
    this.ctx.busy();
    this.render();
    const t0 = performance.now();
    const stop = () => {
      if (abort.signal.aborted) {
        const e = new Error("Stopped.");
        e.name = "AbortError";
        throw e;
      }
    };
    try {
      this.say(tr("Reading the Vocals track…"));
      const voice = await this.voice();
      if (!voice) throw new Error(tr("The Vocals track could not be read."));
      stop();
      const files = new Map();
      this.say(tr("Loading Whisper…"));
      const engine = await this.engine(model, (p) => {
        if (this.job && this.job.abort !== abort) return;
        if (p.status === "progress" && p.file) {
          files.set(p.file, [p.loaded || 0, p.total || 0]);
          let a = 0;
          let b = 0;
          for (const [x, y] of files.values()) {
            a += x;
            b += y;
          }
          this.say(tr("Downloading Whisper: {done} of {total} (the first time only)…", { done: fmtSize(a), total: fmtSize(b) }));
        } else if (p.status === "ready") this.say(tr("Loading Whisper…"));
      });
      stop();
      let fixed = null;
      if (again) {
        fixed = new Float64Array(lyrics.words.length).fill(NaN);
        for (const l of lyrics.fixed) {
          const [lo, hi] = lyrics.spans[l];
          for (let i = lo; i <= hi; i++) fixed[i] = lyrics.times[i];
        }
      }
      const h = this.heard;
      const earlier = h && h.voice === voice && h.language === language && h.model === model ? h.heard : null;
      const got = await alignLyrics({
        lyrics,
        voice,
        engine,
        duration: song.duration,
        language,
        fixed,
        heard: earlier,
        signal: abort.signal,
        onStep: (w) => this.say(w.pass === 1 ? tr("Whisper listens to the voice: {k} of {n}…", { k: w.k + 1, n: w.of }) : tr("Whisper reads the words on the voice: {k} of {n}…", { k: w.k + 1, n: w.of })),
      });
      this.heard = { voice, language, model, heard: got.heard };
      if (player.song !== song) return;
      const now = this.ctx.lyrics();
      if (!now || now.text !== lyrics.text) {
        this.say(tr("The words changed meanwhile: align them again."), "error");
        return;
      }
      this.ctx.set(withTimes(now, got.final, again ? now.fixed : new Set()));
      const s = Math.max(1, Math.round((performance.now() - t0) / 1000));
      const lines = lyrics.lines.length - (again ? lyrics.fixed.size : 0);
      if (got.refineError) this.say(tr("Aligned in {s} s from what Whisper heard alone (it could not read the words: {error}). Check the lines as the song plays.", { s, error: got.refineError }), "error");
      else this.say(`${trn(lines, "{n} line aligned in {s} s.", "{n} lines aligned in {s} s.", { s })} ${tr("Check them as the song plays: a click on a line as it starts puts it right.")}`, "ok");
    } catch (e) {
      if (player.song !== song) return; // another song meanwhile: said nothing of it
      if (e && e.name === "AbortError") this.say(tr("Align stopped."));
      else this.say(tr("Align stopped: {error}", { error: (e && e.message) || e }), "error");
    } finally {
      if (this.job && this.job.abort === abort) this.job = null;
      this.ctx.busy();
      this.render();
    }
  }
}
