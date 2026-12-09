// The Lyrics card (3.10.0), under the tracks: the song as the chord chart for
// MuseScore writes it. Its sections, each starting a row, their bars side by
// side as many as the card is wide (two on the smartphone), a bar wider where
// its words need it; in each bar its beats (the slots a chord may start on),
// the chord that starts on a beat above it and the words that start on it
// below (src/lyrics.js beatOf(), as chartWords() puts them in the chart), the
// bar's number and the note that starts on it. As the song plays its bar is
// lit, a line runs across its beats and the word sung is gold; the card keeps
// the bar in view (scrolling itself, not the page), unless it was just
// scrolled by hand. A song without bars, or words not aligned yet: their
// lines.
//
// A computer corrects the words here (the smartphone only reads them; a tap
// on a word takes the song to its bar). A click on a word selects it and takes
// the song to the start of its bar (playing, it plays on from there); with
// Shift, the words from the one selected to it. Dragged, a word (the words
// selected, when it is one of them) goes to the beat it is dropped on, with
// the words already there, and those it passes are pushed on (src/lyrics.js
// shiftWords()): where the Vocals track starts a sound in that beat, else at
// its start. Alt+← → move the words
// selected a beat; a double click writes a word again (Return keeps it, Esc
// leaves it: more words split it, none takes it away); Backspace takes the
// words selected away; Esc deselects. A click on a beat takes the song there.
// The words placed by hand are shown so (Realign keeps them where they are);
// those without a time yet, dashed, after the word before them. Every change
// is a step to undo.

import { tr } from "../src/i18n.js";
import { beatOf, wordAt, shiftWords, slotsOf, slotIndexAt, rewriteWord, dropWords, voiceOnsets, placedCount } from "../src/lyrics.js";
import { barAt, barNumber, barLength, slotTimes } from "../src/grid.js";
import { sectionTitles, sectionColor } from "../src/sections.js";
import { notesAt } from "../src/notes.js";

const $ = (id) => document.getElementById(id);
const DRAG = 5; // px a word moves before it is dragged
const HANDS_OFF = 3000; // ms the card does not follow the song after it is scrolled by hand
const EDGE = 40; // px from the card's top or bottom where a drag scrolls it

