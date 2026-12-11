// The Lyrics tab (3.9.0; 3.10.0: its tools only, a computer only): the
// words of the song are shown in the Lyrics tab of the card (3.12.0;
// 3.10.0 to 3.11.0: a card under the tracks; app/lyrics-sheet.js), on the
// bars, and corrected there.
//
// Edit text: the box for the words, in the card in place of the bars (pasted
// from anywhere: a line per line sung, a blank line between verses); Done
// keeps them (the words still there keep their times). Sync lyrics (3.12.0;
// before: Align): Whisper, in this browser (src/whisper-engine.js:
// downloaded once, then kept by the browser; nothing leaves the computer),
// listens to the Vocals track and finds where each word starts
// (src/lyrics.js alignLyrics()), every word from the start (3.10.0 to
// 3.11.0: Realign kept the words placed by hand); the lines the song sings
// that the text lacks added to it first, and said (3.13.0); Stop stops it.
// Every change is a step to undo, saved with the song
// (manifest.music.lyrics).

import { tr, trn } from "../src/i18n.js";
import { makeLyrics, retext, withTimes, withLanguage, languageOf, voiceOf, alignLyrics, beatOf, LYRICS_LANGUAGES } from "../src/lyrics.js";
import { barNumber } from "../src/grid.js";
import { RATE } from "../src/lyrics-align.js";
import { MODELS, loadEngine, kindFor } from "../src/whisper-engine.js";
import { fmtSize } from "./controls.js";

