// The lyrics in the card (3.10.0 to 3.11.0: a card under the tracks; 3.12.0:
// the Lyrics tab of the card, app.js renderStage()): the song as the chord
// chart for MuseScore writes it. Its sections, each starting a row, their bars side by
// side as many as the card is wide, each as wide as its words (3.11.0: a beat
// at least as wide as a chord needs), the rows filled; in each bar its beats
// (the slots a chord may start on), the chord that starts on a beat above it
// and the words that start on it below (src/lyrics.js beatOf(), as
// chartWords() puts them in the chart), the bar's number and the note that
// starts on it. As the song plays its bar is lit, a line runs across its
// beats and the word sung is gold; the card keeps the bar in view (scrolling
// itself, not the page), unless it was just scrolled by hand. A song without
// bars, or words not synced yet: their lines.
//
// Or (3.11.0, the buttons over the lyrics, remembered in this browser) the
// text and chords, as a song book or a chord site writes them: a row per line
// sung, its words on the left, the chord over the word it changes on (over a
// space where no word starts with it; the first in the row, and those of a
// bar without words, even the same as before), a bar line where each bar
// starts; each row of a line from the bar line of the bar of its first word
// (3.13.0: the pickup after it; a bar shared with the line before, its bar
// line again and the chord playing over the first word) to the bar line that
// ends its last bar (3.13.1; none when the next line starts in it); the bars between the
// lines, one or two at the end of the line before, more a row of their
// chords; the sections' titles over their first rows. As the song plays the
// word sung is gold and its bar lit.
//
// A computer corrects the words here (the smartphone only reads them; a tap
// on a word takes the song to its bar). A click on a word selects it and takes
// the song to the start of its bar (playing, it plays on from there); with
// Shift, the words from the one selected to it. Dragged (in the bars), a word
// (the words selected, when it is one of them) goes to the beat it is dropped
// on, with the words already there, and those it passes are pushed on
// (src/lyrics.js shiftWords()): where the Vocals track starts a sound in that
// beat, else at its start. Alt+← → move the words selected a beat; a double
// click writes a word again (Return keeps it, Esc leaves it: more words split
// it, none takes it away); Backspace takes the words selected away; Esc
// deselects. A click on a beat (a chord, a bar line) takes the song there,
// and marks it: where words are pasted. 3.12.0: a double click where there is
// no word, a box for the words missing, written on that beat
// (writeWords()); Ctrl+C, Ctrl+X copy and cut the words selected (in their
// rhythm here, as text to the system's clipboard), Ctrl+V pastes them on the
// beat marked or before the words selected, in that rhythm, the words after
// them pushed on (pasteWords(); text from elsewhere, a beat each). All words
// alike (3.10.0 to 3.11.0: those placed by hand blue); those without a time
// yet, dashed, after the word before them. 3.15.0: a double click on a chord,
// or over a beat (a word) where none is shown, writes the chord of that beat
// (writeChordAt(): as the fields of Bars and chords do, the one way EUTERIA
// writes chords); the box for the words missing opens on the words' line
// (in the bars, under the chords; in a row of chords of the text, on the line
// under its chords, kept for them on a computer). Every change is a step to
// undo.
//
// 3.17.0: a click on a beat marks the part of it clicked, its chord or its
// words' line, no longer the whole beat; beside the words of a beat, those
// words are selected. The bar playing is no longer lit whole (it looked like
// a bar selected, and like the loop): its number (the bars) or its bar line
// (the text) gold, with the line across it and the word sung. The loop is
// shown as Tracks shows it (showLoop(); only shown here, set in Tracks). The
// keys' copy, cut and paste wait a moment for the page's own event (Chrome on
// a Mac sends it after the keys, and the words were pasted twice).

import { tr } from "../src/i18n.js";
import { beatOf, wordAt, shiftWords, slotsOf, slotIndexAt, rewriteWord, dropWords, voiceOnsets, placedCount, writeWords, copyWords, pasteWords } from "../src/lyrics.js";
import { barAt, barNumber, barLength, slotTimes, leadFrom } from "../src/grid.js";
import { sectionTitles, sectionColor } from "../src/sections.js";
import { notesAt } from "../src/notes.js";

const $ = (id) => document.getElementById(id);
const DRAG = 5; // px a word moves before it is dragged
const HANDS_OFF = 3000; // ms the card does not follow the song after it is scrolled by hand
const EDGE = 40; // px from the card's top or bottom where a drag scrolls it
const VIEW_KEY = "euteria-lyrics-view"; // "bars" or "text" (3.11.0)
const VIEWS = ["bars", "text"];
// Where a click lands: a beat of the bars, a beat of the text (with a chord
// or words), a bar line of the text.
const SPOTS = ".ls-beat:not(.ls-gone), .lt-cell, .lt-bl[data-bar]"; // 3.20.1: not the beats the lead bar does not have
// The keys' copy, cut and paste (3.17.0): the page's own event waited for
// (Chrome on a Mac sends it a moment after the keys), then done by the card;
// that event, coming later still, not acted on again.
const KEYS_WAIT = 150; // ms
const KEYS_LATE = 2000; // ms
// The loop shown (3.17.0): a beat it overlaps by less is not in it.
const LOOP_EPS = 0.005; // s

const readView = () => {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return VIEWS.includes(v) ? v : "bars";
  } catch (_) {
    return "bars";
  }
};

export class LyricsSheet {
  // ctx: {phone, player, grid(), lyrics(), set(lyrics) (a step), seek(t),
  // chord(bar, slot) (as shown: the key and the names of now), chordKey() (a
  // new value when the chords are shown otherwise), voice() (a promise of
  // the Vocals track's voice, or of null), shown() (whether the card is),
  // boxOpen() (the words being changed as text: the box in its place),
  // locked() (the words being aligned: read only meanwhile), writeChord(bar,
  // slot, text) (3.15.0: a chord written on a beat, as typed in the key of
  // now; true when the chords changed), chordsLocked() (the chords not to be
  // changed now)}.
  constructor(ctx) {
    this.ctx = ctx;
    this.card = $("lyrics-sheet");
    this.body = $("lyrics-bars");
    this.views = $("lyrics-views");
    this.view = readView(); // "bars" or "text" (3.11.0)
    this.sel = null; // the words selected: {lo, hi, anchor, words (3.12.0: those of the lyrics they were selected in)}
    this.caret = null; // the beat clicked, where words are pasted (3.12.0): {g (its slot), line (the text's row: its line; -1 a row of chords; null the bars)}
    this.clip = null; // the words copied here, in their rhythm (src/lyrics.js copyWords())
    this.asked = null; // a copy or paste asked by its keys, done by the page's own event (else here, a moment after): {k, at, done (here)}
    this.loopShown = null; // the loop as the card shows it (3.17.0): {key, drawn}
    this.drawn = null; // what the card shows: {lyrics, grid, chords, view, plain}
    this.wordEls = [];
    this.barEls = []; // the bars (the bars)
    this.cells = new Map(); // "bar:slot" -> its cell (the bars)
    this.segs = new Map(); // bar -> its pieces in the rows (the text)
    this.rowOf = []; // bar -> the row it starts in (the text)
    this.cur = { bar: -1, word: -1 };
    this.head = null; // the line running across the bar playing
    this.press = null; // a pointer down on the card
    this.drag = null;
    this.edit = null; // the word (or chord: {input, chord: {bar, slot}}) being written: {i, input}
    this.handScroll = 0; // when the card was last scrolled by hand
    this.voiceNow = null; // the voice, once read (for where a word moved goes)
    this.song = null; // the song the card is drawn for
    this.wire();
  }