export class LyricsSheet {
  // ctx: {phone, player, grid(), lyrics(), set(lyrics) (a step), seek(t),
  // chord(bar, slot) (as shown: the key and the names of now), chordKey() (a
  // new value when the chords are shown otherwise), voice() (a promise of
  // the Vocals track's voice, or of null), shown() (whether the card is),
  // boxOpen() (the words being changed as text: the box in its place),
  // locked() (the words being aligned: read only meanwhile)}.
  constructor(ctx) {
    this.ctx = ctx;
    this.card = $("lyrics-sheet");
    this.body = $("lyrics-bars");
    this.sel = null; // the words selected: {lo, hi, anchor}
    this.drawn = null; // what the card shows: {lyrics, grid, chords}
    this.wordEls = [];
    this.barEls = [];
    this.cells = new Map(); // "bar:slot" -> its cell
    this.barWidth = 0; // px (fit())
    this.perRow = 0;
    this.cur = { bar: -1, word: -1 };
    this.head = null; // the line running across the bar playing
    this.press = null; // a pointer down on the card
    this.drag = null;
    this.edit = null; // the word being written again: {i, input}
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
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => this.fit()).observe(body);
    // A click anywhere else lets the words selected go (the keys back to the page).
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (this.sel && !this.body.contains(e.target)) {
          this.sel = null;
          this.showSel();
        }
      },
      true
    );
  }

  // The width of a bar: the card's width shared by as many as fit (two on the
  // smartphone, four in a card 1120 px wide), each at least 280 px.
  fit() {
    const w = this.body.clientWidth;
    if (!w) return;
    const n = this.ctx.phone ? 2 : Math.max(2, Math.min(6, Math.floor(w / 280)));
    const bar = Math.floor((w - 5) / n);
    if (bar === this.barWidth && n === this.perRow) return;
    this.barWidth = bar;
    this.perRow = n;
    this.body.style.setProperty("--bar-w", `${bar}px`);
    this.spans();
  }

  // Each bar as wide as a whole number of bar widths, its words on one line
  // (as wide as the row, at most: there they go on more lines): the bar
  // lines of the rows in line, as in a chart.
  spans() {
    const bars = this.barEls.filter(Boolean);
    const w = this.barWidth;
    if (!bars.length || !w) return;
    for (const el of bars) el.style.width = "";
    const need = bars.map((el) => el.offsetWidth);
    bars.forEach((el, k) => {
      const span = Math.min(this.perRow, Math.max(1, Math.ceil((need[k] - 0.5) / w)));
      el.style.width = span >= this.perRow ? "100%" : `${span * w}px`;
    });
  }

  // Another song: nothing selected, the voice read again when needed, the
  // card at its top.
  reset() {
    this.song = this.ctx.player.song;
    this.sel = null;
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
    if (box) return;
    const lyrics = this.ctx.lyrics();
    const grid = this.ctx.grid();
    const chords = this.ctx.chordKey();
    if (this.edit) return; // a word being written again: the card as it is
    if (!this.drawn || this.drawn.lyrics !== lyrics || this.drawn.grid !== grid || this.drawn.chords !== chords) this.draw(lyrics, grid, chords);
    this.follow();
  }

  // Where each word is shown: {at ("bar:slot" of each word, those without a
  // time on the beat of the word before them; before the first bar, on its
  // first beat), unplaced (by word: no time yet)}.
  places(lyrics, grid) {
    const at = new Array(lyrics.words.length);
    const unplaced = new Uint8Array(lyrics.words.length);
    let last = "0:0";
    lyrics.words.forEach((w, i) => {
      const t = lyrics.times[i];
      if (Number.isFinite(t)) {
        let { bar, slot } = beatOf(grid, t);
        if (bar < 0) [bar, slot] = [0, 0];
        last = `${bar}:${slot}`;
      } else unplaced[i] = 1;
      at[i] = last;
    });
    return { at, unplaced };
  }

  // The card drawn (again: where it was scrolled to; the first time for the
  // song, at the bar playing).
  draw(lyrics, grid, chords) {
    const first = !this.drawn;
    const top = this.body.scrollTop;
    this.drawn = { lyrics, grid, chords };
    this.cur = { bar: -1, word: -1 };
    this.head = null;
    this.wordEls = [];
    this.barEls = [];
    this.cells = new Map();
    if (this.sel && (!lyrics || this.sel.hi >= lyrics.words.length)) this.sel = null;
    const out = document.createDocumentFragment();
    if (!lyrics) {
      this.body.replaceChildren();
      return;
    }
    if (!grid.bars.length || !placedCount(lyrics)) {
      out.append(this.plain(lyrics, grid.bars.length > 0));
      this.body.replaceChildren(out);
      this.fit();
      this.follow(true);
      return;
    }
    const { at, unplaced } = this.places(lyrics, grid);
    const byCell = new Map();
    at.forEach((cell, i) => {
      if (!byCell.has(cell)) byCell.set(cell, []);
      byCell.get(cell).push(i);
    });
    const slots = slotsOf(grid);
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
    this.body.replaceChildren(out);
    this.fit();
    this.spans();
    this.showSel();
    if (!first) this.body.scrollTop = top;
    this.follow(true, first);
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
    for (let k = 0; k < count; k++) {
      const cell = document.createElement("div");
      cell.className = "ls-beat";
      cell.dataset.bar = String(bar);
      cell.dataset.slot = String(k);
      const chord = document.createElement("div");
      chord.className = "ls-chord";
      chord.textContent = this.ctx.chord(bar, k) || "";
      const words = document.createElement("div");
      words.className = "ls-words";
      for (const i of byCell.get(`${bar}:${k}`) || []) {
        const w = document.createElement("span");
        w.className = "lw";
        if (lyrics.hand.has(i)) w.classList.add("hand");
        if (unplaced[i]) w.classList.add("unplaced");
        w.dataset.w = String(i);
        w.textContent = lyrics.words[i].text;
        this.wordEls[i] = w;
        if (words.childNodes.length) words.append(" ");
        words.append(w);
      }
      cell.append(chord, words);
      beats.append(cell);
      this.cells.set(`${bar}:${k}`, cell);
    }
    el.append(beats);
    this.barEls[bar] = el;
    return el;
  }

  // A song without bars, or words without times: their lines.
  plain(lyrics, bars) {
    const box = document.createElement("div");
    box.className = "ls-lines";
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = bars ? tr("The words go on the bars once they are aligned (Align, in the Lyrics tab, on a computer).") : tr("The words go on the bars once the song has them (Detect tempo, in Song analysis).");
    box.append(hint);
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

  showSel() {
    for (const el of this.body.querySelectorAll(".lw.sel")) el.classList.remove("sel");
    if (!this.sel) return;
    for (let i = this.sel.lo; i <= this.sel.hi; i++) if (this.wordEls[i]) this.wordEls[i].classList.add("sel");
  }

  // The bar playing lit, the line across its beats, the word sung gold; the
  // bar kept in view as the song plays (scroll: now, playing or not).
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
      let k = 0;
      for (let j = 1; j < at.length; j++) if (t >= at[j] && at[j] > at[j - 1]) k = j;
      const cell = this.cells.get(`${bar}:${k}`);
      if (cell) {
        const end = k + 1 < at.length && at[k + 1] > at[k] ? at[k + 1] : grid.bars[bar] + barLength(grid, bar);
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

  // ----- the pointer ----------------------------------------------------------------

  down(e) {
    if (e.button !== 0 || this.edit) return;
    const w = e.target.closest(".lw");
    const cell = e.target.closest(".ls-beat");
    if (!w && !cell) return;
    this.press = { i: w ? +w.dataset.w : -1, cell, x: e.clientX, y: e.clientY, shift: e.shiftKey, id: e.pointerId };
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
    if (!p || p.id !== e.pointerId || !this.editable() || p.i < 0) return;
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
    const cell = under && under.closest && under.closest("#lyrics-bars .ls-beat");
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
    if (!(sel && sel.lo <= i && i <= sel.hi)) this.sel = { lo: i, hi: i, anchor: i };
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
          this.sel = { lo: Math.min(a, p.i), hi: Math.max(a, p.i), anchor: a };
        } else this.sel = { lo: p.i, hi: p.i, anchor: p.i };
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
    // A beat: the song from it.
    if (p.cell && grid.bars.length) {
      const at = slotsAt(grid, +p.cell.dataset.bar);
      const t = at[+p.cell.dataset.slot];
      if (Number.isFinite(t)) this.ctx.seek(t);
      if (this.sel) {
        this.sel = null;
        this.showSel();
      }
    }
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
    if (!w) return;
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

  // ----- the keyboard (the page's keys first: app.js onKey) -----------------------------

  // Alt+← → the words selected a beat; Backspace takes them away; Esc
  // deselects. true: the key was this card's.
  key(e) {
    if (this.ctx.phone || !this.sel || this.card.hidden || this.body.hidden || !this.drawn || !this.drawn.lyrics) return false;
    if (this.ctx.locked()) return e.key === "Escape" ? this.deselect() : false;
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
    if (e.key === "Escape") return this.deselect();
    return false;
  }

  deselect() {
    this.sel = null;
    this.showSel();
    return true;
  }

  // The words can be changed here: a computer, while they are not being aligned.
  editable() {
    return !this.ctx.phone && !this.ctx.locked();
  }
}

const slotsAt = (grid, i) => slotTimes(grid, i);