const $ = (id) => document.getElementById(id);
const MODEL_KEY = "euteria-lyrics-model";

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
  // ctx: {player, lyrics() (the song's, or null), set(lyrics) (the song's
  // lyrics now: a step), grid() (the song's bars), open() (whether the panel
  // is open), busy() (the Lyrics tab's busy dot changed), shown() (the card
  // drawn again: the box or the bars), synced() (the words just synced: the
  // card on them)}.
  constructor(ctx) {
    this.ctx = ctx;
    this.box = $("lyrics-text");
    this.status = $("lyrics-status");
    this.song = null; // the song the panel is for
    this.editing = false;
    this.boxFor = null; // the lyrics the box was opened with, or last kept from it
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

  // The box is open in the card (the words being changed as text, or none yet).
  get boxOpen() {
    return !!this.ctx.player.song && (this.editing || !this.ctx.lyrics());
  }

  wire() {
    this.fillModels();
    this.fillLanguages();
    $("lyrics-edit").addEventListener("click", () => this.toggleEdit());
    $("lyrics-align").addEventListener("click", () => this.align());
    $("lyrics-stop").addEventListener("click", () => this.job && this.job.abort.abort());
    // Typing in the box is editing: it stays open (and the buttons where they
    // are) until Done or Sync lyrics, though what is typed is kept as it is
    // left.
    this.box.addEventListener("input", () => {
      if (!this.editing) {
        this.editing = true;
        this.boxFor = this.ctx.lyrics();
        this.render();
      }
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
  }

  // The page in another language.
  relabel() {
    this.fillLanguages();
    this.modelsShown = false;
    this.fillModels();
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
    if (this.modelsShown) return;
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
    this.boxFor = null;
    this.box.value = "";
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

  // The panel and the box as the song and its lyrics are now. Cheap when
  // nothing changed (called as the page is updated).
  render() {
    const song = this.ctx.player.song;
    if (song !== this.song) this.reset();
    const lyrics = song ? this.ctx.lyrics() : null;
    // The lyrics changed elsewhere (an import, Undo) while the box was open
    // and nothing was typed in it since: the box closes on them.
    if (this.editing && lyrics !== this.boxFor && this.box.value === (this.boxFor ? this.boxFor.text : "")) {
      this.editing = false;
      this.boxFor = lyrics;
    }
    const running = !!this.job;
    const editing = this.boxOpen;
    if (this.box.hidden !== !editing) this.box.hidden = !editing;
    setOff(this.box, running);
    if (this.ctx.open() && !this.modelsShown) this.showModels();
    setText($("lyrics-edit"), editing ? tr("Done") : tr("Edit text"));
    setOff($("lyrics-edit"), running || !song || (editing && !lyrics && !this.box.value.trim()));
    const text = editing ? this.box.value.trim() : lyrics ? lyrics.text : "";
    setOff($("lyrics-align"), running || !song || !text);
    if ($("lyrics-stop").hidden !== !running) $("lyrics-stop").hidden = !running;
    setOff($("lyrics-model"), running);
    const language = $("lyrics-language");
    setOff(language, running || !song);
    const code = lyrics ? lyrics.language : this.language;
    if (language.value !== code) language.value = code;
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

  // Edit text: the box in the card, in view, with the words; Done: the words
  // kept.
  toggleEdit() {
    if (this.job) return;
    const lyrics = this.ctx.lyrics();
    if (!this.editing && lyrics) {
      this.editing = true;
      this.boxFor = lyrics;
      this.box.value = lyrics.text;
      this.render();
      this.ctx.shown();
      this.box.scrollIntoView({ block: "center", behavior: "smooth" });
      this.box.focus({ preventScroll: true });
      return;
    }
    const kept = this.applyText();
    if (kept) this.editing = false;
    this.render();
    this.ctx.shown();
  }

  // The words in the box kept as the song's lyrics (a step: the words still
  // there keep their times), none when it is emptied. The lyrics now.
  applyText() {
    const lyrics = this.ctx.lyrics();
    const text = this.box.value;
    if (lyrics && text === lyrics.text) return lyrics;
    const next = text.trim() ? (lyrics ? retext(lyrics, text) : makeLyrics(text, { language: this.language })) : null;
    if (next !== lyrics) this.ctx.set(next);
    this.boxFor = this.ctx.lyrics();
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

  // Sync lyrics: every word placed where Whisper hears it start.
  async align() {
    if (this.job) return;
    const player = this.ctx.player;
    const song = player.song;
    if (!song) return;
    const lyrics = this.editing || !this.ctx.lyrics() ? this.applyText() : this.ctx.lyrics();
    if (!lyrics) return;
    this.editing = false;
    if (!player.track("vocals")) {
      this.say(tr("Sync lyrics listens to the Vocals track: separate the song first (Separate, in Song analysis)."), "error");
      this.render();
      this.ctx.shown();
      return;
    }
    const model = $("lyrics-model").value;
    const language = languageOf(lyrics);
    const abort = new AbortController();
    this.job = { abort, song };
    this.ctx.busy();
    this.render();
    this.ctx.shown();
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
      const h = this.heard;
      const earlier = h && h.voice === voice && h.language === language && h.model === model ? h.heard : null;
      const got = await alignLyrics({
        lyrics,
        voice,
        engine,
        duration: song.duration,
        language,
        heard: earlier,
        signal: abort.signal,
        onStep: (w) => this.say(w.pass === 1 ? tr("Whisper listens to the voice: {k} of {n}…", { k: w.k + 1, n: w.of }) : tr("Whisper reads the words on the voice: {k} of {n}…", { k: w.k + 1, n: w.of })),
      });
      this.heard = { voice, language, model, heard: got.heard };
      if (player.song !== song) return;
      const now = this.ctx.lyrics();
      if (!now || now.text !== lyrics.text) {
        this.say(tr("The words changed meanwhile: sync them again."), "error");
        return;
      }
      // 3.13.0: the text with the lines added, when some were.
      const synced = got.lyrics && got.lyrics !== lyrics ? got.lyrics : now;
      this.ctx.set(withTimes(synced, got.final, new Set()));
      if (this.ctx.synced) this.ctx.synced(); // the card on the lyrics
      const s = Math.max(1, Math.round((performance.now() - t0) / 1000));
      const words = synced.words.length;
      const added = this.addedText(synced, got);
      if (got.refineError) this.say(`${tr("Synced in {s} s from what Whisper heard alone (it could not read the words: {error}). Check them as the song plays.", { s, error: got.refineError })}${added ? ` ${added}` : ""}`, "error");
      else this.say(`${trn(words, "{n} word synced in {s} s.", "{n} words synced in {s} s.", { s })}${added ? ` ${added}` : ""} ${tr("Check them as the song plays: drag a word to the beat where it is sung.")}`, "ok");
    } catch (e) {
      if (player.song !== song) return; // another song meanwhile: said nothing of it
      if (e && e.name === "AbortError") this.say(tr("Sync stopped."));
      else this.say(tr("Sync stopped: {error}", { error: (e && e.message) || e }), "error");
    } finally {
      if (this.job && this.job.abort === abort) this.job = null;
      this.ctx.busy();
      this.render();
      this.ctx.shown();
    }
  }

  // The lines the sync added (3.13.0), as said: each, or the same line added
  // over and over once with how many times, with the bar of its first word
  // (the time, without bars); four at most. "" when none.
  addedText(lyrics, got) {
    const list = got.added || [];
    if (!list.length) return "";
    const grid = this.ctx.grid ? this.ctx.grid() : null;
    const where = (line) => {
      const [lo, hi] = lyrics.spans[line];
      let t = NaN;
      for (let i = lo; i <= hi && !Number.isFinite(t); i++) t = got.final[i];
      if (!Number.isFinite(t)) return "";
      if (grid && grid.bars.length) {
        const { bar } = beatOf(grid, t);
        if (bar >= 0) return tr("bar {n}", { n: barNumber(grid, bar) });
      }
      return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    };
    const groups = [];
    list.forEach(({ line }, k) => {
      const text = lyrics.lines[line].text;
      const last = groups[groups.length - 1];
      if (last && last.text === text && list[k - 1].line === line - 1) last.times++;
      else groups.push({ text, times: 1, line });
    });
    const shown = groups.slice(0, 4).map((g) => {
      const at = where(g.line);
      const what = g.times > 1 ? `“${g.text}” ×${g.times}` : `“${g.text}”`;
      return at ? `${what} (${at})` : what;
    });
    const all = `${shown.join(", ")}${groups.length > 4 ? ", …" : ""}`;
    return trn(list.length, "Added {n} line the song sings and the text lacked: {lines}. Undo takes it away.", "Added {n} lines the song sings and the text lacked: {lines}. Undo takes them away.", { lines: all });
  }
}