  wire() {
    const body = this.body;
    body.addEventListener("pointerdown", (e) => this.down(e));
    body.addEventListener("pointermove", (e) => this.moveTo(e));
    body.addEventListener("pointerup", (e) => this.up(e));
    body.addEventListener("pointercancel", () => this.cancel());
    body.addEventListener("lostpointercapture", () => this.drag && this.cancel());
    body.addEventListener("dblclick", (e) => this.dbl(e));
    // Scrolled by hand (the wheel, a finger, its scroll bar): the card stops
    // following the song a moment.
    const byHand = () => (this.handScroll = performance.now());
    body.addEventListener("wheel", byHand, { passive: true });
    body.addEventListener("touchmove", byHand, { passive: true });
    body.addEventListener("pointerdown", (e) => e.target === body && byHand());
    // Wider or narrower: the line across the bar playing where its beat is now.
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => this.follow(true)).observe(body);
    this.views.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-view]");
      if (b && !b.disabled) this.setView(b.dataset.view);
    });
    this.showView();
    // A click anywhere else lets the words selected go, and the beat clicked
    // (the keys back to the page).
    document.addEventListener(
      "pointerdown",
      (e) => {
        if ((this.sel || this.caret) && !this.body.contains(e.target)) {
          this.sel = null;
          this.caret = null;
          this.showSel();
        }
      },
      true
    );
    // Copy, cut and paste (3.12.0): the page's own events (the system's
    // clipboard), the keys of the card first (key()).
    document.addEventListener("copy", (e) => this.onCopy(e, false));
    document.addEventListener("cut", (e) => this.onCopy(e, true));
    document.addEventListener("paste", (e) => this.onPaste(e));
  }

  // The bars or the text and chords (3.11.0): the card drawn so, the choice
  // kept in this browser.
  setView(view) {
    if (!VIEWS.includes(view) || view === this.view) return;
    this.view = view;
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch (_) {}
    this.cancel();
    this.showView();
    this.drawn = null; // drawn again, at the bar playing
    this.render();
  }

  // The button of the view shown pressed, its how-to shown.
  showView() {
    for (const b of this.views.querySelectorAll("button[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === this.view));
    for (const p of document.querySelectorAll("#stage-head .ls-how[data-view]")) p.hidden = p.dataset.view !== this.view;
    this.body.dataset.view = this.view;
  }

  // Another song: nothing selected, the voice read again when needed, the
  // card at its top.
  reset() {
    this.song = this.ctx.player.song;
    this.sel = null;
    this.caret = null;
    this.voiceNow = null;
    this.drawn = null;
    this.handScroll = 0;
    this.cancel();
    if (this.edit) {
      this.edit.input.remove();
      this.edit = null;
    }
    this.wordEls = [];
    this.barEls = [];
    this.cells = new Map();
    this.segs = new Map();
    this.rowOf = [];
    this.head = null;
    this.body.replaceChildren();
    this.body.scrollTop = 0;
  }

  // The page in another language: the card drawn again.
  relabel() {
    this.drawn = null;
    this.render();
  }

  // The card as the song is now; the bar playing lit. Cheap when nothing
  // changed (called as the page is updated).
  render() {
    if (this.ctx.player.song !== this.song) this.reset();
    const show = this.ctx.shown();
    if (this.card.hidden !== !show) this.card.hidden = !show;
    if (!show) return;
    const box = this.ctx.boxOpen();
    if (this.body.hidden !== box) this.body.hidden = box;
    if (box) {
      this.viewsOff(true);
      return;
    }
    const lyrics = this.ctx.lyrics();
    const grid = this.ctx.grid();
    const chords = this.ctx.chordKey();
    if (this.edit) return; // a word being written again: the card as it is
    if (!this.drawn || this.drawn.lyrics !== lyrics || this.drawn.grid !== grid || this.drawn.chords !== chords) this.draw(lyrics, grid, chords);
    // The views alike while the words are only lines (no bars, no times).
    this.viewsOff(!this.drawn || this.drawn.plain);
    this.follow();
    this.showLoop();
  }

  viewsOff(off) {
    for (const b of this.views.querySelectorAll("button[data-view]")) if (b.disabled !== off) b.disabled = off;
  }

  // Where each word is shown: {at ("bar:slot" of each word, those without a
  // time on the beat of the word before them; before the first bar, on its
  // first beat), g (the same beat, its index in slots), unplaced (by word: no
  // time yet)}.
  places(lyrics, grid, slots) {
    const n = lyrics.words.length;
    const at = new Array(n);
    const g = new Int32Array(n);
    const unplaced = new Uint8Array(n);
    let last = [0, 0];
    lyrics.words.forEach((w, i) => {
      const t = lyrics.times[i];
      if (Number.isFinite(t)) {
        let { bar, slot } = beatOf(grid, t);
        if (bar < 0) [bar, slot] = [0, 0];
        last = [bar, slot];
      } else unplaced[i] = 1;
      at[i] = `${last[0]}:${last[1]}`;
      g[i] = Math.max(0, Math.min(slots.count - 1, slots.first[last[0]] + last[1]));
    });
    return { at, g, unplaced };
  }

  // The card drawn (again: where it was scrolled to; the first time for the
  // song or the view, at the bar playing).
  draw(lyrics, grid, chords) {
    const first = !this.drawn;
    const top = this.body.scrollTop;
    this.drawn = { lyrics, grid, chords, view: this.view, plain: true };
    this.cur = { bar: -1, word: -1 };
    this.head = null;
    this.wordEls = [];
    this.barEls = [];
    this.cells = new Map();
    this.segs = new Map();
    this.rowOf = [];
    // The words selected no longer there (3.12.0: words written, pasted, taken away, or
    // that undone): let go.
    if (this.sel && (!lyrics || this.sel.hi >= lyrics.words.length || (this.sel.words && this.sel.words !== lyrics.words))) this.sel = null;
    if (this.caret && !grid.bars.length) this.caret = null;
    if (!lyrics) {
      this.body.replaceChildren();
      return;
    }
    if (!grid.bars.length || !placedCount(lyrics)) {
      this.body.replaceChildren(this.plain(lyrics, grid.bars.length > 0));
      this.follow(true);
      return;
    }
    this.drawn.plain = false;
    const slots = slotsOf(grid);
    const places = this.places(lyrics, grid, slots);
    this.body.replaceChildren(this.view === "text" ? this.textOf(lyrics, grid, slots, places) : this.barsOf(lyrics, grid, slots, places));
    this.showSel();
    if (!first) this.body.scrollTop = top;
    this.follow(true, first);
  }

  // A word as the card shows it.
  wordEl(lyrics, i, unplaced) {
    const w = document.createElement("span");
    w.className = "lw";
    if (unplaced[i]) w.classList.add("unplaced");
    w.dataset.w = String(i);
    w.textContent = lyrics.words[i].text;
    this.wordEls[i] = w;
    return w;
  }

  // ----- the bars ---------------------------------------------------------------------

  barsOf(lyrics, grid, slots, { at, unplaced }) {
    const out = document.createDocumentFragment();
    const byCell = new Map();
    at.forEach((cell, i) => {
      if (!byCell.has(cell)) byCell.set(cell, []);
      byCell.get(cell).push(i);
    });
    const sections = grid.sections || [];
    const titles = sectionTitles(sections);
    // The blocks of bars: each section, and the bars between (or before) them.
    const blocks = [];
    let i = 0;
    const n = grid.bars.length;
    while (i < n) {
      const s = sections.findIndex((x) => x.lo <= i && i <= x.hi);
      if (s >= 0) {
        const hi = Math.min(n - 1, sections[s].hi);
        blocks.push({ lo: i, hi, title: titles[s], color: sectionColor(sections[s]) });
        i = hi + 1;
      } else {
        let hi = i;
        while (hi + 1 < n && !sections.some((x) => x.lo <= hi + 1 && hi + 1 <= x.hi)) hi++;
        blocks.push({ lo: i, hi, title: "" });
        i = hi + 1;
      }
    }
    for (const b of blocks) {
      const block = document.createElement("div");
      block.className = "ls-block";
      if (b.title) {
        const title = document.createElement("div");
        title.className = "ls-title";
        title.textContent = b.title;
        title.style.setProperty("--sec", b.color);
        block.append(title);
      }
      const row = document.createElement("div");
      row.className = "ls-row";
      for (let bar = b.lo; bar <= b.hi; bar++) row.append(this.barEl(lyrics, grid, slots, bar, byCell, unplaced));
      block.append(row);
      out.append(block);
    }
    return out;
  }

  barEl(lyrics, grid, slots, bar, byCell, unplaced) {
    const el = document.createElement("div");
    el.className = "ls-bar";
    el.dataset.bar = String(bar);
    const top = document.createElement("div");
    top.className = "ls-top";
    const num = document.createElement("span");
    num.className = "ls-num";
    num.textContent = String(barNumber(grid, bar));
    top.append(num);
    const note = notesAt(grid.notes, bar).find((x) => x.lo === bar);
    if (note) {
      const text = document.createElement("span");
      text.className = "ls-note";
      text.textContent = note.text;
      text.title = note.text;
      top.append(text);
    }
    el.append(top);
    const beats = document.createElement("div");
    beats.className = "ls-beats";
    const count = slots.first[bar + 1] - slots.first[bar];
    beats.style.setProperty("--beats", String(count));
    const gone = bar === 0 ? leadFrom(grid) : 0; // 3.20.1
    for (let k = 0; k < count; k++) {
      const cell = document.createElement("div");
      // The beats the lead bar does not have (before the song): grey,
      // taking no word and no chord.
      cell.className = k < gone ? "ls-beat ls-gone" : "ls-beat";
      cell.dataset.bar = String(bar);
      cell.dataset.slot = String(k);
      const chord = document.createElement("div");
      chord.className = "ls-chord";
      chord.textContent = this.ctx.chord(bar, k) || "";
      const words = document.createElement("div");
      words.className = "ls-words";
      for (const i of byCell.get(`${bar}:${k}`) || []) {
        if (words.childNodes.length) words.append(" ");
        words.append(this.wordEl(lyrics, i, unplaced));
      }
      cell.append(chord, words);
      beats.append(cell);
      this.cells.set(`${bar}:${k}`, cell);
    }
    el.append(beats);
    this.barEls[bar] = el;
    return el;
  }

  // ----- the text and chords (3.11.0) ------------------------------------------------

  textOf(lyrics, grid, slots, { g, unplaced }) {
    // The beats of the words in order (a word never before the one before it).
    g = Int32Array.from(g);
    for (let i = 1; i < g.length; i++) if (g[i] < g[i - 1]) g[i] = g[i - 1];
    const chord = Array.from({ length: slots.count }, (_, q) => this.ctx.chord(slots.bar[q], slots.slot[q]) || "");
    const before = new Array(slots.count); // the chord playing before each beat
    let playing = "";
    for (let q = 0; q < slots.count; q++) {
      before[q] = playing;
      if (chord[q]) playing = chord[q];
    }
    const sections = grid.sections || [];
    const titles = sectionTitles(sections);
    const out = document.createDocumentFragment();
    let sec = -1;
    let stanza = -1;
    for (const row of textRows(lyrics, slots, g, chord, before, sections)) {
      const s = sections.findIndex((x) => x.lo <= row.home && row.home <= x.hi);
      if (s !== sec) {
        if (s >= 0 && titles[s]) {
          const title = document.createElement("div");
          title.className = "ls-title lt-title";
          title.textContent = titles[s];
          title.style.setProperty("--sec", sectionColor(sections[s]));
          out.append(title);
        }
        sec = s;
      }
      const el = this.rowEl(lyrics, grid, slots, g, chord, before, row, unplaced);
      if (row.kind === "line") {
        const st = lyrics.lines[row.line].stanza;
        if (stanza >= 0 && st !== stanza) el.classList.add("lt-stanza");
        stanza = st;
      }
      out.append(el);
    }
    return out;
  }

  // A row of the text: the beats it runs over, each bar a piece (its bar
  // line, with its number over it, 3.21.0; its beats with a chord or words);
  // a beat already in the row before (a line sharing it) only with this
  // line's words.
  rowEl(lyrics, grid, slots, g, chord, before, row, unplaced) {
    const el = document.createElement("div");
    const line = row.kind === "line";
    el.className = line ? "lt-row lt-line" : "lt-row lt-chords";
    if (line) el.dataset.line = String(row.line);
    const words = new Map(); // beat -> the line's words on it
    const sung = new Set(); // the bars with its words
    if (line) {
      const [lo, hi] = lyrics.spans[row.line];
      for (let i = lo; i <= hi; i++) {
        if (!words.has(g[i])) words.set(g[i], []);
        words.get(g[i]).push(i);
        sung.add(slots.bar[g[i]]);
      }
    }
    let seg = null;
    const close = () => {
      // A bar with nothing on it (held, or without a chord): a space, to see it.
      if (seg && !seg.querySelector(".lt-cell")) {
        const r = rest(+seg.dataset.bar, 0, line);
        if (!line && this.under()) r.append(under());
        seg.append(r);
      }
    };
    const piece = (bar) => {
      if (seg && +seg.dataset.bar === bar) return seg;
      close();
      seg = document.createElement("span");
      seg.className = "lt-seg";
      seg.dataset.bar = String(bar);
      el.append(seg);
      if (!this.segs.has(bar)) this.segs.set(bar, []);
      this.segs.get(bar).push(seg);
      if (!this.rowOf[bar]) this.rowOf[bar] = el;
      return seg;
    };
    let shown = false; // a chord shown in the row yet
    for (let q = row.lo; q <= row.hi; q++) {
      const bar = slots.bar[q];
      const k = slots.slot[q];
      const fresh = q >= row.from;
      // A line starts with its bar line (3.13.0), that of a bar shared with
      // the line before too.
      if (k === 0 && (fresh || (line && q === row.lo))) {
        const b = document.createElement("span");
        b.className = "lt-bl";
        b.dataset.bar = String(bar);
        b.dataset.slot = "0";
        b.dataset.num = String(barNumber(grid, bar)); // 3.21.0: over it, as in Bars (app.css)
        piece(bar).append(b);
      }
      const ws = words.get(q);
      // In a row starting in a bar shared with the line before: over its
      // first word the chord playing there (3.13.0).
      const text = fresh ? chord[q] || (line && !shown && ws && row.lo < row.from ? before[q] : "") : "";
      // In a line: a chord where it changes, the first in the row, those of
      // a bar without its words; in a row of chords: each.
      const show = !!text && (!line || !shown || text !== before[q] || !sung.has(bar));
      if (!show && !ws) continue;
      if (show) shown = true;
      const cell = document.createElement("span");
      cell.className = "lt-cell";
      cell.dataset.bar = String(bar);
      cell.dataset.slot = String(k);
      const c = document.createElement("span");
      c.className = "lt-ch";
      c.textContent = show ? text : "";
      cell.append(c);
      if (line) {
        const w = document.createElement("span");
        w.className = "lt-ws";
        if (ws) {
          for (const i of ws) {
            if (w.childNodes.length) w.append(" ");
            w.append(this.wordEl(lyrics, i, unplaced));
          }
        } else cell.classList.add("lt-rest");
        cell.append(w);
      } else if (this.under()) cell.append(under());
      piece(bar).append(cell);
    }
    close();
    // The bar line that ends the row: a row of chords always; a line where
    // its bar ends (3.13.1; not when the next line starts in that bar).
    if (seg && (!line || row.hi + 1 >= slots.count || slots.slot[row.hi + 1] === 0)) {
      const end = document.createElement("span");
      end.className = "lt-bl lt-end";
      seg.append(end);
    }
    return el;
  }

  // A song without bars, or words without times: their lines.
  plain(lyrics, bars, hint = true) {
    const box = document.createElement("div");
    box.className = "ls-lines";
    if (hint) {
      const p = document.createElement("p");
      p.className = "hint";
      p.textContent = bars ? tr("The words go on the bars once they are synced (Sync lyrics, on a computer).") : tr("The words go on the bars once the song has them (Detect tempo, in Song analysis).");
      box.append(p);
    }
    lyrics.lines.forEach((line, l) => {
      const row = document.createElement("div");
      row.className = "ls-line";
      const [lo, hi] = lyrics.spans[l];
      for (let i = lo; i <= hi; i++) {
        const w = document.createElement("span");
        w.className = "lw";
        w.dataset.w = String(i);
        w.textContent = lyrics.words[i].text;
        this.wordEls[i] = w;
        if (i > lo) row.append(" ");
        row.append(w);
      }
      box.append(row);
    });
    return box;
  }

  // The text and chords of the song as they are now, to print (3.12.0, app.js
  // printLyrics()): the rows of the text (its lines without bars or times),
  // built apart from what the card shows. null: no lyrics.
  printSheet() {
    const lyrics = this.ctx.lyrics();
    const grid = this.ctx.grid();
    if (!lyrics) return null;
    const keep = [this.wordEls, this.segs, this.rowOf];
    this.wordEls = [];
    this.segs = new Map();
    this.rowOf = [];
    this.printing = true;
    try {
      if (!grid.bars.length || !placedCount(lyrics)) return this.plain(lyrics, false, false);
      const slots = slotsOf(grid);
      return this.textOf(lyrics, grid, slots, this.places(lyrics, grid, slots));
    } finally {
      [this.wordEls, this.segs, this.rowOf] = keep;
      this.printing = false;
    }
  }

  // The words selected outlined; the beat clicked too (where words are
  // pasted).
  showSel() {
    for (const el of this.body.querySelectorAll(".lw.sel")) el.classList.remove("sel");
    for (const el of this.body.querySelectorAll(".ls-caret")) el.classList.remove("ls-caret");
    if (this.sel) for (let i = this.sel.lo; i <= this.sel.hi; i++) if (this.wordEls[i]) this.wordEls[i].classList.add("sel");
    const c = this.caret;
    if (!c || !this.drawn || !this.drawn.grid.bars.length) return;
    const slots = slotsOf(this.drawn.grid);
    if (c.g >= slots.count) return;
    const el = this.caretEl(c, slots.bar[c.g], slots.slot[c.g]);
    if (el) el.classList.add("ls-caret");
  }

  // Where the beat clicked is marked (3.17.0): the part of it clicked, its
  // chord or its words' line (in the text, in the row clicked); a bar line
  // of the text itself.
  caretEl(c, bar, slot) {
    const part = (cell) => cell && (cell.querySelector(c.part === "chord" ? ".ls-chord, .lt-ch" : ".ls-words, .lt-ws") || cell);
    if (this.drawn.view !== "text") return part(this.cells.get(`${bar}:${slot}`));
    const at = `[data-bar="${bar}"][data-slot="${slot}"]`;
    const row = c.line === null || c.line === undefined ? "" : c.line >= 0 ? `.lt-row[data-line="${c.line}"] ` : ".lt-row.lt-chords ";
    const bl = slot === 0 ? (row && this.body.querySelector(`${row}.lt-bl[data-bar="${bar}"]`)) || this.body.querySelector(`.lt-bl[data-bar="${bar}"]`) : null;
    if (c.part === "line" && bl) return bl;
    const cell = (row && this.body.querySelector(`${row}.lt-cell${at}`)) || this.body.querySelector(`.lt-cell${at}`);
    return cell ? part(cell) : bl;
  }

  // The bar playing lit, the line across its beats (the bars), the word sung
  // gold; the bar kept in view as the song plays (scroll: now, playing or
  // not).
  follow(force = false, scroll = false) {
    const d = this.drawn;
    if (!d || !d.lyrics) return;
    const player = this.ctx.player;
    const t = player.position;
    const grid = d.grid;
    const word = wordAt(d.lyrics, t);
    if (word !== this.cur.word || force) {
      const old = this.wordEls[this.cur.word];
      if (old) old.classList.remove("lit");
      if (this.wordEls[word]) this.wordEls[word].classList.add("lit");
    }
    let bar = -1;
    if (grid.bars.length) {
      bar = barAt(grid, t);
      if (bar >= 0 && bar === grid.bars.length - 1 && t >= grid.bars[bar] + barLength(grid, bar)) bar = -1;
    }
    if (d.view === "text") {
      // The text: the pieces of the bar lit, its row kept in view.
      if (bar !== this.cur.bar || force) {
        for (const el of this.segs.get(this.cur.bar) || []) el.classList.remove("lt-on");
        for (const el of this.segs.get(bar) || []) el.classList.add("lt-on");
        const row = this.rowOf[bar];
        if (row && (player.playing || scroll)) this.keepInView(row, scroll);
      }
      this.cur = { bar, word };
      return;
    }
    if (bar !== this.cur.bar || force) {
      const old = this.barEls[this.cur.bar];
      if (old) old.classList.remove("ls-cur");
      const el = this.barEls[bar];
      if (el) {
        el.classList.add("ls-cur");
        if (!this.head) {
          this.head = document.createElement("div");
          this.head.className = "ls-head";
        }
        el.querySelector(".ls-beats").append(this.head);
        if (player.playing || scroll) this.keepInView(el, scroll);
      } else if (this.head) this.head.remove();
    }
    this.cur = { bar, word };
    if (bar >= 0 && this.head && this.head.isConnected) {
      const at = slotsAt(grid, bar);
      const close = grid.bars[bar] + barLength(grid, bar);
      let k = 0;
      // (3.20.1: of the slots at the same time, the last: the lead bar's
      // first beat the song has after those it does not have.)
      for (let j = 1; j < at.length; j++) if (t >= at[j] && at[j] < close) k = j;
      const cell = this.cells.get(`${bar}:${k}`);
      if (cell) {
        const end = k + 1 < at.length && at[k + 1] > at[k] ? at[k + 1] : close;
        const frac = Math.max(0, Math.min(1, (t - at[k]) / Math.max(1e-3, end - at[k])));
        const left = `${Math.round(cell.offsetLeft + frac * cell.offsetWidth)}px`;
        if (this.head.style.left !== left) this.head.style.left = left;
      }
    }
  }

  // The bar playing kept in view in the card: its row a third down when it
  // comes near the bottom or out of view (not while the card was just
  // scrolled by hand, nor while a word is dragged).
  keepInView(el, now = false) {
    if (this.drag || (!now && performance.now() - this.handScroll < HANDS_OFF)) return;
    const body = this.body;
    const top = el.offsetTop; // in the card's scroll (.ls-bars is positioned)
    const view = body.clientHeight;
    if (top >= body.scrollTop && top + el.offsetHeight <= body.scrollTop + view * 0.75) return;
    body.scrollTo({ top: Math.max(0, top - view / 3), behavior: "smooth" });
  }

  // ----- the loop (3.17.0) ------------------------------------------------------------

  // The loop, as Tracks shows it (only shown here: it is set in Tracks): the
  // beats in it on the loop's colour, a band over them, an edge where it
  // starts and where it ends. In the bars each beat as far as the loop runs
  // in it; in the text and chords, textLoop(). Drawn again when the loop or
  // the card changes.
  showLoop() {
    const d = this.drawn;
    const lp = this.ctx.player.loop || {};
    const on = !!(d && d.lyrics && !d.plain && d.grid.bars.length && lp.on && lp.end > lp.start);
    const key = on ? `${lp.start}:${lp.end}` : "";
    if (this.loopShown && this.loopShown.key === key && this.loopShown.drawn === d) return;
    this.loopShown = { key, drawn: d };
    for (const el of this.body.querySelectorAll(".ls-loop")) el.remove();
    for (const el of this.body.querySelectorAll(".lt-loop, .lt-loop-bl")) el.classList.remove("lt-loop", "lt-loop-from", "lt-loop-to", "lt-loop-bl");
    if (!on) return;
    const grid = d.grid;
    const slots = slotsOf(grid);
    const { start, end } = lp;
    if (d.view === "text") {
      this.textLoop(grid, slots, start, end);
      return;
    }
    for (let q = 0; q < slots.count; q++) {
      const a = slots.start[q];
      const b = slots.end[q];
      if (b <= start + LOOP_EPS || a >= end - LOOP_EPS) continue;
      const cell = this.cells.get(`${slots.bar[q]}:${slots.slot[q]}`);
      if (!cell) continue;
      const span = Math.max(1e-3, b - a);
      const el = document.createElement("div");
      el.className = "ls-loop";
      if (start > a - LOOP_EPS) el.classList.add("ls-loop-from");
      if (end < b + LOOP_EPS) el.classList.add("ls-loop-to");
      el.style.left = `${(Math.max(0, (start - a) / span) * 100).toFixed(2)}%`;
      el.style.right = `${(Math.max(0, (b - end) / span) * 100).toFixed(2)}%`;
      cell.append(el);
    }
  }

  // The loop in the text and chords: the pieces of the bars in it whole; of
  // a bar it starts or ends in, the beats in it shown there (a chord, words);
  // its edges where the text shows it start and end, on the first and the
  // last of them (the beats before and after them shown nowhere, or with
  // nothing on them): on a bar line there, the bar line.
  textLoop(grid, slots, start, end) {
    const out = (a, b) => b <= start + LOOP_EPS || a >= end - LOOP_EPS;
    const marked = [];
    for (let bar = 0; bar < grid.bars.length; bar++) {
      const q0 = slots.first[bar];
      const q1 = slots.first[bar + 1] - 1;
      if (q1 < q0 || out(slots.start[q0], slots.end[q1])) continue;
      if (start <= slots.start[q0] + LOOP_EPS && end >= slots.end[q1] - LOOP_EPS) {
        marked.push(...(this.segs.get(bar) || []));
        continue;
      }
      for (let q = q0; q <= q1; q++) if (!out(slots.start[q], slots.end[q])) marked.push(...this.body.querySelectorAll(`.lt-cell[data-bar="${bar}"][data-slot="${slots.slot[q]}"]`));
    }
    if (!marked.length) return;
    marked.sort((x, y) => (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    for (const el of marked) el.classList.add("lt-loop");
    const edge = (el, from) => {
      const bl = el.classList.contains("lt-seg") ? (from ? el.firstElementChild : el.lastElementChild) : null;
      if (bl && bl.classList.contains("lt-bl") && (from || bl.classList.contains("lt-end"))) bl.classList.add("lt-loop-bl");
      else el.classList.add(from ? "lt-loop-from" : "lt-loop-to");
    };
    edge(marked[0], true);
    edge(marked[marked.length - 1], false);
  }

  // ----- the pointer ----------------------------------------------------------------

  down(e) {
    if (e.button !== 0 || this.edit) return;
    const w = e.target.closest(".lw");
    const cell = e.target.closest(SPOTS);
    if (!w && !cell) return;
    this.press = { i: w ? +w.dataset.w : -1, cell, part: cell ? partOf(cell, e.target, e.clientY) : null, x: e.clientX, y: e.clientY, shift: e.shiftKey, id: e.pointerId };
    if (w && this.editable()) {
      e.preventDefault(); // no text selected while dragging
      // The keys to the card (Alt+← →, Backspace), not to a field typed in before.
      const typed = document.activeElement;
      if (typed && typed !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(typed.tagName)) typed.blur();
      this.readVoice();
    }
  }

  moveTo(e) {
    const p = this.press;
    // Dragged in the bars only (the text: a click, a double click).
    if (!p || p.id !== e.pointerId || !this.editable() || p.i < 0 || !this.drawn || this.drawn.view !== "bars") return;
    if (!this.drag) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG) return;
      // Dragged: the pointer the card's until it is let go (a click, or a
      // double click, before: the word's).
      try {
        this.body.setPointerCapture(e.pointerId);
      } catch (_) {}
      this.startDrag(p.i);
    }
    const d = this.drag;
    d.ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY - 10}px)`;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const cell = under && under.closest && under.closest("#lyrics-bars .ls-beat:not(.ls-gone)");
    if (cell !== d.target) {
      if (d.target) d.target.classList.remove("ls-target");
      d.target = cell || null;
      if (cell) cell.classList.add("ls-target");
    }
    const r = this.body.getBoundingClientRect();
    d.edge = e.clientY < r.top + EDGE ? -1 : e.clientY > r.bottom - EDGE ? 1 : 0;
    if (d.edge && !d.scrolling) this.edgeScroll();
  }

  // While a word is dragged near the card's top or bottom: the card scrolls.
  edgeScroll() {
    const d = this.drag;
    if (!d || !d.edge) {
      if (d) d.scrolling = false;
      return;
    }
    d.scrolling = true;
    this.body.scrollTop += d.edge * 12;
    requestAnimationFrame(() => this.edgeScroll());
  }

  startDrag(i) {
    const sel = this.sel;
    const [lo, hi] = sel && sel.lo <= i && i <= sel.hi ? [sel.lo, sel.hi] : [i, i];
    if (!(sel && sel.lo <= i && i <= sel.hi)) this.sel = { lo: i, hi: i, anchor: i, words: this.drawn.lyrics.words };
    this.showSel();
    const lyrics = this.drawn.lyrics;
    const ghost = document.createElement("div");
    ghost.className = "ls-ghost";
    ghost.textContent = lyrics.words
      .slice(lo, hi + 1)
      .map((w) => w.text)
      .join(" ");
    document.body.append(ghost);
    for (let j = lo; j <= hi; j++) if (this.wordEls[j]) this.wordEls[j].classList.add("dragging");
    this.drag = { i, lo, hi, ghost, target: null, edge: 0, scrolling: false };
  }

  async up(e) {
    const p = this.press;
    if (!p || p.id !== e.pointerId) return;
    this.press = null;
    const d = this.drag;
    if (d) {
      const target = d.target;
      this.cancel();
      if (target) await this.drop(d, +target.dataset.bar, +target.dataset.slot);
      return;
    }
    const lyrics = this.drawn && this.drawn.lyrics;
    if (!lyrics) return;
    const grid = this.drawn.grid;
    if (p.i >= 0) {
      // A word: selected (with Shift, from the one selected), the song from its bar.
      if (!this.ctx.phone) {
        if (p.shift && this.sel) {
          const a = this.sel.anchor;
          this.sel = { lo: Math.min(a, p.i), hi: Math.max(a, p.i), anchor: a, words: lyrics.words };
        } else this.sel = { lo: p.i, hi: p.i, anchor: p.i, words: lyrics.words };
        this.caret = null;
        this.showSel();
      }
      if (p.shift) return;
      if (p.cell) this.ctx.seek(grid.bars[+p.cell.dataset.bar]);
      else {
        const t = this.wordTime(lyrics, p.i); // no bars: a second before it
        if (Number.isFinite(t)) this.ctx.seek(Math.max(0, t - 1));
      }
      return;
    }
    // A beat: the song from it; on a computer, where words are pasted, the
    // part of it clicked marked (3.17.0: its chord, or its words' line; no
    // longer the whole beat). Its words, clicked beside them: selected, the
    // song from its bar, as a word clicked (3.17.0).
    if (p.cell && grid.bars.length) {
      const ws = p.part === "words" ? [...p.cell.querySelectorAll(".lw")].map((x) => +x.dataset.w) : [];
      if (ws.length) {
        if (!this.ctx.phone) {
          const lo = Math.min(...ws);
          this.sel = { lo, hi: Math.max(...ws), anchor: lo, words: lyrics.words };
          this.caret = null;
          this.showSel();
        }
        this.ctx.seek(grid.bars[+p.cell.dataset.bar]);
        return;
      }
      const at = slotsAt(grid, +p.cell.dataset.bar);
      const t = at[+p.cell.dataset.slot];
      if (Number.isFinite(t)) this.ctx.seek(t);
      this.sel = null;
      this.caret = this.editable() ? this.spotOf(p.cell, p.part) : null;
      this.showSel();
    }
  }

  // A beat of the card as where words go: {g (its slot), line (in a row of
  // the text: its line, -1 in a row of chords; the bars: null), part (3.17.0:
  // where it is marked: "chord", "words", "line" a bar line of the text)}.
  spotOf(cell, part = "words") {
    const slots = slotsOf(this.drawn.grid);
    const bar = +cell.dataset.bar;
    if (!(bar >= 0 && bar < this.drawn.grid.bars.length)) return null;
    const g = Math.min(slots.count - 1, slots.first[bar] + (+cell.dataset.slot || 0));
    const row = cell.closest(".lt-row");
    return { g, line: row ? (row.dataset.line !== undefined ? +row.dataset.line : -1) : null, part: cell.classList.contains("lt-bl") ? "line" : part || "words" };
  }

  // The time of word i, or of the word with one before it.
  wordTime(lyrics, i) {
    for (let j = i; j >= 0; j--) if (Number.isFinite(lyrics.times[j])) return lyrics.times[j];
    return NaN;
  }

  cancel() {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    d.edge = 0;
    d.ghost.remove();
    if (d.target) d.target.classList.remove("ls-target");
    for (const el of this.body.querySelectorAll(".lw.dragging")) el.classList.remove("dragging");
  }

  // The words dragged on the beat dropped on: the one grabbed there, the
  // others with it, those in the way pushed on.
  async drop(d, bar, slot) {
    const lyrics = this.drawn.lyrics;
    const grid = this.drawn.grid;
    const slots = slotsOf(grid);
    const from = Number.isFinite(lyrics.times[d.i]) ? slotIndexAt(grid, slots, lyrics.times[d.i]) : slotIndexAt(grid, slots, this.wordTime(lyrics, d.i));
    const to = slots.first[bar] + slot;
    await this.moveSel(d.lo, d.hi, to - from);
  }

  async moveSel(lo, hi, delta) {
    const lyrics = this.ctx.lyrics();
    if (!lyrics || !delta) return;
    const voice = await this.readVoice();
    const now = this.ctx.lyrics();
    if (now !== lyrics) return; // changed meanwhile
    const next = shiftWords(lyrics, lo, hi, delta, this.ctx.grid(), voiceOnsets(voice));
    if (next) this.ctx.set(next);
  }

  // The voice of the Vocals track (where a word moved goes), read once.
  async readVoice() {
    if (this.voiceNow) return this.voiceNow;
    try {
      this.voiceNow = await this.ctx.voice();
    } catch (_) {
      this.voiceNow = null;
    }
    return this.voiceNow;
  }

  // ----- a word written again -----------------------------------------------------

  dbl(e) {
    if (!this.editable()) return;
    const w = e.target.closest(".lw");
    const ch = !w && e.target.closest(".ls-chord, .lt-ch");
    if (ch) {
      this.writeChordAt(ch);
      return;
    }
    if (!w) {
      const cell = e.target.closest(".ls-beat, .lt-cell");
      if (cell) this.writeAt(cell);
      return;
    }
    const i = +w.dataset.w;
    const lyrics = this.drawn && this.drawn.lyrics;
    if (!lyrics) return;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "ls-edit";
    input.value = lyrics.words[i].text;
    input.spellcheck = false;
    input.size = Math.max(4, input.value.length + 2);
    input.setAttribute("aria-label", tr("The word, written again"));
    this.edit = { i, input, lyrics };
    w.replaceWith(input);
    input.focus();
    input.select();
    const done = (keep) => {
      if (!this.edit || this.edit.input !== input) return;
      const value = input.value;
      this.edit = null;
      this.drawn = null; // drawn again
      if (keep && value !== lyrics.words[i].text && this.ctx.lyrics() === lyrics) {
        this.sel = null;
        this.ctx.set(rewriteWord(lyrics, i, value));
      }
      this.render();
    };
    input.addEventListener("keydown", (k) => {
      if (k.key === "Enter") {
        k.preventDefault();
        done(true);
      } else if (k.key === "Escape") {
        k.preventDefault();
        k.stopPropagation();
        done(false);
      }
    });
    input.addEventListener("blur", () => done(true));
  }

  // A double click where there is no word (3.12.0): a box on that beat for
  // the words missing; Return writes them there (src/lyrics.js
  // writeWords(): in the line nearest them; in a row of chords of the text,
  // a line of their own), Esc leaves it.
  writeAt(cell) {
    const lyrics = this.drawn && this.drawn.lyrics;
    if (!lyrics || !this.drawn.grid.bars.length) return;
    const spot = this.spotOf(cell, "words");
    if (!spot) return;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "ls-edit ls-new";
    input.spellcheck = false;
    input.size = 10;
    input.placeholder = tr("words");
    input.setAttribute("aria-label", tr("The words missing, written on this beat"));
    this.edit = { input, lyrics };
    (cell.querySelector(".ls-words, .lt-ws") || cell).append(input);
    this.sel = null;
    this.caret = spot;
    this.showSel();
    input.focus();
    const done = async (keep) => {
      if (!this.edit || this.edit.input !== input) return;
      const value = input.value;
      this.edit = null;
      this.drawn = null; // drawn again
      if (keep && value.trim() && this.ctx.lyrics() === lyrics) {
        const voice = await this.readVoice();
        if (this.ctx.lyrics() === lyrics) {
          const got = writeWords(lyrics, this.ctx.grid(), spot.g, value, { line: spot.line, onsets: voiceOnsets(voice) });
          if (got) {
            this.sel = { lo: got.lo, hi: got.hi, anchor: got.lo, words: got.lyrics.words };
            this.caret = null;
            this.ctx.set(got.lyrics);
          }
        }
      }
      this.render();
    };
    input.addEventListener("keydown", (k) => {
      if (k.key === "Enter") {
        k.preventDefault();
        done(true);
      } else if (k.key === "Escape") {
        k.preventDefault();
        k.stopPropagation();
        done(false);
      }
    });
    input.addEventListener("blur", () => done(true));
  }

  // ----- a chord written (3.15.0) ------------------------------------------------------

  // The chords can be written here: a computer, the words not being aligned,
  // the song in bars, the chords not locked.
  chordsEditable() {
    return this.editable() && !!this.ctx.writeChord && !!this.drawn && !this.drawn.plain && this.drawn.grid.bars.length > 0 && !(this.ctx.chordsLocked && this.ctx.chordsLocked());
  }

  // A double click on a chord or where one goes (el: .ls-chord, .lt-ch): a
  // field in its place with the chord of that beat as shown (in the key of
  // now). Return writes it (none takes it away, several spread over the
  // beats after it; EUTERIA writes it the one way, kept in the song's own
  // key), Tab writes it and goes on to the next beat with a place for a
  // chord (Shift: back), Esc leaves it; a click elsewhere writes it.
  writeChordAt(el) {
    if (!this.chordsEditable()) return;
    const cell = el.closest(".ls-beat, .lt-cell");
    if (!cell || cell.classList.contains("ls-gone")) return;
    const bar = +cell.dataset.bar;
    const slot = +cell.dataset.slot;
    if (!(bar >= 0 && bar < this.drawn.grid.bars.length)) return;
    const was = this.ctx.chord(bar, slot) || "";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "ls-edit ls-chord-edit";
    input.value = was;
    input.spellcheck = false;
    input.autocomplete = "off";
    input.size = Math.max(4, was.length + 2);
    input.placeholder = tr("chord");
    input.setAttribute("aria-label", tr("The chord on this beat"));
    this.edit = { input, chord: { bar, slot } };
    this.sel = null;
    this.showSel();
    el.textContent = "";
    el.append(input);
    input.focus();
    input.select();
    const done = (keep, step = 0) => {
      if (!this.edit || this.edit.input !== input) return;
      const value = input.value.trim().replace(/\s+/g, " ");
      this.edit = null;
      this.drawn = null; // drawn again
      if (keep && value !== was) this.ctx.writeChord(bar, slot, value);
      this.render();
      if (step) {
        const next = this.chordPlace(bar, slot, step);
        if (next) this.writeChordAt(next);
      }
    };
    input.addEventListener("keydown", (k) => {
      if (k.key === "Enter") {
        k.preventDefault();
        done(true);
      } else if (k.key === "Escape") {
        k.preventDefault();
        k.stopPropagation();
        done(false);
      } else if (k.key === "Tab" && !k.altKey && !k.metaKey && !k.ctrlKey) {
        k.preventDefault();
        done(true, k.shiftKey ? -1 : 1);
      }
    });
    input.addEventListener("blur", () => done(true));
  }

  // The place for a chord after (step 1) or before (-1) beat `slot` of bar
  // `bar` as the card shows them now: in the bars every beat, in the text
  // those drawn (a chord, a word, an empty bar). null: none.
  chordPlace(bar, slot, step) {
    if (!this.drawn || this.drawn.plain || !this.drawn.grid.bars.length) return null;
    const slots = slotsOf(this.drawn.grid);
    const at = slots.first[bar] + slot;
    let best = null;
    let bestG = step > 0 ? Infinity : -Infinity;
    for (const el of this.body.querySelectorAll(".ls-chord, .lt-ch")) {
      const cell = el.closest(".ls-beat, .lt-cell");
      if (!cell || cell.classList.contains("ls-gone")) continue;
      const g = slots.first[+cell.dataset.bar] + (+cell.dataset.slot || 0);
      if (step > 0 ? g > at && g < bestG : g < at && g > bestG) {
        best = el;
        bestG = g;
      }
    }
    return best;
  }

  // ----- copy, cut, paste (3.12.0) -----------------------------------------------------

  // The words selected copied: here in their rhythm, the text to the
  // system's clipboard; cut: then taken away. From the page's event (data:
  // its clipboard), else from the keys (the system's clipboard written as
  // the browser allows).
  copySel(cut, data = null) {
    const lyrics = this.ctx.lyrics();
    if (!this.sel || !lyrics) return false;
    const { lo, hi } = this.sel;
    const clip = copyWords(lyrics, this.ctx.grid(), lo, hi);
    if (!clip) return false;
    this.clip = clip;
    if (data) data.setData("text/plain", clip.text);
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(clip.text).catch(() => {});
    if (cut && this.editable()) {
      this.sel = null;
      this.ctx.set(dropWords(lyrics, lo, hi));
    }
    return true;
  }

  // Words pasted where the beat was clicked, or before the first word
  // selected (on its beat): those copied here, in their rhythm, when the text
  // is theirs (or no text came); else the text, a beat each (src/lyrics.js
  // pasteWords()). They come selected.
  async pasteHere(text) {
    const lyrics = this.ctx.lyrics();
    const grid = this.ctx.grid();
    if (!lyrics || !grid.bars.length || !this.editable()) return false;
    const clip = this.clip && (!text || text === this.clip.text) ? this.clip : null;
    if (!clip && !String(text || "").trim()) return false;
    const slots = slotsOf(grid);
    let T;
    let at = null;
    let line = null;
    if (this.sel) {
      at = this.sel.lo;
      let t = NaN;
      for (let j = at; j >= 0 && !Number.isFinite(t); j--) t = lyrics.times[j];
      T = Number.isFinite(t) ? slotIndexAt(grid, slots, t) : 0;
    } else if (this.caret) ({ g: T, line } = this.caret);
    else return false;
    const voice = await this.readVoice();
    if (this.ctx.lyrics() !== lyrics) return false;
    const got = pasteWords(lyrics, grid, T, { clip, text: clip ? "" : text, at, line, onsets: voiceOnsets(voice) });
    if (!got) return false;
    this.sel = { lo: got.lo, hi: got.hi, anchor: got.lo, words: got.lyrics.words };
    this.caret = null;
    this.ctx.set(got.lyrics);
    return true;
  }

  // Whether the card takes the page's copy, cut or paste: the words selected
  // (paste: or a beat clicked), the card shown, not while typing in a field.
  takes(e, paste) {
    const t = e.target || {};
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "") || t.isContentEditable) return false;
    if (this.card.hidden || this.body.hidden || !this.drawn || !this.drawn.lyrics) return false;
    return paste ? this.editable() && !!(this.sel || this.caret) : !!this.sel;
  }

  // The page's copy, cut or paste of keys this card acted on already, the
  // event coming after the card stopped waiting for it (3.17.0: Chrome on a
  // Mac sends it a moment after the keys; it pasted the words again): not
  // acted on again. Never one in a field typed in.
  late(e, k) {
    const a = this.asked;
    if (!a || !a.done || a.k !== k) return false;
    this.asked = null;
    const t = e.target || {};
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "") || t.isContentEditable) return false;
    return performance.now() - a.at < KEYS_LATE;
  }

  onCopy(e, cut) {
    if (this.late(e, cut ? "x" : "c")) {
      // Copied (cut) by the keys already: the clipboard given their text again.
      if (this.clip && e.clipboardData) {
        e.preventDefault();
        e.clipboardData.setData("text/plain", this.clip.text);
      }
      return;
    }
    if (!this.takes(e, false) || !e.clipboardData) return;
    e.preventDefault();
    this.asked = null;
    this.copySel(cut, e.clipboardData);
  }

  onPaste(e) {
    if (this.late(e, "v")) {
      e.preventDefault(); // pasted by the keys already
      return;
    }
    if (!this.takes(e, true)) return;
    e.preventDefault();
    this.asked = null;
    this.pasteHere(e.clipboardData ? e.clipboardData.getData("text/plain") : "");
  }

  // ----- the keyboard (the page's keys first: app.js onKey) -----------------------------

  // Alt+← → the words selected a beat; Backspace takes them away; Ctrl+C,
  // Ctrl+X copy and cut them, Ctrl+V pastes words on the beat clicked (or
  // before the words selected): left to the page's own events (the system's
  // clipboard), done here if none comes; Esc deselects. true: the key was
  // this card's.
  key(e) {
    if (this.ctx.phone || !(this.sel || this.caret) || this.card.hidden || this.body.hidden || !this.drawn || !this.drawn.lyrics) return false;
    if (this.ctx.locked()) return e.key === "Escape" ? this.deselect() : false;
    const mod = (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey;
    const k = (e.key || "").toLowerCase();
    if (mod && (k === "c" || k === "x" || k === "v")) {
      if (k !== "v" && !this.sel) return false;
      if (e.repeat) return true;
      // The page's own event comes with the keys (Windows, Linux), a moment
      // after them (Chrome on a Mac: its Edit menu) or not at all (Safari):
      // waited for a moment, then done here (3.17.0: before, at once, and the
      // event after it pasted the words again; one coming later still,
      // late()).
      const asked = { k, at: performance.now(), done: false };
      this.asked = asked;
      setTimeout(() => {
        if (this.asked !== asked) return; // done by the page's event
        asked.done = true;
        if (k === "v") this.pasteHere("");
        else this.copySel(k === "x");
      }, KEYS_WAIT);
      return true;
    }
    if (e.key === "Escape") return this.deselect();
    if (!this.sel) return false;
    const { lo, hi } = this.sel;
    if (e.altKey && !e.metaKey && !e.ctrlKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      if (this.drawn.grid.bars.length) this.moveSel(lo, hi, e.key === "ArrowLeft" ? -1 : 1);
      return true;
    }
    if ((e.key === "Backspace" || e.key === "Delete") && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const lyrics = this.ctx.lyrics();
      this.sel = null;
      this.ctx.set(dropWords(lyrics, lo, hi));
      return true;
    }
    return false;
  }

  deselect() {
    this.sel = null;
    this.caret = null;
    this.showSel();
    return true;
  }

  // The words can be changed here: a computer, while they are not being aligned.
  editable() {
    return !this.ctx.phone && !this.ctx.locked();
  }

  // Under a row of chords of the text, a line for the words (3.15.0: a double
  // click on a chord writes the chord; under it, the words missing, a line of
  // their own): a computer, on screen (not printed).
  under() {
    return !this.ctx.phone && !this.printing;
  }
}

const slotsAt = (grid, i) => slotTimes(grid, i);

// The part of a beat of the card a click is on (3.17.0): "chord" (its chord,
// or above its words), "words" (its words' line; in a row of chords of the
// text, the line under them), "line" (a bar line of the text).
function partOf(cell, target, y) {
  if (cell.classList.contains("lt-bl")) return "line";
  if (target && target.closest) {
    if (target.closest(".ls-chord, .lt-ch")) return "chord";
    if (target.closest(".ls-words, .lt-ws")) return "words";
  }
  const ch = cell.querySelector(".ls-chord, .lt-ch");
  return ch && y < ch.getBoundingClientRect().bottom ? "chord" : "words";
}

// The line under the chords of a row of chords, for the words missing (3.15.0).
function under() {
  const w = document.createElement("span");
  w.className = "lt-ws lt-under";
  return w;
}

// A beat of the text with nothing on it (in a line: no word): a space.
function rest(bar, slot, line) {
  const cell = document.createElement("span");
  cell.className = "lt-cell lt-rest";
  cell.dataset.bar = String(bar);
  cell.dataset.slot = String(slot);
  const c = document.createElement("span");
  c.className = "lt-ch";
  cell.append(c);
  if (line) {
    const w = document.createElement("span");
    w.className = "lt-ws";
    cell.append(w);
  }
  return cell;
}

// The rows of the text and chords (3.11.0), in order: {kind ("line", with
// line, its index; or "chords"), lo, hi (the beats it runs over: indexes in
// slots, src/lyrics.js slotsOf()), from (its first beat not in the row
// before: its bar lines and chords from there), home (the bar whose section
// it is in: a line's first bar line after its pickup)}. A line runs from its
// first word (from the start of its bar, when a chord changes before the word
// there) to the end of the bar of its last word, or to the next line when it
// starts in that bar. The bars without words between lines and after the
// last: those in the section of the line before, one or two, at the end of
// its row; the rest (and those before the first line), rows of chords, one
// for each section they are in (not the bars before the first chord or word,
// nor those after the last chord). g: the beat of each word (in order);
// chord: the chord written on each beat (""); before: the chord playing
// before each beat.
export function textRows(lyrics, slots, g, chord, before, sections) {
  const count = slots.count;
  const rows = [];
  if (!count || !lyrics.words.length) return rows;
  const secOf = (bar) => sections.findIndex((x) => x.lo <= bar && bar <= x.hi);
  const barEnd = (bar) => slots.first[bar + 1] - 1;
  const chordRows = (lo, hi) => {
    let a = lo;
    for (let bar = lo; bar <= hi; bar++) {
      if (bar === hi || secOf(bar + 1) !== secOf(a)) {
        rows.push({ kind: "chords", lo: slots.first[a], hi: barEnd(bar), from: slots.first[a], home: a });
        a = bar + 1;
      }
    }
  };
  // Bars lo..hi without words: those in the section of the line before, one
  // or two, at the end of its row; the rest rows of chords.
  const gap = (lo, hi) => {
    const last = rows[rows.length - 1];
    if (last && last.kind === "line") {
      const sec = secOf(slots.bar[last.hi]);
      let end = lo - 1;
      while (end < hi && secOf(end + 1) === sec) end++;
      if (end >= lo && end - lo < 2) {
        last.hi = barEnd(end);
        lo = end + 1;
      }
    }
    if (lo <= hi) chordRows(lo, hi);
  };
  let firstChord = count;
  let lastChord = -1;
  for (let q = 0; q < count; q++) {
    if (!chord[q]) continue;
    if (firstChord === count) firstChord = q;
    lastChord = q;
  }
  const spans = lyrics.spans;
  let pos = slots.first[slots.bar[Math.min(firstChord, g[spans[0][0]])]];
  for (let l = 0; l < spans.length; l++) {
    const [lo, hi] = spans[l];
    const a = g[lo];
    const b = Math.max(a, g[hi]);
    const barA = slots.bar[a];
    if (pos < slots.first[barA]) {
      gap(slots.bar[pos], barA - 1);
      pos = slots.first[barA];
    }
    // From the start of the bar of its first word (3.13.0: always; before,
    // from the word itself when the chord ran on, the bar line nowhere): a
    // bar shared with the line before (its end, this line's start) in both
    // rows, each with its own words.
    const start = slots.first[barA];
    const next = l + 1 < spans.length ? g[spans[l + 1][0]] : count;
    const end = Math.max(b, Math.min(barEnd(slots.bar[b]), next - 1));
    const home = slots.slot[a] === 0 || slots.bar[a] + 1 > slots.bar[end] ? slots.bar[a] : slots.bar[a] + 1;
    rows.push({ kind: "line", line: l, lo: start, hi: end, from: pos, home });
    pos = Math.max(pos, end + 1);
  }
  if (pos < count && lastChord >= pos) gap(slots.bar[pos], slots.bar[lastChord]);
  return rows;
}
