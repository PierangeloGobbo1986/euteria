// EUTERIA Web, the app.
//
// Two layouts share one player. "phone" (phones and tablets): songs are copied
// into a library inside the app, which shows the space they take, and values
// are numbers with − and + buttons. "computer": songs are opened from any
// folder (recent ones again with one click in Chrome and Edge), and volumes
// and tempo have sliders too. The grid and the chords of a song are edited
// in the timeline (app/editor.js), takes are recorded over it
// (app/recording.js), and both are saved in the song's file. On a computer
// the tempo of a song is found as it opens (app/detect.js), and the grid made
// from it.

import { Player, KEY_RANGE, CENTS_RANGE, MIN_LOOP } from "../src/player.js";
import { tuningHz, wrapCents } from "../src/tuning.js";
import { Library, inspectFile, storageEstimate, requestPersistence, isPersisted, AUDIO_EXTENSIONS } from "../src/library.js";
import { openZip } from "../src/zip.js";
import { manifestPatch, buildProject, zipLayout, composeEdited, composeProject, crc32Blob } from "../src/zipwrite.js";
import { savedManifest, newProjectManifest, emptyProjectManifest, newProjectId, manifestBytes, withBaseTracks, readDetails, hasDetails } from "../src/manifest.js";
import { recentSupported, listRecent, addRecent, removeRecent, recentFile, recentId, recentWritable, recentTrouble, within, dropOldRecent } from "../src/recent.js";
import { settingsKey, practiceFromManifest, loadSettings, saveSettings, forgetSettings } from "../src/settings.js";
import { TRACK_TITLES, STEM_NAMES, sliderToGain, gainToSlider, isTake, trackNameOf, TRACK_NAME_MAX } from "../src/project.js";
import { readGrid, emptyGrid, applyGridEdits, extendGrid, newGrid, slotCount, allParts, partAt, barAt, barMeter, barNumber, chordTexts, leadBeats } from "../src/grid.js";
import { detectHandheld } from "../src/device.js";
import { h, fmtTime, fmtSize, fmtSigned, extensionOf, safeName, numberField, keyField, tunerField, confirmTap, icon, setIcon } from "./controls.js";
import { countEvent, counted, toggleCounting } from "./counter.js";
import { Timeline } from "./timeline.js";
import { getNotation, setNotation, chordView } from "../src/chordnames.js";
import { chartXml, DETAIL_FIELDS, RECORDING_FIELDS, readCredits, sameCredits, creditOf } from "../src/musicxml.js";
import { Editor } from "./editor.js";
import { SectionMenu } from "./sectionmenu.js";
import { sectionIndexAt } from "../src/sections.js";
import { SeparationFlow } from "./separate.js";
import { TempoDetection, readAnalysis, hasBeats, hasChords, tempoSaid } from "./detect.js";
import { tempoMap } from "../src/tempo.js";
import { analysisJson, readShared, pasteShared, shiftPaste, isAnalysisFile } from "../src/shared.js";
import { loadMetronome, saveMetronome, songDefaults, metronomeClicks, steadyClicks, clicksUntil, beatsPerBar, nextBeatKind, ACCENT, SILENT, COUNT_IN, MODES, MAX_BARS, VOLUME_MAX, BPM_MIN, BPM_MAX, SILENCE } from "../src/metronome.js";
import { RecordingFlow } from "./recording.js";
import { CommunityFlow } from "./community-flow.js";
import { History } from "./history.js";
import { Ribbon } from "./ribbon.js";
import { clipsToManifest, scaleClips, sameClips, clipsOf, cut as cutClip, remove as removeClips } from "../src/clips.js";
import { sortable } from "./sortable.js";
import { tr, trn, lang, setLang, onLangChange, translatePage, LANGUAGES } from "../src/i18n.js";
import { readLyrics, lyricsFields, lyricsFrom, sameLyrics, chartWords, pasteLyrics, placedCount, keepBeats } from "../src/lyrics.js";
import { LyricsPanel } from "./lyrics-panel.js";
import { LyricsSheet } from "./lyrics-sheet.js";

const $ = (id) => document.getElementById(id);
const phone = document.documentElement.dataset.layout === "phone";
const ua = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const LAYOUT_KEY = "euteria.layout";
const VERSION = self.EUTERIA_VERSION || ""; // version.js
const UPDATE_CHECK_MS = 60 * 60 * 1000; // a new version is looked for at start, then at most once an hour
const MAX_EXPORTS = phone ? 6 : 10; // older exports leave the list, to keep memory free
const DEFAULT_LOOP_SECONDS = 16; // as EUTERIA (Python)
const WAVE_COLORS = { original: "#d6a85f", stems: ["#8eaaa5", "#809692"], take: "#d08a84" }; // as EUTERIA (Python), and the takes
const TAKE_ROW = 84; // the height of a take's row in the timeline (computer): its Sync goes under the volume
const LIVE_LANE = 30; // the phone's lane under the waveform, for the take being recorded
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const setAttr = (el, name, value) => el.getAttribute(name) !== value && el.setAttribute(name, value);
const setText = (el, text) => el.textContent !== text && (el.textContent = text);
// How to use the timeline, under it on the phone. A computer has it in
// Shortcuts and in the tabs Bars and chords and Tracks (2.14): renderShortcuts().
const HINTS = {
  view: () =>
    tr("Tap or drag on the waveform to place the playhead; drag inside the loop to move it, its handles on the time scale to change it (both by the eighth note, as along the bar numbers). Tap a chord to write it. Drag along the bar numbers to choose a stretch, by the eighth note: Loop loops it. Pinch to zoom, drag the time scale to scroll. In the overview, drag the frame of the view or of the loop to move it."),
  noGrid: () => tr("No bars in this song yet: Detect tempo finds them on a computer (Song analysis), and the project saved there brings them here; or put the playhead on the first beat of a bar and tap Set first beat."),
  hidden: () => tr("The sections, the chords and the bars are hidden: the eye beside Bars and chords, over the timeline, shows them."),
  edit: () =>
    tr("Tap a chord, or a beat, to select its bar; drag along the chords to select several. The boxes are the beats of the bar: type each chord in the box of its beat; next goes on to the following bar, an empty box removes its chord. Chords typed one after the other in a box spread over the rest of the bar: two in the first box go on beats 1 and 3. Bar renumbers the bars from the one selected. Bar numbers: a tap takes a bar, dragging along them a stretch by the eighth note; Loop loops it, and with the loop on the loop goes there at once. Sections, the top row: tap a section or a bar to select it, tap the bars selected to name them; with the loop on, a section tapped is looped. Set first beat makes a bar start at the playhead; BPM and the meter rebuild the grid from there."),
};

// How to correct the words in the Lyrics tab of the card (3.12.0; a computer),
// over them: with the keys as this computer writes them.
function labelLyricsHow() {
  const keys = { alt: MAC ? "⌥← →" : "Alt+← →", keys: MAC ? "⌘C X V" : "Ctrl+C X V" };
  const how = (view, text) => {
    const el = document.querySelector(`#stage-head .ls-how[data-view=${view}]`);
    if (el) setText(el, text);
  };
  how("bars", tr("Drag a word to the beat where it is sung: those it passes are pushed on. Click: the song from its bar · Shift-click: more words · {alt}: a beat · Double-click a word: write it again; a chord, or over a beat: write the chord; the words' line elsewhere: write the words missing · {keys}: copy, cut, paste on the beat clicked · Backspace: take them away", keys));
  how("text", tr("Click: the song from its bar · Shift-click: more words · {alt}: a beat · Double-click a word: write it again; a chord, or over a word: write the chord; a space, or under the chords: write the words missing · {keys}: copy, cut, paste on the beat clicked · Backspace: take them away · To drag the words: Bars", keys));
}

// Shortcuts (a computer, 2.14): the keys, and what the mouse does in the
// timeline; how to write the chords, the sections and the notes (2.21: what
// the tab Bars and chords said under How to). How to edit the clips is in the
// tab Tracks.
function renderShortcuts() {
  const mod = MAC ? "⌘" : "Ctrl+";
  const keyboard = [
    [tr("Space"), tr("Play or pause")],
    ["S", tr("Stop: back to the start")],
    ["← →", tr("5 seconds back or forward")],
    [tr("Home"), tr("Back to the start")],
    ["L", tr("Loop on or off")],
    ["[ ]", tr("Start and end of the loop at the playhead")],
    ["M", tr("Metronome on or off")],
    ["R", tr("Record a take (again: stop)")],
    ["1 … 9", tr("A track on or off")],
    ["+ − 0", tr("Zoom in, out, the whole song")],
    [`${mod}S`, tr("Save")],
    [`${mod}Z`, tr("Undo")],
    [MAC ? "⇧⌘Z" : "Ctrl+Y", tr("Redo")],
    ["Esc", tr("Lets go of what is selected")],
    [MAC ? "⌥← →" : "Alt+← →", tr("The words selected in Lyrics: a beat back or forward")],
    [tr("Backspace"), tr("Takes away the words selected in Lyrics")],
    [`${mod}C ${mod}X ${mod}V`, tr("The words selected in Lyrics: copied, cut; pasted on the beat clicked, in their rhythm")],
    [`${mod}C ${mod}X ${mod}V`, tr("The bars selected: their chords, sections and notes copied, cut; pasted from the bar selected")],
  ];
  const mouse = [
    [tr("Click, drag"), tr("On the waveforms: the playhead there")],
    [tr("Drag the loop"), tr("Inside: moves it; its edges: change it (by the eighth note; Alt: freely)")],
    [tr("Bar numbers"), tr("Drag along them: a stretch, by the eighth note (shift-click: more bars); Loop loops it")],
    [tr("Time scale"), tr("Drag it: scrolls. Shift-click: the nearest edge of the loop moves to the nearest beat")],
    [tr("Zoom"), tr("Pinch, or Ctrl+wheel; in the overview, drag the frame of the view or of the loop")],
    [tr("Tracks"), tr("Click a name: on or off; double-click it (or F2): rename the track; drag ⠿ (or ↑ ↓ on it): moves it; double-click a volume: 100%")],
    [tr("Chords"), tr("Click a bar: its first beat; again: the beat clicked ({copy} then copies its chord alone, {cut} cuts it). Shift-click or drag: more bars. Tab: next beat; Return: next bar; ← →: other bars; Delete clears them", { copy: `${mod}C`, cut: `${mod}X` })],
    [tr("Sections"), tr("Click: a section (or a bar); again on the bars selected: their name")],
    [tr("Notes"), tr("Click a bar or a note, or drag along bars, and write. After a section: a click on its bars, the note of the section; again, the note of one bar")],
    [tr("Resting on a lane"), tr("The notes, the chords and the sections, whole")],
    [tr("Lyrics"), tr("Click a word: the song from its bar. In Bars, drag it to the beat where it is sung (the words it passes are pushed on); shift-click: more words; double-click: write it again. Double-click a chord, or over a beat: write the chord (Tab: the next beat). Double-click on the words' line where there is no word: write the words missing")],
  ];
  const fill = (dl, rows) => {
    dl.textContent = "";
    for (const [k, v] of rows) dl.append(h("dt", { text: k }), h("dd", { text: v }));
  };
  fill($("keys-keyboard"), keyboard);
  fill($("keys-mouse"), mouse);
}

const player = new Player();
// The phone draws the Original Track only; a computer every track.
player.peakKeys = phone ? ["original"] : null;
const library = phone && Library.supported() ? new Library() : null;

const app = {
  view: null,
  // The open song: {key (of its settings), source: "library" | "file",
  // entryId (library), name, file (as it is now), handle (a file Chrome and
  // Edge may write to), ready (what Share project needs, read from file)}.
  current: null,
  adding: false,
  // The automated tests made before 3.2: an audio file opens as it is, not
  // as a project (importAudio()).
  audioAsIs: !!self.EUTERIA_AUDIO_AS_IS,
  exports: [], // {id, owner, file, url, name, seconds, tempo, key, cents, selected}: in memory only, until the page closes
  renameDeclined: new Set(), // "old name|new name": the save dialog of a rename cancelled (saveSong())
  exportShown: null, // the export the status under Export MP3 is about
  exportStatus: null, // that status: {text (or a function giving it), kind}
  rows: [],
  fields: {},
  seeking: false,
  persisted: null,
  timeline: null,
  scrub: null, // where a finger drags the playhead while the song plays
  grid: emptyGrid(),
  gridVisible: true,
  analysis: null, // the tempo detection of the open song (manifest.music.beat_tracking)
  analysisInFile: false, // it is in the song's file already
  saving: false,
  saveRun: null, // the Save running (saveSong()): its promise
  clipsSaved: new Map(), // key -> the clips of the track as last saved (null: whole)
  namesSaved: new Map(), // key -> the name given to the track as last saved (2.15; null: none)
  sourcesSaved: new Set(), // the tracks only a source of other tracks' clips as last saved (2.23)
  // The details of the chord chart (2.16, src/musicxml.js): {title, subtitle,
  // composer, arranger, lyricist, copyright}, null where none is given (the
  // title: the song's name); as last saved.
  credits: readCredits(null),
  creditsSaved: readCredits(null),
  // The lyrics of the song (3.9.0, src/lyrics.js: a value, a new one at each
  // change), null without; as last saved.
  lyrics: null,
  lyricsSaved: null,
  // The files of the stems and of the Original Track in the project (2.13),
  // to take out of it those deleted with ✕: key -> {member, info, crc,
  // inFile, data (the file's bytes, kept while an undo may bring back a
  // track that a Save took out of the file)}.
  baseFiles: new Map(),
  baseKept: new Set(), // those of them in the song when it was last saved (a copy too)
  clipboard: null, // what Copy took, for Paste in this song or another: copyClips()
  // An analysis being shared or imported (3.1); what the last import pasted,
  // for its arrows (3.2): {song, base ({chords, sections} as pasted), bars,
  // beats (moved so far), grid (as the import or its arrows left it), depth
  // (the steps of undo then), title}.
  paste: null,
  // Which came last, bars selected or a stretch of the bar numbers: Loop
  // loops it (2.20; toggleLoop()).
  picks: 0,
  barsPick: 0,
  rangePick: 0,
  // 3.5.0: the chords follow the key (Transpose chords); off, the key moves
  // the audio alone (a capo), the chords shown and exported as written.
  chordsKey: true,
  // 3.14.0: the chords shown, typed, exported and shared moved by these
  // semitones from the song as recorded (the song keeps them in its own key):
  // moved with the key while Transpose chords is on, kept as they are while
  // it is off (before, the key alone with it on, 0 off).
  chordShift: 0,
  keySeen: 0, // the key when the chords' shift last followed it (followKey())
  copying: false,
  // The tuning of the open song (2.18, src/tuning.js), measured once its
  // panel is open: {state: "idle" | "measuring" | "done" | "none" (no clear
  // tuning), cents (−50 to 50 against A 440 Hz), confidence}.
  tuning: { state: "idle" },
  sharing: false, // the share sheet is open
  projectMessage: null, // the last message of Save or Share project: {text, kind, until}
};
let editor = null; // app/editor.js, made with the timeline
let ribbon = null; // app/ribbon.js: the tabs of the song's tools and their panels
let sectionMenu = null; // app/sectionmenu.js
let separation = null; // app/separate.js
let detection = null; // app/detect.js
let recording = null; // app/recording.js
let community = null; // app/community-flow.js (3.3)

// The project's name changed and not saved yet (the bar at the top).
const retitled = () => {
  const s = player.song;
  return !!s && typeof s.fileTitle === "string" && s.title !== s.fileTitle;
};
// Changes not saved in the song's file yet: the name, the bars and chords,
// the takes.
// A project made here and never saved (a computer: the library keeps it on the phone).
const unsavedNew = () => !!app.current && !!app.current.created && !app.current.handle && app.current.source !== "library";
// The clips of the tracks (src/clips.js) as the song's file has them
// (app.clipsSaved), or not.
const clipsDirty = () => !!player.song && player.tracks.some((t) => !sameClips(t.clips, app.clipsSaved.get(t.key) || null));
// The names given to the tracks (2.15) as the song's file has them, or not.
const namesDirty = () => !!player.song && player.tracks.some((t) => (t.name || null) !== (app.namesSaved.get(t.key) || null));
// The tracks deleted that stay as the source of clips of others (2.23) as
// the song's file has them, or not.
const sourcesDirty = () => !!player.song && player.tracks.some((t) => !!t.sourceOnly !== app.sourcesSaved.has(t.key));
// The tracks: takes recorded, deleted or moved, clips cut, moved or faded,
// stems or the Original Track deleted (or brought back), tracks renamed,
// since the last Save.
const tracksDirty = () => (!!recording && recording.dirty) || clipsDirty() || baseDirty() || namesDirty() || sourcesDirty();
// The details of the chord chart as the song's file has them (2.16), or not.
const creditsDirty = () => !!player.song && !sameCredits(app.credits, app.creditsSaved);
const lyricsDirty = () => !!player.song && !sameLyrics(app.lyrics, app.lyricsSaved);
const songDirty = () => !!player.song && (editor.dirty || retitled() || creditsDirty() || lyricsDirty() || tracksDirty() || unsavedNew());
// The song has audio of its own (an empty project has only its takes, if any).
const ownAudio = () => player.tracks.some((t) => !t.take);

// ----- messages -------------------------------------------------------------------
//
// One message at a time, in a band that opens under the bar at the top (with
// a song open, under the transport) over the page: always in view, and the
// page under it does not move. progress: the part done (0 to 1) of the work
// it tells, drawn as a bar under it. action: {label, run}, a button beside it
// (Align, for a take out of time), which closes it and runs. An error, or a
// message with an action, stays until closed (✕) or replaced; another
// message closes after ms, or else when replaced or cleared (notice("")).

const NOTICE_CLOSE_MS = 220; // the band closing (app.css), with what it said
let noticeTimer = null;
let noticeGone = null;
let noticeAction = null;
function notice(text, kind = "", ms = 0, progress = null, action = null) {
  const el = $("notice");
  const band = $("notice-band");
  clearTimeout(noticeTimer);
  clearTimeout(noticeGone);
  noticeAction = text && action ? action : null;
  $("notice-action").hidden = !noticeAction;
  if (noticeAction) $("notice-action").textContent = noticeAction.label;
  if (!text) {
    band.classList.remove("open");
    noticeGone = setTimeout(() => {
      el.textContent = "";
      el.hidden = true;
    }, NOTICE_CLOSE_MS);
    return;
  }
  const opening = !band.classList.contains("open");
  el.textContent = text;
  el.className = `notice ${kind}`.trim();
  el.hidden = false;
  band.dataset.kind = kind;
  const bar = typeof progress === "number" && Number.isFinite(progress);
  $("notice-bar").hidden = !bar;
  if (bar) {
    const fill = $("notice-fill");
    // A band opening shows the part done as it is, without growing to it.
    if (opening) fill.style.transition = "none";
    fill.style.width = `${Math.round(Math.max(0, Math.min(1, progress)) * 1000) / 10}%`;
    if (opening) {
      void fill.offsetWidth;
      fill.style.transition = "";
    }
  }
  const error = kind === "error";
  $("notice-close").hidden = !error && !noticeAction;
  band.classList.add("open");
  if (ms && !error && !noticeAction) noticeTimer = setTimeout(() => notice(""), ms);
}

// The band of the messages hangs under the bar at the top: the app bar (on
// the phone, with a song open, the transport is part of it), or on a
// computer with a song open the transport, which stays in view under it:
// there its lower part, pushing the page down (3.17.1, app.css).
function placeNotice() {
  const home = !phone && app.view === "player" ? $("transport") : document.querySelector(".appbar");
  const band = $("notice-band");
  if (band.parentElement !== home) home.append(band);
}

// The line under Export MP3. text: a text, or a function giving it in the
// language in use (a message that stays, said again in another language).
function setExportStatus(text, kind = "") {
  app.exportShown = null;
  app.exportStatus = { text, kind };
  paintExportStatus();
}

function paintExportStatus() {
  const { text, kind } = app.exportStatus || { text: "", kind: "" };
  const el = $("export-status");
  el.textContent = typeof text === "function" ? text() : text;
  el.className = `status ${kind}`.trim();
}

// ----- views ----------------------------------------------------------------------

const homeView = () => (phone ? "library" : "welcome");

// The library is the home: the songs (phone) or the songs opened before
// (computer), and the buttons to open more.
function showView(view) {
  app.view = view;
  document.body.dataset.view = view;
  placeNotice();
  for (const v of ["library", "welcome", "player"]) $(`${v}-view`).hidden = v !== view;
  $("song-nav").hidden = view !== "player";
  if (view === "library") renderLibrary();
  if (view === "welcome") renderRecent();
  scheduleUi();
}

// ----- leaving a song with changes not saved ---------------------------------------
//
// As in EUTERIA (Python): before the library or another song, a song whose
// name, bars, chords or takes changed asks whether to save them. Don't save
// brings back the song as its file has it. (Tempo, key, loop and volumes are kept on
// the device anyway, and go in the file at the next Save.) A take being
// recorded ends first.

let leaving = false; // the page is going away on purpose: no question from the browser

// What changed since the song was last saved, for the question before
// leaving it.
function leaveHint(name, grid, tracks) {
  if (name && grid && tracks) return tr("The name of the project, the grid, the bar numbers or the chords, and the tracks, changed since the song was last saved.");
  if (name && grid) return tr("The name of the project, the grid, the bar numbers or the chords changed since the song was last saved.");
  if (name && tracks) return tr("The name of the project and the tracks changed since the song was last saved.");
  if (name) return tr("The name of the project changed since the song was last saved.");
  if (grid && tracks) return tr("The grid, the bar numbers or the chords, and the tracks, changed since the song was last saved.");
  if (tracks) return tr("The tracks changed since the song was last saved.");
  return tr("The grid, the bar numbers or the chords changed since the song was last saved.");
}

function askToSave() {
  const dialog = $("leave-dialog");
  $("leave-hint").textContent = unsavedNew() ? tr("This project has not been saved yet.") : leaveHint(retitled(), editor.dirty, tracksDirty());
  return new Promise((resolve) => {
    const done = () => {
      dialog.removeEventListener("close", done);
      resolve(dialog.returnValue || "cancel");
    };
    dialog.returnValue = "";
    dialog.addEventListener("close", done);
    dialog.showModal();
  });
}

// Resolves with true when the song may be left. A Save running is waited for
// first (3.3.2).
async function confirmLeave() {
  if (app.saveRun) await app.saveRun;
  if (!player.song) return true;
  if (recording && recording.busy) await recording.recorder.settle();
  if (!songDirty()) return true;
  const choice = await askToSave();
  if (choice === "save") return !!(await saveSong());
  if (choice === "discard") {
    await discardEdits();
    return true;
  }
  return false;
}

async function discardEdits() {
  const song = player.song;
  const takes = recording.dirty || baseChanged();
  const cuts = clipsDirty() || namesDirty() || sourcesDirty();
  const named = retitled();
  if (editor.dirty) {
    editor.reset(song ? readGrid(song.manifest, song.duration) : emptyGrid());
    // A detection not in the file goes too (the file's stays): it runs again
    // next time.
    if (!app.analysisInFile) {
      app.analysis = song ? readAnalysis(song.manifest) : null;
      app.analysisInFile = !!app.analysis;
    }
  }
  if (named) {
    song.title = song.fileTitle;
    showTitle();
  }
  const credited = creditsDirty();
  if (credited) {
    app.credits = { ...app.creditsSaved };
    renderCredits(true);
  }
  if (lyricsDirty()) {
    app.lyrics = app.lyricsSaved;
    renderLyrics();
  }
  if (recording.dirty) await recording.revert();
  if (baseChanged()) await revertBase();
  // The clips and the names of the tracks as the file has them (the takes
  // brought back too): those only a source of others' clips (2.23) first.
  for (const t of player.tracks) player.setSourceOnly(t.key, app.sourcesSaved.has(t.key));
  for (const t of player.tracks) {
    player.setClips(t.key, app.clipsSaved.get(t.key) || null);
    player.setTrackName(t.key, app.namesSaved.get(t.key) || null);
  }
  if (takes || cuts) renderPlayer(app.timeline.getView());
  rememberSettings();
  steps.reset(); // the song as its file has it: nothing to undo
  // A stem (or the Original Track) deleted whose audio memory could no longer
  // keep (the takes recorded since needed the room): the song opened again
  // from its file, which has it, with the settings saved in the file (those
  // kept here would put it last, maybe off).
  const cur = app.current;
  if (baseChanged() && cur && cur.file) {
    app.current = null; // not remembered again as it opens
    forgetSettings(cur.key);
    await openSong(cur.file, { source: cur.source, entryId: cur.entryId, handle: cur.handle, created: cur.created, again: true });
  } else app.baseKept = baseNow();
  notice(
    takes || cuts || named || credited ? tr("The changes were not saved: the song is as its file has it.") : tr("The changes to the bars and chords were not saved: the song is as its file has it."),
    "",
    5000
  );
}

async function goHome() {
  if (await confirmLeave()) showView(homeView());
}

window.addEventListener("beforeunload", (e) => {
  if (leaving || !editor || !(songDirty() || (recording && recording.busy))) return;
  e.preventDefault();
  e.returnValue = "";
});

// ----- settings of the open song ----------------------------------------------------

let saveTimer = null;
function rememberSettings() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (app.current && player.song) {
    saveSettings(app.current.key, {
      ...player.settings(),
      view: app.timeline.getView(),
      grid: app.gridVisible,
      edits: editor.edits(),
      dirty: editor.dirty,
      analysis: app.analysisInFile ? null : app.analysis,
      title: retitled() ? player.song.title : null,
      // The names given to the tracks, if they are not the file's (2.15).
      names: namesDirty() ? Object.fromEntries(player.tracks.filter((t) => t.name).map((t) => [t.key, t.name])) : null,
      // The details of the chord chart, if they are not the file's (2.16).
      credits: creditsDirty() ? { ...app.credits } : null,
      // The lyrics, if they are not the file's (3.9.0; value null: none).
      lyrics: lyricsDirty() ? { value: lyricsFields(app.lyrics) } : null,
      chordsKey: app.chordsKey,
      chordShift: app.chordShift,
    });
  }
}
function settingsChanged() {
  followKey();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(rememberSettings, 500);
  steps.note();
}

// The key moved (3.14.0): with Transpose chords on, the chords' shift by as
// much (one step with it); off, it stays. The key put back by a step undone,
// or a song opened, is only noted (keySeen).
function followKey() {
  const k = player.semitones;
  if (k === app.keySeen) return;
  if (app.chordsKey) app.chordShift = chordShiftOf(app.chordShift + k - app.keySeen);
  app.keySeen = k;
}
player.onsettings = settingsChanged;
window.addEventListener("pagehide", rememberSettings);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") rememberSettings();
});

// ----- undo and redo -------------------------------------------------------------------
//
// Undo and Redo, at the right of the song's name (Ctrl+Z, ⌘Z; Ctrl+Shift+Z,
// ⇧⌘Z, Ctrl+Y), go back and forth through what changed in the song open
// since it opened (app/history.js): its bars, chords, sections and notes, its name,
// its takes (recorded, deleted, their Sync), its tracks (on or off, volume,
// order), the tempo, the key, the loop, the metronome and the speed training.
// Not the view (zoom, scroll, the eye), the playhead or the notation of the
// chords. A take deleted stays in memory meanwhile (player.stash); a take
// being recorded takes that memory back when it needs it, and the oldest
// steps go with it.

const sameList = (a, b) => a === b || (a.length === b.length && a.every((v, i) => v === b[i]));
// The tempo, anchor and meter of a grid (and its parts, 3.4.0), which the metronome follows ("": no bars).
const gridTempoKey = (g) => (g.bars.length > 0 && g.bpm > 0 ? `${g.bpm}|${g.bars[0]}|${g.meter}|${JSON.stringify(g.parts || [])}` : "");
const GRID_FIELDS = ["chords", "sections", "notes", "grid", "numbers", "analysis"];
const METRO_FIELD = /^metro(\.|$)/;
const TRAINER_FIELD = /^trainer(\.|$)/;
const METRO_SWITCHES = ["on", "muteOn", "mode", "silence", "random", "countIn"];
// Values whose changes close together make one step (− and + pressed again and
// again; the tracks switched on and off, so that the double-click that renames
// one, switching it and back, leaves no step, 2.15).
const CONTINUOUS = /^(gain:|sync:|metro\.|trainer\.)|^(rate|key|cents|grid|on)$/;
const MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || ua);

const steps = new History({
  capture: songState,
  changes: stateChanges,
  restore: restoreState,
  continuous: (f) => CONTINUOUS.test(f),
  onchange: () => scheduleUi(),
  onkeep: keepTakes,
});

// The song as undo and redo see it, or null without one.
function songState() {
  const song = player.song;
  if (!song || !editor || !recording) return null;
  const g = app.grid;
  const m = metro;
  return {
    grid: g,
    edit: { dirty: editor.dirty, differs: editor.differs, built: editor.built },
    analysis: app.analysis,
    analysisInFile: app.analysisInFile,
    title: song.title,
    credits: { ...app.credits },
    lyrics: app.lyrics,
    tracks: player.tracks.map((t) => ({ key: t.key, on: t.on, gain: t.gain, sync: t.take ? t.take.syncMs : null, clips: t.clips, name: t.name || null, sourceOnly: !!t.sourceOnly })),
    takesDirty: recording.dirty,
    rate: player.rate,
    semitones: player.semitones,
    chordsKey: app.chordsKey,
    chordShift: app.chordShift,
    cents: player.cents,
    loop: { ...player.loop },
    metro: {
      on: m.on,
      volume: m.volume,
      bpm: m.bpm,
      patterns: { ...m.patterns },
      muteOn: m.muteOn,
      play: m.play,
      mute: m.mute,
      mode: m.mode,
      silence: m.silence,
      random: m.random,
      countIn: m.countIn,
      // A grid whose tempo changed is followed again (updateUi()).
      follow: gridTempoKey(g) !== metroTempoKey || metroFollow,
    },
    trainer: { on: trainer.on, from: trainer.from, step: trainer.step, every: trainer.every, target: trainer.target },
  };
}

function sameChords(a, b) {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const [i, slots] of a) {
    const other = b.get(i);
    if (!other || !sameList(slots, other)) return false;
  }
  return true;
}

// What differs between two grids: the chords, the sections, the notes, the grid itself
// (tempo, meter, first beat, its beats and bars), the numbers of the bars.
function gridChanges(x, y) {
  if (x === y) return [];
  const out = [];
  if (!sameChords(x.chords, y.chords)) out.push("chords");
  if (JSON.stringify(x.sections) !== JSON.stringify(y.sections)) out.push("sections");
  if (JSON.stringify(x.notes || []) !== JSON.stringify(y.notes || [])) out.push("notes");
  if (x.bpm !== y.bpm || x.meter !== y.meter || x.firstBeat !== y.firstBeat || !sameList(x.beats, y.beats) || !sameList(x.bars, y.bars) || JSON.stringify(x.parts || []) !== JSON.stringify(y.parts || [])) out.push("grid");
  if (x.offset !== y.offset) out.push("numbers");
  return out;
}

// What differs from state a to state b, by name.
function stateChanges(a, b) {
  const out = gridChanges(a.grid, b.grid);
  if (a.analysis !== b.analysis) out.push("analysis");
  if (a.title !== b.title) out.push("title");
  if (!sameCredits(a.credits, b.credits)) out.push("credits");
  if (!sameLyrics(a.lyrics, b.lyrics)) out.push("lyrics");
  const keysA = a.tracks.map((t) => t.key);
  const keysB = b.tracks.map((t) => t.key);
  const inA = new Set(keysA);
  const inB = new Set(keysB);
  if (keysA.some((k) => !inB.has(k)) || keysB.some((k) => !inA.has(k))) out.push("takes");
  if (!sameList(keysA.filter((k) => inB.has(k)), keysB.filter((k) => inA.has(k)))) out.push("order");
  const after = new Map(b.tracks.map((t) => [t.key, t]));
  let on = false;
  let names = false;
  let sources = false;
  for (const t of a.tracks) {
    const u = after.get(t.key);
    if (!u) continue;
    if (t.on !== u.on) on = true;
    if (t.name !== u.name) names = true;
    if (t.sourceOnly !== u.sourceOnly) sources = true; // deleted, kept for clips of others (2.23)
    if (t.gain !== u.gain) out.push(`gain:${t.key}`);
    if (t.sync !== u.sync) out.push(`sync:${t.key}`);
    if (!sameClips(t.clips, u.clips)) out.push(`clips:${t.key}`);
  }
  if (on) out.push("on");
  if (names) out.push("names");
  if (sources) out.push("sources");
  if (a.rate !== b.rate) out.push("rate");
  if (a.semitones !== b.semitones) out.push("key");
  if (a.chordsKey !== b.chordsKey) out.push("chordsKey");
  if (a.chordShift !== b.chordShift) out.push("chordShift");
  if (a.cents !== b.cents) out.push("cents");
  if (a.loop.on !== b.loop.on || a.loop.start !== b.loop.start || a.loop.end !== b.loop.end) out.push("loop");
  const m = a.metro;
  const n = b.metro;
  if (m.volume !== n.volume) out.push("metro.volume");
  if (m.bpm !== n.bpm || m.follow !== n.follow) out.push("metro.bpm");
  if (m.play !== n.play) out.push("metro.play");
  if (m.mute !== n.mute) out.push("metro.mute");
  if (METRO_SWITCHES.some((k) => m[k] !== n[k]) || Object.keys(m.patterns).some((k) => !sameList(m.patterns[k], n.patterns[k] || []))) out.push("metro");
  for (const k of ["from", "step", "every", "target"]) if (a.trainer[k] !== b.trainer[k]) out.push(`trainer.${k}`);
  if (a.trainer.on !== b.trainer.on) out.push("trainer");
  return out;
}

// Puts back the parts `fields` of state s (a step undone or redone).
async function restoreState(s, fields) {
  const song = player.song;
  if (!song) return;
  const has = (f) => fields.includes(f);
  if (GRID_FIELDS.some(has)) {
    app.analysis = s.analysis;
    app.analysisInFile = s.analysisInFile;
    if (sectionMenu) sectionMenu.close(); // it was open for bars of the grid that goes
    editor.restore(s.grid, s.edit);
  }
  if (has("title")) {
    song.title = s.title;
    showTitle();
  }
  if (has("credits")) {
    app.credits = { ...s.credits };
    renderCredits(true);
  }
  if (has("lyrics")) {
    app.lyrics = s.lyrics;
    renderLyrics();
  }
  // The takes that leave the song or come back first; then the order of the
  // tracks, their switches, volumes and Syncs.
  const back = has("takes") ? await recording.restore(s.tracks) : [];
  if (has("takes") || has("order")) player.setOrder(s.tracks.map((t) => t.key));
  const was = new Map(s.tracks.map((t) => [t.key, t]));
  for (const t of [...player.tracks]) {
    const v = was.get(t.key);
    if (!v) continue;
    const returned = back.includes(t.key);
    // Only a source of other tracks' clips (2.23), or shown again: first, so
    // that its switch and its clips come back as the step has them.
    if (!!t.sourceOnly !== !!v.sourceOnly) player.setSourceOnly(t.key, v.sourceOnly);
    if ((returned || has("on")) && t.on !== v.on) player.setTrackOn(t.key, v.on);
    if ((returned || has("names")) && (t.name || null) !== v.name) player.setTrackName(t.key, v.name);
    if ((returned || has(`gain:${t.key}`)) && t.gain !== v.gain) player.setTrackGain(t.key, v.gain);
    if (t.take && (returned || has(`sync:${t.key}`)) && t.take.syncMs !== v.sync) {
      player.setTakeSync(t.key, v.sync);
      if (!returned && !t.take.pastedFrom) recording.recorder.rememberSync(t.take.input, v.sync); // the next takes from its input
    }
    if (returned || has(`clips:${t.key}`)) player.setClips(t.key, v.clips);
  }
  if (has("takes") || fields.some((f) => f.startsWith("sync:"))) recording.dirty = s.takesDirty;
  if (has("rate")) player.setRate(s.rate, true);
  if (has("key")) player.setSemitones(s.semitones, true);
  if (has("chordsKey")) app.chordsKey = s.chordsKey !== false;
  if (has("chordShift")) app.chordShift = s.chordShift || 0;
  app.keySeen = player.semitones;
  if (has("cents")) player.setCents(s.cents, true);
  if (has("loop")) player.setLoop(s.loop, true);
  if (fields.some((f) => METRO_FIELD.test(f))) {
    const m = s.metro;
    for (const k of ["on", "volume", "bpm", "muteOn", "play", "mute", "mode", "silence", "random", "countIn"]) metro[k] = m[k];
    metro.patterns = { ...m.patterns };
    metroFollow = m.follow;
    metroTempoKey = gridTempoKey(app.grid);
    metroChanged(true);
  }
  if (fields.some((f) => TRAINER_FIELD.test(f))) {
    Object.assign(trainer, s.trainer);
    trainerPasses = 0;
    saveTrainer();
  }
  renderPlayer(app.timeline.getView());
  rememberSettings();
}

// The clips and the names of every track, and the details of the chord
// chart, as the song's file has them now (opened, saved).
function clipsAreSaved() {
  app.clipsSaved = new Map(player.tracks.map((t) => [t.key, t.clips || null]));
  app.namesSaved = new Map(player.tracks.map((t) => [t.key, t.name || null]));
  app.sourcesSaved = new Set(player.tracks.filter((t) => t.sourceOnly).map((t) => t.key));
  app.creditsSaved = { ...app.credits };
  app.lyricsSaved = app.lyrics;
}

// The takes kept for undo that no step can bring back any more leave memory.
function keepTakes(states) {
  const keep = new Set();
  for (const s of states) for (const t of s.tracks) keep.add(t.key);
  for (const t of player.tracks) keep.delete(t.key);
  player.dropStash(keep);
  // The audio of a stem that no undo can bring back any more.
  for (const [key, f] of app.baseFiles) if (!f.inFile && !player.track(key) && !player.stash.has(key)) f.data = null;
}

// The song saved, in its own file or as a copy: each state kept says again
// whether it has changes not saved (and, saved in the file, how it differs
// from the file).
function stepsSaved(inPlace) {
  steps.flush();
  clipsAreSaved();
  const saved = songState();
  if (!saved) return;
  const takes = (s) =>
    s.tracks
      .filter((t) => isTake(t.key))
      .map((t) => `${t.key}:${t.sync}`)
      .sort()
      .join("|");
  for (const s of steps.states()) {
    const grid = gridChanges(s.grid, saved.grid).length > 0;
    s.edit = inPlace ? { dirty: grid, differs: grid, built: grid && !(sameList(s.grid.beats, saved.grid.beats) && sameList(s.grid.bars, saved.grid.bars)) } : { ...s.edit, dirty: grid };
    s.takesDirty = takes(s) !== takes(saved);
    if (inPlace) s.analysisInFile = !!s.analysis && s.analysis === saved.analysis;
  }
}

// What a step changed, in a few words, for the message after undo and redo.
function stepLabel(fields, a, b) {
  const has = (f) => fields.includes(f);
  const named = (prefix) => fields.find((f) => f.startsWith(prefix));
  const title = (key) => {
    const t = player.track(key) || (player.stash.get(key) || {}).track;
    return t ? trackName(t) : "";
  };
  // Clips moved past the end make the song (and its grid) longer: the clips.
  const clips = fields.filter((f) => f.startsWith("clips:"));
  if (has("takes")) {
    const inA = new Set(a.tracks.map((t) => t.key));
    const inB = new Set(b.tracks.map((t) => t.key));
    const moved = [...a.tracks.filter((t) => !inB.has(t.key)), ...b.tracks.filter((t) => !inA.has(t.key))];
    // Only tracks kept for clips of others (2.23), leaving with them or
    // coming back: the clips, below.
    if (!(clips.length && moved.every((t) => t.sourceOnly))) {
      if (moved.length === 1 && title(moved[0].key)) return title(moved[0].key);
      return moved.every((t) => isTake(t.key)) ? tr("the takes") : tr("the tracks");
    }
  }
  // A track deleted, kept for clips of others (2.23), or back: its name.
  if (has("sources")) {
    const changed = a.tracks.filter((t) => b.tracks.some((u) => u.key === t.key && u.sourceOnly !== t.sourceOnly));
    if (changed.length === 1 && title(changed[0].key)) return title(changed[0].key);
    return tr("the tracks");
  }
  if (clips.length === 1) return tr("the clips of {track}", { track: title(clips[0].slice(6)) });
  if (clips.length) return tr("the clips");
  if (has("grid")) return tr("the grid"); // its chords may move with it
  if (has("chords")) return tr("the chords");
  if (has("sections")) return tr("the sections");
  if (has("notes")) return tr("the notes");
  if (has("numbers")) return tr("the bar numbers");
  if (has("analysis")) return tr("the tempo and chord detection");
  if (has("title")) return tr("the name of the project");
  if (has("credits")) return tr("the details of the song");
  if (has("lyrics")) return tr("the lyrics");
  const sync = named("sync:");
  if (sync) return tr("the Sync of {take}", { take: title(sync.slice(5)) });
  if (has("order")) return tr("the order of the tracks");
  if (has("names")) {
    const renamed = a.tracks.filter((t) => b.tracks.some((u) => u.key === t.key && u.name !== t.name));
    return renamed.length === 1 && title(renamed[0].key) ? tr("the name of {track}", { track: title(renamed[0].key) }) : tr("the names of the tracks");
  }
  if (has("on")) return tr("the tracks on and off");
  const gain = named("gain:");
  if (gain) return tr("the volume of {track}", { track: title(gain.slice(5)) });
  if (has("rate")) return tr("the tempo");
  if (has("key")) return tr("the key");
  if (has("cents")) return tr("the tuning");
  if (has("loop")) return tr("the loop");
  if (fields.some((f) => METRO_FIELD.test(f))) return tr("the metronome");
  if (fields.some((f) => TRAINER_FIELD.test(f))) return tr("the speed training");
  return "";
}

// Undo (back) or redo, from the buttons and the keys. What is being typed
// (a chord, the name) is a change first.
async function stepBack(back) {
  if (!player.song || player.busy || app.saving || recording.busy) return;
  endRename(true);
  editor.commitInput();
  let done = null;
  try {
    done = await (back ? steps.undo() : steps.redo());
  } catch (error) {
    notice(tr("The change could not be undone or redone: {error}", { error: (error && error.message) || error }), "error");
    return;
  }
  if (!done) return;
  const what = stepLabel(done.fields, done.state, done.left);
  const text = back ? (what ? tr("Undone: {what}.", { what }) : tr("Undone.")) : what ? tr("Redone: {what}.", { what }) : tr("Redone.");
  notice(text, "", 2500);
}

// Ctrl+Z, ⌘Z (undo); Ctrl+Shift+Z, ⇧⌘Z, Ctrl+Y (redo).
const isStepKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "z" || e.key === "Z" || (e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === "y" || e.key === "Y")));
// A field text is typed in, which has an undo of its own.
const TEXT_TYPES = ["text", "search", "email", "url", "tel", "password", "number"];
const textEntry = (el) => !!el && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && TEXT_TYPES.includes((el.type || "text").toLowerCase())));

function labelSteps() {
  const undo = $("undo");
  const redo = $("redo");
  setAttr(undo, "aria-label", tr("Undo"));
  setAttr(redo, "aria-label", tr("Redo"));
  setAttr(undo, "title", phone ? tr("Undo") : tr("Undo ({keys})", { keys: MAC ? "⌘Z" : "Ctrl+Z" }));
  setAttr(redo, "title", phone ? tr("Redo") : tr("Redo ({keys})", { keys: MAC ? "⇧⌘Z" : "Ctrl+Y" }));
}

// ----- opening songs ------------------------------------------------------------------

// Opens `file` in the player. Resolves with the song, or with null if it could
// not be opened (the reason is shown).
async function openSong(file, origin) {
  if (player.busy) return null;
  if (separation && separation.running) {
    notice(tr("The separation is still running: wait for it to finish, or stop it, before opening another song."), "error", 6000);
    return null;
  }
  if (recording.busy) await recording.recorder.settle();
  endRename(false);
  rememberSettings();
  detection.cancel();
  app.current = null;
  recording.reset();
  setExportStatus("");
  if (phone) ribbon.close(); // the panel that came up from the bottom goes down
  showExports(false);
  window.scrollTo(0, 0);
  notice(tr("Opening {name}…", { name: file.name }));
  try {
    const song = await player.open(file, (done, total, key) =>
      notice(
        key
          ? tr("Opening {name}: {what} ({n} of {total})…", { name: file.name, what: TRACK_TITLES[key] ? tr(TRACK_TITLES[key]) : isTake(key) ? tr("takes") : key, n: done + 1, total })
          : tr("Opening {name}: lining up the tracks…", { name: file.name }),
        "",
        0,
        key && total ? done / total : 1
      )
    );
    const key = settingsKey(song, file);
    const saved = loadSettings(key);
    player.apply(saved || practiceFromManifest(song.manifest));
    app.keySeen = player.semitones; // the song's key, not a move (3.14.0)
    app.tuning = { state: "idle" }; // measured again (renderTuning())
    // The details of the song (3.0: those of the recording too) as they were
    // saved (3.18.1: just so, the empty ones empty); a song whose details were
    // never saved takes, in the fields still empty, what its audio file says
    // of it: the song's own, not a change.
    app.credits = hasDetails(song.manifest) ? readDetails(song.manifest) : withTags(readDetails(song.manifest), song);
    app.lyrics = readLyrics(song.manifest);
    clipsAreSaved();
    // The details typed since the song was last saved (kept before 3.0:
    // without those of the recording, the song's then).
    if (saved && saved.credits && typeof saved.credits === "object") {
      const kept = readCredits(saved.credits);
      for (const k of RECORDING_FIELDS) if (!(k in saved.credits)) kept[k] = app.credits[k];
      app.credits = kept;
    }
    // The names given to the tracks since the song was last saved.
    if (saved && saved.names && typeof saved.names === "object") for (const t of player.tracks) player.setTrackName(t.key, trackNameOf(saved.names[t.key]));
    // The lyrics changed since the song was last saved (3.9.0).
    if (saved && saved.lyrics && typeof saved.lyrics === "object" && "value" in saved.lyrics) app.lyrics = lyricsFrom(saved.lyrics.value);
    app.baseFiles = baseFilesOf(song);
    app.baseKept = baseNow();
    // The name the file gives, and a new one not saved in it yet.
    song.fileTitle = song.title;
    if (saved && typeof saved.title === "string" && saved.title.trim()) song.title = saved.title.trim();
    // The grid of the file, with the edits not saved in it yet.
    const edits = saved && saved.edits;
    app.grid = readGrid(song.manifest, song.duration);
    if (edits) app.grid = applyGridEdits(app.grid, edits, song.duration);
    // 3.12.0: the words of lyrics from 3.9.0 to 3.11.0 on the beats where
    // those versions wrote them (src/lyrics.js keepBeats(); not a change to
    // save).
    const same = app.lyrics === app.lyricsSaved;
    app.lyricsSaved = keepBeats(app.lyricsSaved, app.grid);
    app.lyrics = same ? app.lyricsSaved : keepBeats(app.lyrics, app.grid);
    const practice = (song.manifest && song.manifest.practice) || {};
    app.gridVisible = saved && typeof saved.grid === "boolean" ? saved.grid : practice.grid_visible !== false;
    app.chordsKey = saved && typeof saved.chordsKey === "boolean" ? saved.chordsKey : practice.transpose_chords !== false;
    // 3.14.0: the chords' own shift, kept (in this browser, in the file), else
    // as before (the key with Transpose chords on).
    const shiftKept = saved && Number.isFinite(saved.chordShift) ? saved.chordShift : Number.isFinite(practice.chord_shift) ? practice.chord_shift : null;
    app.chordShift = shiftKept !== null ? chordShiftOf(shiftKept) : app.chordsKey ? player.semitones : 0;
    app.keySeen = player.semitones;
    // The tempo and chord detection: the one kept in this browser (found
    // since the song was last saved), else the file's.
    const inFile = readAnalysis(song.manifest);
    const kept = saved && (hasBeats(saved.analysis) || hasChords(saved.analysis)) ? saved.analysis : null;
    app.analysis = kept || inFile;
    app.analysisInFile = !kept && !!inFile;
    app.current = { key, source: origin.source, entryId: origin.entryId || null, name: file.name, file, handle: origin.handle || null, created: !!origin.created };
    app.current.owner = songOwner();
    if (!origin.separated && !origin.again) countEvent(origin.imported ? "audio-imported" : song.kind === "audio" ? "song-opened-audio" : "song-opened-project");
    showView("player");
    renderPlayer(saved && saved.view);
    renderCredits(true);
    renderLyrics();
    if (sectionMenu) sectionMenu.close();
    editor.songOpened({ differs: !!edits, built: !!(edits && edits.built), dirty: !!(saved && saved.dirty) });
    steps.reset(); // undo goes back as far as the song as it opened
    prepareSoon();
    window.scrollTo(0, 0);
    const warning = trackWarning();
    if (warning) notice(warning, "error");
    else notice("");
    return song;
  } catch (error) {
    renderPlayer();
    steps.reset();
    showView(homeView());
    notice(tr("{name} could not be opened. {error}", { name: file.name, error: (error && error.message) || error }), "error");
    return null;
  }
}

// The tempo and chord detection of the open song (app/detect.js): kept with
// it; tempo: the grid made from it in place of the song's (from: from the
// playhead on, 3.4.0); chords: the chords found written in its bars (from
// bar `fromBar` on). Returns how many bars got a chord.
function applyDetection(analysis, fit, { tempo = false, chords = false, from = null, fromBar = 0 } = {}) {
  if (!player.song) return 0;
  if (hasBeats(analysis) || hasChords(analysis)) {
    app.analysis = analysis;
    app.analysisInFile = false;
  }
  if (tempo && fit) editor.detected(fit, { from: from !== null });
  const written = chords ? editor.writeChords({ quiet: true, from: fromBar }) : 0;
  rememberSettings();
  scheduleUi();
  return written;
}

// ----- the metronome -------------------------------------------------------------------
//
// A card of its own, between Song analysis and Tempo and key
// (src/metronome.js), and a round button in the transport, between Loop and
// Rec (M on a computer): the metronome is only the click. Its volume, own
// tempo, beats and what a silent bar silences are this browser's, for every
// song; a song opens with the metronome off, the count-in Auto (2.20: two
// bars when the song comes in before the downbeat, else one), the count-in
// only and no silent bars (songDefaults()). Its tempo
// follows the grid of the song (and the beats found in it) until it is given
// one of its own, which changes the click only; a song without a grid has the
// metronome's own tempo, from its start. The clicks are made again whenever
// what they come from changes, and handed to the audio engine with the
// settings.

const metro = loadMetronome();
let metroFor = { song: null, grid: null, analysis: null }; // what the clicks were made from
let metroFollow = true; // the click follows the grid of the song (when there is one)
let metroTempoKey = null; // the tempo, anchor and meter of the grid it last followed
const metroFields = {};
let metroSlider = null; // the volume's slider (a computer)

const songGrid = () => !!player.song && app.grid.bars.length > 0 && app.grid.bpm > 0;
const metroFollowing = () => metroFollow && songGrid();
const fmtBpm = (v) => (Number.isInteger(Math.round(v * 10) / 10) ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1));

function metronomeClicksNow() {
  const g = app.grid;
  const until = clicksUntil(player.song ? player.song.duration : 0);
  // A grid in parts (3.4.0) may have bars of more than one meter: the
  // pattern of each.
  if (metroFollowing()) return metronomeClicks(g, hasBeats(app.analysis) ? app.analysis.beats : null, g.parts && g.parts.length ? metro.patterns : metro.patterns[g.meter], until);
  return steadyClicks({ bpm: metro.bpm, meter: g.meter, anchor: songGrid() ? g.bars[leadBeats(g) ? 1 : 0] : 0, until }, metro.patterns[g.meter]); // 3.20.0: the first whole bar
}

// The part of the grid at the playhead ({bpm, meter}; the grid's own when it
// has one part).
const partNow = () => allParts(app.grid)[app.grid.parts && app.grid.parts.length ? partAt(app.grid, player.position) : 0];

function pushMetronome(clicks) {
  // The count-in is heard with the metronome on; the clicks of the song only in "Whole song".
  player.countIn = metro.on ? metro.countIn : 0;
  // The silent bars only while they are on.
  const silent = metro.muteOn;
  const m = { on: metro.on && metro.mode === "song", volume: metro.volume / 100, play: metro.play, mute: silent ? metro.mute : 0, random: silent && metro.random, silence: SILENCE.indexOf(metro.silence) };
  if (clicks) m.clicks = player.song ? metronomeClicksNow() : null;
  player.setMetronome(m);
}

function metroChanged(clicks = false) {
  saveMetronome(metro);
  pushMetronome(clicks);
  renderMetronome();
  steps.note();
}

function toggleMetronome() {
  if (!player.song) return;
  metro.on = !metro.on;
  metroChanged();
}

// Its own tempo: the click alone changes (the grid stays); the tempo of the
// song again follows it.
function setMetroBpm(v) {
  if (songGrid() && fmtBpm(v) === fmtBpm(partNow().bpm)) metroFollow = true;
  else {
    metroFollow = false;
    metro.bpm = v;
  }
  metroChanged(true);
}

function wireMetronome() {
  $("metro-on").addEventListener("click", toggleMetronome);
  $("metro-quick").addEventListener("click", toggleMetronome);
  metroFields.bpm = numberField({
    label: tr("Tempo of the metronome"),
    min: BPM_MIN,
    max: BPM_MAX,
    step: 1,
    decimals: 1,
    format: fmtBpm,
    unit: "bpm",
    inputMode: "decimal",
    className: "bpm",
    onChange: setMetroBpm,
  });
  $("metro-bpm-box").append(metroFields.bpm.el);
  $("metro-follow").addEventListener("click", () => {
    metroFollow = true;
    metroChanged(true);
  });
  // The volume, as a track's: a slider on a computer, and its value with − and +.
  metroFields.volume = numberField({ label: tr("Metronome volume"), min: 0, max: VOLUME_MAX, step: 5, unit: "%", onChange: (v) => ((metro.volume = v), metroChanged()) });
  if (!phone) {
    metroSlider = h("input", { type: "range", min: "0", max: String(VOLUME_MAX), step: "1", "aria-label": tr("Metronome volume") });
    metroSlider.addEventListener("input", () => {
      metro.volume = Math.round(+metroSlider.value);
      metroChanged();
    });
    metroSlider.addEventListener("dblclick", () => {
      metro.volume = 100;
      metroChanged();
    });
    $("metro-volume-box").append(metroSlider);
  }
  $("metro-volume-box").append(metroFields.volume.el);
  $("metro-beats").addEventListener("click", (e) => {
    const b = e.target.closest("button.beat");
    if (!b) return;
    const meter = partNow().meter;
    const p = metro.patterns[meter].slice();
    const i = +b.dataset.i;
    p[i] = nextBeatKind(p[i]);
    metro.patterns[meter] = p;
    metroChanged(true);
  });
  metroFields.play = numberField({ label: tr("Bars with the clicks"), min: 1, max: MAX_BARS, onChange: (v) => ((metro.play = v), metroChanged()) });
  metroFields.mute = numberField({ label: tr("How many silent bars"), min: 1, max: MAX_BARS, onChange: (v) => ((metro.mute = v), metroChanged()) });
  $("metro-mute-on").addEventListener("click", () => {
    metro.muteOn = !metro.muteOn;
    metroChanged();
  });
  $("metro-play-box").append(metroFields.play.el);
  $("metro-mute-box").append(metroFields.mute.el);
  $("metro-silence").addEventListener("change", (e) => {
    metro.silence = SILENCE.includes(e.target.value) ? e.target.value : "metronome";
    metroChanged();
  });
  $("metro-random").addEventListener("click", () => {
    metro.random = !metro.random;
    metroChanged();
  });
  $("metro-count").addEventListener("change", (e) => {
    metro.countIn = e.target.value === "auto" ? "auto" : +e.target.value;
    metroChanged();
  });
  $("metro-mode").addEventListener("change", (e) => {
    metro.mode = MODES.includes(e.target.value) ? e.target.value : "song";
    metroChanged();
  });
  relabelMetronome();
}

function relabelMetronome() {
  const count = $("metro-count");
  count.textContent = "";
  for (const n of COUNT_IN) count.append(new Option(n === 0 ? tr("Off") : n === "auto" ? tr("Auto") : trn(n, "{n} bar", "{n} bars"), String(n)));
  count.value = String(metro.countIn);
  const mode = $("metro-mode");
  mode.textContent = "";
  const plays = { count: tr("Count-in only"), song: tr("Whole song") };
  for (const k of MODES) mode.append(new Option(plays[k], k));
  mode.value = metro.mode;
  const silence = $("metro-silence");
  silence.textContent = "";
  const said = { metronome: tr("Mute metronome only"), all: tr("Mute metronome and tracks"), tracks: tr("Mute tracks only") };
  for (const k of ["all", "metronome", "tracks"]) silence.append(new Option(said[k], k));
  silence.value = metro.silence;
  if (metroFields.play) {
    metroFields.bpm.relabel(tr("Tempo of the metronome"));
    metroFields.volume.relabel(tr("Metronome volume"));
    if (metroSlider) metroSlider.setAttribute("aria-label", tr("Metronome volume"));
    metroFields.play.relabel(tr("Bars with the clicks"));
    metroFields.mute.relabel(tr("How many silent bars"));
  }
  $("metro-beats").textContent = "";
  renderMetronome();
}

// The controls as the settings and the song are now.
function renderMetronome() {
  const song = player.song;
  const off = !song;
  const lit = metro.on && !!song;
  for (const b of [$("metro-on"), $("metro-quick")]) {
    b.classList.toggle("on", lit);
    setAttr(b, "aria-pressed", String(lit));
    b.disabled = off;
  }
  const state = lit ? tr("On") : tr("Off");
  if ($("metro-state").textContent !== state) $("metro-state").textContent = state;
  $("metro").classList.toggle("off", !metro.on);
  // Its tempo: the song's while it follows it (that of the part at the
  // playhead, in a grid in parts); its own, with the way back.
  const following = metroFollowing();
  const part = partNow();
  metroFields.bpm.set(following ? part.bpm : metro.bpm);
  metroFields.bpm.disable(off);
  const back = $("metro-follow");
  back.hidden = !songGrid() || following;
  if (!back.hidden) {
    const title = tr("Back to the tempo of the song: {bpm} BPM", { bpm: fmtBpm(part.bpm) });
    setAttr(back, "title", title);
    setAttr(back, "aria-label", title);
  }
  metroFields.volume.set(metro.volume);
  metroFields.volume.disable(off);
  if (metroSlider) {
    if (+metroSlider.value !== metro.volume) metroSlider.value = String(metro.volume);
    metroSlider.disabled = off;
  }
  // One button per beat of the bar (of the part at the playhead).
  const beats = $("metro-beats");
  const n = beatsPerBar(part.meter);
  const pattern = metro.patterns[part.meter] || [];
  if (beats.children.length !== n) {
    beats.textContent = "";
    for (let i = 0; i < n; i++) beats.append(h("button", { type: "button", class: "small beat", "data-i": String(i) }, String(i + 1)));
  }
  for (let i = 0; i < n; i++) {
    const b = beats.children[i];
    const kind = pattern[i];
    b.classList.toggle("accent", kind === ACCENT);
    b.classList.toggle("silent", kind === SILENT);
    const label = kind === ACCENT ? tr("Beat {n}: accent", { n: i + 1 }) : kind === SILENT ? tr("Beat {n}: silent", { n: i + 1 }) : tr("Beat {n}: beat", { n: i + 1 });
    setAttr(b, "aria-label", label);
    setAttr(b, "title", label);
    b.disabled = off;
  }
  metroFields.play.set(metro.play);
  metroFields.mute.set(metro.mute);
  // With the count-in only, the bars with and without the clicks do not apply.
  const countOnly = metro.mode === "count";
  $("metro").classList.toggle("count-only", countOnly);
  // The silent bars: their switch, then what they are, while it is on.
  const muteOn = metro.muteOn;
  const muteBtn = $("metro-mute-on");
  muteBtn.classList.toggle("on", muteOn && !!song);
  setAttr(muteBtn, "aria-pressed", String(muteOn));
  muteBtn.disabled = off || countOnly;
  const muteState = muteOn ? tr("On") : tr("Off");
  if ($("metro-mute-state").textContent !== muteState) $("metro-mute-state").textContent = muteState;
  $("metro").classList.toggle("mute-off", !muteOn);
  const cycleOff = off || countOnly || !muteOn;
  metroFields.play.disable(cycleOff);
  metroFields.mute.disable(cycleOff);
  // The words after the fields, as many bars as they say.
  const playUnit = trn(metro.play, "bar,", "bars,");
  if ($("metro-play-unit").textContent !== playUnit) $("metro-play-unit").textContent = playUnit;
  const muteUnit = trn(metro.mute, "bar", "bars");
  if ($("metro-mute-unit").textContent !== muteUnit) $("metro-mute-unit").textContent = muteUnit;
  const silence = $("metro-silence");
  if (document.activeElement !== silence) silence.value = metro.silence;
  silence.disabled = cycleOff;
  const random = $("metro-random");
  random.classList.toggle("on", metro.random);
  setAttr(random, "aria-pressed", String(metro.random));
  random.disabled = cycleOff;
  // At random: what it does, while it is on.
  const randomHint = $("metro-random-hint");
  randomHint.hidden = !song || !metro.random || cycleOff;
  if (!randomHint.hidden) {
    const total = metro.play + metro.mute;
    const text = metro.mute
      ? `${tr("Random: the muted bars come unannounced, {mute} in every {total} on average, so you cannot count them.", { mute: metro.mute, total })} ${trn(metro.play, "The first bar always plays.", "The first {n} bars always play.")}`
      : tr("Random: set some muted bars first.");
    if (randomHint.textContent !== text) randomHint.textContent = text;
  }
  const count = $("metro-count");
  if (document.activeElement !== count) count.value = String(metro.countIn);
  count.disabled = off;
  const mode = $("metro-mode");
  if (document.activeElement !== mode) mode.value = metro.mode;
  mode.disabled = off;
  // Count-in only, with no count-in: nothing to hear.
  const modeHint = $("metro-mode-hint");
  modeHint.hidden = !song || !(countOnly && metro.countIn === 0);
  const modeText = tr("Count-in only, with the count-in off: the metronome has nothing to play. Choose a count-in, or Whole song.");
  if (modeHint.textContent !== modeText) modeHint.textContent = modeText;
  // A song without bars: the click at the metronome's own tempo, from its start.
  const hint = $("metro-hint");
  hint.hidden = !song || songGrid();
  const text = tr("This song has no bars: the metronome clicks at its own tempo from the start of the song.");
  if (hint.textContent !== text) hint.textContent = text;
}

// The tempo of the grid at the speed set (Song analysis), beside the field of the
// grid's tempo: 120 BPM played at 80% is 96 BPM.
function renderTempoFound() {
  const line = $("tempo-bpm");
  const show = songGrid() && player.rate !== 1;
  line.hidden = !show;
  if (!show) return;
  const text = tr("{bpm} BPM at this speed", { bpm: fmtBpm(partNow().bpm * player.rate) });
  if (line.textContent !== text) line.textContent = text;
}

// ----- the fine tuning (2.18) ---------------------------------------------------------
//
// Tempo and key: the song moved by whole cents too (player.setCents()), shown
// as a tuner shows a string: the needle where the song sounds now against
// A 440 Hz, that is its own tuning (measured, src/tuning.js) with the
// correction. The song is measured the first time the panel is open with it
// (a second or two, the song playing on); Tune then moves it to 440 Hz.

const ABOUT_CONFIDENCE = 0.3; // under it, the tuning found is "about"

async function measureTuning() {
  const song = player.song;
  app.tuning = { state: "measuring" };
  scheduleUi();
  let r;
  try {
    r = await player.measureTuning();
  } catch (error) {
    console.error(error);
    r = null;
  }
  if (player.song !== song || app.tuning.state !== "measuring") return;
  // undefined: an export took the tracks meanwhile, measured again later.
  app.tuning = r === undefined ? { state: "idle" } : r ? { state: "done", cents: r.cents, confidence: r.confidence } : { state: "none" };
  scheduleUi();
}

function renderTuning(song, locked) {
  const t = app.tuning;
  const own = !!song && ownAudio();
  if (own && t.state === "idle" && ribbon && ribbon.current === "tempo" && !player.busy && !player.recording) measureTuning();
  const known = own && t.state === "done";
  app.fields.tuning.needle(known ? wrapCents(t.cents + player.cents) : null);
  let text = "";
  if (song && !own) text = tr("No audio of the song to measure.");
  else if (t.state === "measuring") text = tr("Measuring the tuning of the song…");
  else if (t.state === "none") text = tr("Tuning not measured: too few clear notes.");
  else if (known) {
    const vars = { cents: fmtSigned(Math.round(t.cents)), hz: tuningHz(t.cents).toFixed(1) };
    text = t.confidence < ABOUT_CONFIDENCE ? tr("Song: about {cents} cents (A {hz} Hz)", vars) : tr("Song: {cents} cents (A {hz} Hz)", vars);
  }
  const reading = $("tuning-reading");
  if (reading.textContent !== text) reading.textContent = text;
  setAttr(reading, "title", text);
  $("tune-song").disabled = !known || locked || player.cents === -Math.round(t.cents);
  $("tune-zero").disabled = !song || locked || !player.cents;
}

// Tune: the needle in the middle, the song at A 440 Hz (to the cent).
function tuneSong() {
  if (app.tuning.state === "done") player.setCents(-Math.round(app.tuning.cents));
}

// ----- speed training ------------------------------------------------------------------
//
// A part of the metronome's card: with the loop on, the speed starts at `from` %
// (set when the training is switched on, or `from` changed) and goes up (or
// down) by `step` % every `every` passes, until `target` %. Its settings are
// this browser's; it is off whenever a song opens.

const TRAINER_KEY = "euteria-trainer";
const trainer = (() => {
  const t = { on: false, from: 70, step: 5, every: 1, target: 100 };
  try {
    const kept = JSON.parse(localStorage.getItem(TRAINER_KEY) || "null");
    if (kept && typeof kept === "object") {
      if (Number.isInteger(kept.from)) t.from = Math.max(50, Math.min(200, kept.from));
      if (Number.isInteger(kept.step)) t.step = Math.max(1, Math.min(25, kept.step));
      if (Number.isInteger(kept.every)) t.every = Math.max(1, Math.min(16, kept.every));
      if (Number.isInteger(kept.target)) t.target = Math.max(50, Math.min(200, kept.target));
    }
  } catch (_) {}
  return t;
})();
let trainerPasses = 0; // passes of the loop since the last step
const trainerFields = {};

function saveTrainer() {
  try {
    localStorage.setItem(TRAINER_KEY, JSON.stringify({ from: trainer.from, step: trainer.step, every: trainer.every, target: trainer.target }));
  } catch (_) {}
}

// The speed the training starts from: set when it is switched on and when
// `from` changes while it is on. Like the steps it takes, it is not a step to undo.
function trainerStart() {
  trainerPasses = 0;
  if (trainer.on && player.song) steps.absorb(() => player.setRate(trainer.from / 100));
}

function trainerChanged() {
  saveTrainer();
  renderTrainer();
  steps.note();
}

// The loop went round `count` times. The speed it sets is not a step to undo.
function trainerPass(count) {
  if (!trainer.on || !player.song || !player.loop.on) return;
  trainerPasses += count;
  if (trainerPasses < trainer.every) return;
  trainerPasses = 0;
  const rate = Math.round(player.rate * 100);
  if (rate === trainer.target) return;
  const next = rate < trainer.target ? Math.min(trainer.target, rate + trainer.step) : Math.max(trainer.target, rate - trainer.step);
  steps.absorb(() => player.setRate(next / 100));
  if (next === trainer.target) notice(tr("Speed {n}%: target reached.", { n: next }), "ok", 4000);
}

function wireTrainer() {
  $("trainer-on").addEventListener("click", () => {
    trainer.on = !trainer.on;
    trainerStart();
    trainerChanged();
  });
  trainerFields.from = numberField({ label: tr("Speed to start from"), min: 50, max: 200, step: 5, unit: "%", onChange: (v) => ((trainer.from = v), trainerStart(), trainerChanged()) });
  trainerFields.step =numberField({ label: tr("Speed added each time"), min: 1, max: 25, unit: "%", onChange: (v) => ((trainer.step = v), trainerChanged()) });
  trainerFields.every = numberField({ label: tr("Passes of the loop between two steps"), min: 1, max: 16, onChange: (v) => ((trainer.every = v), trainerChanged()) });
  trainerFields.target = numberField({ label: tr("Speed to reach"), min: 50, max: 200, step: 5, unit: "%", onChange: (v) => ((trainer.target = v), trainerChanged()) });
  $("trainer-from-box").append(trainerFields.from.el);
  $("trainer-step-box").append(trainerFields.step.el);
  $("trainer-every-box").append(trainerFields.every.el);
  $("trainer-target-box").append(trainerFields.target.el);
  player.onloop = trainerPass;
}

function relabelTrainer() {
  if (!trainerFields.step) return;
  trainerFields.from.relabel(tr("Speed to start from"));
  trainerFields.step.relabel(tr("Speed added each time"));
  trainerFields.every.relabel(tr("Passes of the loop between two steps"));
  trainerFields.target.relabel(tr("Speed to reach"));
  renderTrainer();
}

function renderTrainer() {
  const song = !!player.song;
  const b = $("trainer-on");
  b.classList.toggle("on", trainer.on);
  setAttr(b, "aria-pressed", String(trainer.on));
  b.disabled = !song;
  const state = trainer.on ? tr("On") : tr("Off");
  if ($("trainer-state").textContent !== state) $("trainer-state").textContent = state;
  $("trainer").classList.toggle("off", !trainer.on);
  trainerFields.from.set(trainer.from);
  trainerFields.step.set(trainer.step);
  trainerFields.every.set(trainer.every);
  trainerFields.target.set(trainer.target);
  for (const k of ["from", "step", "every", "target"]) trainerFields[k].disable(!song);
  const hint = $("trainer-hint");
  hint.hidden = !song || !trainer.on || player.loop.on;
  const text = tr("Speed training changes the speed at each pass of the loop: switch the loop on.");
  if (hint.textContent !== text) hint.textContent = text;
}

// ----- the sections of the song ------------------------------------------------------
//
// Named in the lane of the sections (app/timeline.js): a tap on the bars
// selected opens the menu of the names (app/sectionmenu.js), whose choice goes
// to those bars (Editor.setSectionOf). With the loop on, the sections selected
// there are looped.

let sectionBars = null; // {lo, hi}: the bars the menu is open for

function openSectionMenu({ lo, hi, x, y, pointerType }) {
  if (!player.song || editor.locked || !app.grid.bars.length) return;
  sectionBars = { lo, hi };
  const list = app.grid.sections || [];
  const k = sectionIndexAt(list, lo);
  // The section the bars are, when they are exactly one: marked in the menu.
  const current = k >= 0 && list[k].lo === lo && list[k].hi === hi ? list[k] : null;
  const removable = list.some((s) => s.hi >= lo && s.lo <= hi);
  sectionMenu.show({ x, y, current, removable, pointerType });
}

async function pickSection(value) {
  const bars = sectionBars;
  sectionBars = null;
  if (!bars || !player.song) return;
  if (value && value.other) {
    const list = app.grid.sections || [];
    const k = sectionIndexAt(list, bars.lo);
    const label = await askName({
      title: tr("Name of the section"),
      hint: tr("A name of your own, for example Coda, Vamp or Tag."),
      ok: tr("OK"),
      value: k >= 0 && list[k].label ? list[k].label : "",
    });
    if (!label || !player.song) return;
    editor.setSectionOf(bars.lo, bars.hi, { label });
    return;
  }
  editor.setSectionOf(bars.lo, bars.hi, value);
}

// The loop over bars lo..hi (from the first beat of the first one to the end
// of the last one).
function loopBars(lo, hi) {
  const bars = app.grid.bars;
  if (!player.song || !bars.length) return;
  const a = Math.max(0, Math.min(lo, bars.length - 1));
  const b = Math.max(a, Math.min(hi, bars.length - 1));
  const end = b + 1 < bars.length ? bars[b + 1] : player.song.duration;
  player.setLoop({ on: true, start: bars[a], end });
}

// ----- the notation of the chords ---------------------------------------------------
//
// Letters (C D E…) or the Italian names (DO RE MI…), for every chord shown: the
// button beside the chord lane (a phone: beside the chord field) names the one
// it changes to. A choice of this browser.

const NOTATION_KEY = "euteria-notation";
try {
  setNotation(localStorage.getItem(NOTATION_KEY));
} catch (_) {}

function renderNotation() {
  const italian = getNotation() === "italian";
  const label = italian ? "C D E…" : "DO RE MI…";
  const title = italian ? tr("The chords are in the Italian names: click for letters (C D E…)") : tr("The chords are in letters: click for the Italian names (DO RE MI…)");
  for (const b of document.querySelectorAll(".notation-btn")) {
    if (b.textContent !== label) b.textContent = label;
    if (b.title !== title) b.title = title;
  }
}

function toggleNotation() {
  setNotation(getNotation() === "italian" ? "letters" : "italian");
  try {
    localStorage.setItem(NOTATION_KEY, getNotation());
  } catch (_) {}
  renderNotation();
  if (!player.song) return;
  editor.commitInput();
  app.timeline.setGrid(app.grid);
  editor.loadInput();
  scheduleUi();
}

// ----- Detect tempo and Detect chords ---------------------------------------------------
//
// Detect tempo (Song analysis) puts in place of the grid the one made from the
// beats found; Detect chords (Song analysis) writes the chords found in every
// bar, finding the tempo first for a song without a grid. What a song kept
// from an earlier detection is used at once, so the buttons bring back the
// grid or the chords as they were found after any change; else (a computer,
// Chrome or Edge) the song is analysed now (app/detect.js). What they replace
// comes back with Undo.

let reopen = null; // the song whose Bars and Chords opens again after a detection

function startDetection(options) {
  const song = player.song;
  reopen = editor.on ? song : null;
  editor.setOn(false);
  detection.start(song, app.current.file, app.current.name, options);
}

function detectionFinished() {
  const song = reopen;
  reopen = null;
  if (song && song === player.song && !editor.on) editor.setOn(true);
}

// Where Detect tempo and Detect chords start (3.4.0): the playhead, once it
// is past the first bar of a song with a grid (what comes before it stays);
// else the whole song. null: the whole song; for the chords, the bar there.
function detectFrom() {
  const g = app.grid;
  if (!player.song || g.bars.length < 2) return null;
  const t = player.position;
  return t >= g.bars[1] - 1e-6 && t < player.song.duration ? t : null;
}
const chordsFrom = () => (detectFrom() === null ? 0 : Math.max(0, barAt(app.grid, player.position)));
// The number of the bar at time t.
const barNumberAt = (t) => barNumber(app.grid, Math.max(0, barAt(app.grid, t)));

// The grid from the beats a song kept (from the playhead `from` on, or the
// whole song): true if there was one to make.
function storedTempo(from = null) {
  const a = app.analysis;
  const fit = tempoMap(a.beats, a.downbeats || [], player.song.duration, { from });
  if (!fit) {
    notice(from === null ? tr("No steady beat found in this song: Bars and Chords works by hand.") : tr("No steady beat found from here on: Bars and Chords works by hand."), "", 6000);
    return false;
  }
  const on = editor.on;
  editor.detected(fit, { from: from !== null });
  if (on) editor.setOn(true);
  notice(tempoSaid(fit, from === null ? null : barAt(app.grid, fit.anchor + 1e-6), app.grid, { kept: true }), "ok", 8000);
  return true;
}

function findTempo() {
  if (!player.song || detection.running) return;
  const from = detectFrom();
  if (hasBeats(app.analysis)) {
    storedTempo(from);
    rememberSettings();
    scheduleUi();
    return;
  }
  startDetection({ tempo: true, from });
}

function findChords() {
  if (!player.song || detection.running) return;
  let grid = app.grid.bars.length > 0;
  if (!grid && hasBeats(app.analysis)) grid = storedTempo();
  if (!grid && hasBeats(app.analysis)) return;
  const fromBar = grid ? chordsFrom() : 0;
  if (grid && hasChords(app.analysis)) {
    const n = editor.writeChords({ from: fromBar });
    if (!editor.on) notice(editor.chordsSaid(n, fromBar), "ok", 6000);
    rememberSettings();
    scheduleUi();
    return;
  }
  startDetection({ tempo: !grid, chords: !hasChords(app.analysis), write: true, fromBar });
}

// Whose MP3 exports are listed: the song open, as its entry in the library,
// else the project (its id stays the same when it is saved), else the audio
// file.
function songOwner() {
  const cur = app.current;
  const song = player.song;
  if (!cur || !song) return null;
  if (cur.entryId) return `e:${cur.entryId}`;
  const id = song.manifest && song.manifest.project_id;
  return id ? `p:${id}` : `a:${cur.name}:${cur.file.size}`;
}

function trackWarning() {
  const bad = player.tracks.filter((t) => t.align && t.align.status === "mismatch");
  if (!bad.length) return "";
  const names = bad.map(trackName).join(", ");
  return trn(
    bad.length,
    "{names}: not the length the project gives, so it may not line up with the other tracks.",
    "{names}: not the length the project gives, so they may not line up with the other tracks.",
    { names }
  );
}

async function closeSong() {
  endRename(false);
  detection.cancel();
  app.current = null; // nothing to save for a song that is going away
  if (recording.busy) await recording.recorder.settle();
  recording.reset();
  await player.close();
  renderPlayer();
  steps.reset();
}

// ----- library (phone) ------------------------------------------------------------------

// An audio file (3.2) goes in as a project, its audio in it as the Original
// Track, named after the file; added again, the project it became opens.
async function addSong(file) {
  if (!file || player.busy || app.adding) return;
  if (!library) {
    if (await isAudioFile(file)) await importAudio(file);
    else await openSong(file, { source: "file" });
    return;
  }
  app.adding = true;
  renderLibrary();
  let entry;
  let fresh = false;
  try {
    notice(tr("Checking {name}…", { name: file.name }));
    const kind = await inspectFile(file);
    const from = `${file.name}|${file.size}`;
    const asProject = kind === "audio" && !app.audioAsIs;
    entry = (asProject && library.entries.find((e) => e.from === from)) || library.find(file.name, file.size);
    if (!entry) {
      const estimate = await storageEstimate();
      if (estimate && estimate.quota && estimate.quota - estimate.usage < file.size * 1.05 + 5e6) {
        throw new Error(
          tr("There is not enough space for {name} ({size}). Delete songs you no longer need, or free some space on the device.", { name: file.name, size: fmtSize(file.size) })
        );
      }
      const progress = (done, total) => notice(tr("Adding {name} to the library… {pct}%", { name: file.name, pct: Math.floor((done / total) * 100) }), "", 0, done / total);
      if (asProject) {
        const title = plainName(file.name);
        const { manifest, blob } = await audioProject(await audioCopy(file), title);
        const project = new File([blob], `${safeName(title)}.euteria`, { type: "application/zip" });
        entry = await library.add(project, "project", progress);
        entry = library.update(entry.id, { from, title });
        carrySettings(audioKey(file), manifest, project.size);
      } else entry = await library.add(file, kind, progress);
      fresh = true;
      app.persisted = await requestPersistence();
    }
  } catch (error) {
    notice((error && error.message) || String(error), "error");
    app.adding = false;
    renderLibrary();
    return;
  }
  app.adding = false;
  renderLibrary();
  await openEntry(entry, fresh);
}

async function openEntry(entry, fresh = false) {
  if (player.busy || app.adding) return;
  if (player.song && app.current && app.current.entryId === entry.id) {
    showView("player");
    return;
  }
  if (!(await confirmLeave())) return;
  let file;
  try {
    file = await library.file(entry);
    if (entry.kind === "audio" && !app.audioAsIs) {
      // An audio file added before 3.2: a project now, in its place, with
      // what this browser kept of it.
      notice(tr("Making a project of {name}…", { name: entry.title }));
      const key = entry.settingsKey || audioKey(file);
      const from = `${entry.name}|${entry.size}`;
      const title = entry.title || plainName(entry.name);
      const { manifest, blob } = await audioProject(await audioCopy(file), title);
      await library.replace(entry, blob, `${safeName(title)}.euteria`, "project");
      entry = library.update(entry.id, { from, title, settingsKey: null });
      carrySettings(key, manifest, blob.size);
      file = await library.file(entry);
    }
  } catch (error) {
    notice((error && error.message) || String(error), "error");
    renderLibrary();
    return;
  }
  const song = await openSong(file, { source: "library", entryId: entry.id });
  if (song) {
    library.update(entry.id, { title: song.fileTitle, duration: song.duration, tracks: player.shown.length, kind: song.kind, settingsKey: app.current.key, opened: Date.now() });
  } else if (fresh) {
    // A file this browser cannot read takes no space.
    try {
      await library.remove(entry.id);
    } catch (_) {}
    $("notice").textContent += ` ${tr("It was not kept in the library.")}`;
  }
  renderLibrary();
}

async function deleteEntry(entry) {
  if (player.busy || app.adding) return;
  try {
    if (app.current && app.current.entryId === entry.id) await closeSong();
    await library.remove(entry.id);
    deleteExports(app.exports.filter((e) => e.owner === `e:${entry.id}`));
    if (entry.settingsKey && !library.entries.some((e) => e.settingsKey === entry.settingsKey)) forgetSettings(entry.settingsKey);
    notice(tr("{title} deleted.", { title: entry.title }), "ok", 3000);
  } catch (error) {
    notice(tr("{title} could not be deleted. {error}", { title: entry.title, error: (error && error.message) || error }), "error");
  }
  renderLibrary();
}

async function deleteAll() {
  if (player.busy || app.adding) return;
  try {
    if (app.current && app.current.source === "library") await closeSong();
    const removed = await library.clear();
    for (const e of removed) if (e.settingsKey) forgetSettings(e.settingsKey);
    const gone = new Set(removed.map((e) => `e:${e.id}`));
    deleteExports(app.exports.filter((e) => gone.has(e.owner)));
    notice(trn(removed.length, "{n} song deleted.", "{n} songs deleted."), "ok", 3000);
  } catch (error) {
    notice(tr("The library could not be emptied. {error}", { error: (error && error.message) || error }), "error");
  }
  renderLibrary();
}

function renderLibrary() {
  if (!phone) return;
  $("lib-unsupported").hidden = !!library;
  const entries = library ? library.list() : [];
  const busy = !!player.busy || app.adding;
  const list = $("lib-list");
  list.textContent = "";
  for (const entry of entries) {
    const current = !!(player.song && app.current && app.current.entryId === entry.id);
    const bits = [];
    if (entry.duration) bits.push(fmtTime(entry.duration));
    if (entry.kind === "audio") bits.push(tr("audio file"));
    else if (entry.tracks) bits.push(trn(entry.tracks, "{n} track", "{n} tracks"));
    bits.push(fmtSize(entry.size));
    const open = h("button", { type: "button", class: "lib-open" }, h("span", { class: "title", text: entry.title }), h("span", { class: "meta", text: bits.join(" · ") }));
    open.disabled = busy;
    open.addEventListener("click", () => {
      player.unlock();
      openEntry(entry);
    });
    const del = h("button", { type: "button", class: "lib-del", "aria-label": tr("Delete {title}", { title: entry.title }), text: "✕" });
    del.disabled = busy;
    confirmTap(del, () => tr("Delete"), () => deleteEntry(entry));
    list.append(h("li", { class: `lib-item${current ? " current" : ""}` }, open, del));
  }
  $("lib-empty").hidden = !library || entries.length > 0;
  $("lib-foot").hidden = !library || entries.length === 0;
  for (const id of ["add-label", "add-project-label"]) $(id).classList.toggle("disabled", busy);
  $("add-input").disabled = busy;
  $("add-project-input").disabled = busy;
  $("new-project-phone").disabled = busy;
  $("lib-clear").disabled = busy;
  updateUsage(entries);
  updateLibraryHint();
}

let usageRound = 0;
async function updateUsage(entries) {
  if (!library) return;
  const round = ++usageRound;
  const n = entries.length;
  const text = trn(n, "{n} song · {size}", "{n} songs · {size}", { size: fmtSize(library.usage()) });
  $("lib-usage").textContent = text;
  const estimate = await storageEstimate();
  if (round !== usageRound || !estimate || !estimate.quota) return;
  $("lib-usage").textContent = tr("{text} · {size} available", { text, size: fmtSize(Math.max(0, estimate.quota - estimate.usage)) });
}

// A Home Screen app added before version 0.4.5 still runs under the status
// bar (the old "black-translucent" style), where iOS 26 draws its dark fade:
// the system reads that style only when the app is added.
function underStatusBar() {
  if (!ios || !standalone() || !window.matchMedia("(orientation: portrait)").matches) return false;
  return parseFloat(getComputedStyle(document.querySelector(".appbar")).paddingTop) > 12;
}

function updateLibraryHint() {
  let text = "";
  if (library && underStatusBar()) {
    text = tr(
      "To remove the dark band at the top of the screen, delete EUTERIA from the Home Screen and add it again from Safari (Share, then Add to Home Screen): the system reads that setting only when the app is added. The songs of this library are deleted with it: first save the projects you changed (Share project, then Save to Files), then add them again."
    );
  } else if (library && ios && !standalone()) {
    text = tr(
      "Tip: add EUTERIA to the Home Screen (Share, then Add to Home Screen) and open it from there. Safari may delete the data of websites not opened for a while, never that of Home Screen apps. The Home Screen app has a library of its own: add your songs there."
    );
  } else if (library && !ios && app.persisted === false) {
    text = tr("The browser may delete the library if the device runs short of space. Installing EUTERIA (browser menu, Install app or Add to Home screen) protects it.");
  }
  $("lib-hint").textContent = text;
  $("lib-hint").hidden = !text;
}

// ----- files and recent files (computer) --------------------------------------------------

const PICK = {
  audio: { description: () => tr("Audio files"), accept: { "audio/*": AUDIO_EXTENSIONS.map((e) => `.${e}`) }, input: `audio/*,${AUDIO_EXTENSIONS.map((e) => `.${e}`).join(",")}` },
  // An analysis shared on its own (into the song open) only where the input
  // is used (3.5.1): Chrome and Edge take in their dialog only extensions of
  // letters, digits, + and . (16 at most) and refuse the whole dialog for
  // .euteria-analysis, the projects too. It is dropped on the page there.
  project: { description: () => tr("EUTERIA projects"), accept: { "application/x-euteria": [".euteria", ".musicproj"] }, input: ".euteria,.musicproj,.euteria-analysis" },
};

// kind: "audio" (Open MP3 / audio) or "project" (Open EUTERIA project).
async function pickFile(kind) {
  player.unlock();
  const pick = PICK[kind];
  if (!("showOpenFilePicker" in window)) {
    const input = $("open-input");
    input.accept = pick.input;
    input.click();
    return;
  }
  let handle;
  try {
    [handle] = await window.showOpenFilePicker({ id: "euteria-songs", multiple: false, types: [{ description: pick.description(), accept: pick.accept }] });
  } catch (error) {
    if (error && error.name !== "AbortError") notice(tr("The file could not be opened. {error}", { error: error.message }), "error");
    return;
  }
  await openHandle(handle);
}

async function openHandle(handle) {
  if (isAnalysisFile(handle)) {
    // An analysis (3.1): into the song open.
    importAnalysis(await handle.getFile().catch(() => null));
    return;
  }
  let file;
  try {
    file = await handle.getFile();
  } catch (error) {
    notice(tr("{name} could not be read. {error}", { name: handle.name, error: (error && error.message) || error }), "error");
    return;
  }
  if (await isAudioFile(file)) {
    importAudio(file, { handle });
    return;
  }
  if (!(await confirmLeave())) return;
  const song = await openSong(file, { source: "file", handle });
  if (song) keepRecent(handle, { title: song.fileTitle, size: file.size });
}

async function openRecentItem(item) {
  player.unlock();
  if (player.busy || !(await confirmLeave())) return;
  let found;
  try {
    found = await recentFile(item);
    if (!found) return; // permission refused
  } catch (error) {
    if (error && (error.name === "NotFoundError" || error.lost)) {
      removeRecent(item.id).then(renderRecent);
      const text = error.lost
        ? tr("{name} could not be opened from the list: open it from its folder, and it is listed again.", { name: item.name })
        : tr("{name} is no longer where it was (moved, renamed or deleted). Open it again from its folder.", { name: item.name });
      notice(text, "error");
    } else notice(tr("{name} could not be opened. {error}", { name: item.name, error: (error && error.message) || error }), "error");
    return;
  }
  const { file, handle } = found;
  if (await isAudioFile(file)) {
    // An audio file opened before 3.2: a project now, which takes its place in the list.
    importAudio(file, { handle, left: true });
    return;
  }
  const song = await openSong(file, { source: "file", handle });
  if (song) keepRecent(handle, { title: song.fileTitle, size: file.size, id: item.id });
}

// ----- an audio file imported: a project (3.2) -----------------------------------------
//
// An audio file never opens as it is: Import audio file (a file dropped, one
// of the songs opened before, the installed app's Open with) makes a project
// of it at once, its audio copied in as the Original Track, so that renaming,
// moving or deleting the audio file afterwards changes nothing. On a computer
// whose browser writes files where the user chooses (Chrome, Edge), a window
// says so and its Save… opens the save dialog in the audio file's folder, with
// its name: the project is written there and opens, a project like any other;
// Cancel imports nothing. A browser that cannot (Safari, Firefox) opens it
// unsaved (Save downloads it); the phone puts it in the library (addSong()).
// What this browser kept of the audio file opened as it was (before 3.2: its
// bars, chords, settings) goes to the project, as changes still to save.

const plainName = (name) => String(name || "").replace(/\.[^.]+$/, "") || String(name || "");
// The key of what this browser kept of an audio file opened as it was.
const audioKey = (file) => `a:${file.name}:${file.size}`;

// An audio file (not a project, an analysis or anything else).
async function isAudioFile(file) {
  if (!file || isAnalysisFile(file)) return false;
  try {
    return (await inspectFile(file)) === "audio";
  } catch (_) {
    return false;
  }
}

// The audio of `file` read whole into memory: the project takes a copy.
async function audioCopy(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return new File([bytes], file.name, { type: file.type, lastModified: file.lastModified });
}

// A new project around the audio `file`, its Original Track: {manifest, blob}.
async function audioProject(file, title) {
  const member = audioMember(file);
  const state = { rate: 1, semitones: 0, cents: 0, loop: null, gridVisible: true, tracks: [] };
  const manifest = newProjectManifest({ id: newProjectId(), title, fileName: file.name, member, grid: emptyGrid(), state });
  const blob = await buildProject([
    { name: "manifest.json", data: manifestBytes(manifest) },
    { name: member, data: file },
  ]);
  return { manifest, blob };
}

// What this browser kept of an audio file opened as it was (under `key`)
// goes to its project (`size` bytes): its changes still to save there, under
// the project's name.
function carrySettings(key, manifest, size) {
  const kept = loadSettings(key);
  if (!kept) return;
  saveSettings(settingsKey({ manifest }, { size }), { ...kept, title: null });
  forgetSettings(key);
}

async function writeFile(handle, data) {
  const w = await handle.createWritable();
  try {
    await w.write(data);
    await w.close();
  } catch (error) {
    await w.abort().catch(() => {});
    throw error;
  }
}

// handle: the audio file's (the save dialog opens in its folder; the list
// of the songs opened loses it). left: the song open is already left.
async function importAudio(file, { handle = null, left = false } = {}) {
  if (!file || player.busy || app.saving || app.adding) return;
  if (app.audioAsIs) {
    if (!left && !(await confirmLeave())) return;
    const song = await openSong(file, { source: "file", handle });
    if (song && handle) keepRecent(handle, { title: song.fileTitle, size: file.size });
    return;
  }
  if (phone && library) {
    addSong(file);
    return;
  }
  if (!left && !(await confirmLeave())) return;
  const name = plainName(file.name);
  const writes = "showSaveFilePicker" in window;
  if (writes) {
    const ok = await askYes({
      title: tr("New project from {name}", { name: file.name }),
      hint: tr("EUTERIA keeps the song in a project (.euteria), with the audio inside, saved where you choose. The audio file stays as it is."),
      ok: tr("Save…"),
    });
    if (!ok) return;
  }
  // Read whole before the save dialog, which empties the file chosen there
  // (it may be this one).
  let audio;
  try {
    audio = await audioCopy(file);
  } catch (error) {
    notice(tr("{name} could not be read. {error}", { name: file.name, error: (error && error.message) || error }), "error");
    return;
  }
  if (!writes) {
    // This browser cannot write files where the user chooses: the project
    // opens unsaved, and Save downloads it.
    const { manifest, blob } = await audioProject(audio, name);
    const project = new File([blob], `${safeName(name)}.euteria`, { type: "application/zip" });
    carrySettings(audioKey(file), manifest, project.size);
    await openSong(project, { source: "file", created: true, imported: true });
    return;
  }
  let target;
  try {
    target = await window.showSaveFilePicker({
      id: "euteria-songs",
      ...(handle ? { startIn: handle } : {}),
      suggestedName: `${safeName(name)}.euteria`,
      types: [{ description: tr("EUTERIA project"), accept: { "application/x-euteria": [".euteria"] } }],
    });
  } catch (error) {
    if (!error || error.name !== "AbortError") notice(tr("The project could not be saved. {error}", { error: (error && error.message) || error }), "error");
    return;
  }
  if (handle) {
    let same = false;
    try {
      same = await target.isSameEntry(handle);
    } catch (_) {}
    if (same) {
      // The audio file itself: back as it was.
      try {
        await writeFile(target, audio);
      } catch (_) {}
      notice(tr("That is the audio file itself: choose another name for the project."), "error", 0);
      return;
    }
  }
  notice(tr("Saving {name}…", { name: target.name }));
  let saved;
  let manifest;
  try {
    const made = await audioProject(audio, plainName(target.name));
    manifest = made.manifest;
    await writeFile(target, made.blob);
    saved = await target.getFile();
    await checkSaved(saved, manifest.project_id);
  } catch (error) {
    notice(tr("The project could not be saved. {error}", { error: (error && error.message) || error }), "error", 0);
    return;
  }
  carrySettings(audioKey(file), manifest, saved.size);
  const song = await openSong(saved, { source: "file", handle: target, imported: true });
  // The audio file leaves the list of the songs opened: the project takes its place.
  if (song) keepRecent(target, { title: song.fileTitle, size: saved.size, replaces: handle });
}

// The list of the songs opened brought up to date in the background: what the
// user asked for never waits on it (an operation on it gives up after a few
// seconds, src/recent.js). id: the entry to put it in; else replaces: the
// handle of the file whose entry it takes (an audio file imported, a project
// renamed in two steps).
function keepRecent(handle, { title, size, id = null, replaces = null }) {
  (async () => {
    const entry = id || (replaces ? await recentId(replaces) : null);
    await addRecent(handle, { title, size, id: entry });
    renderRecent();
  })().catch(() => {});
}

function recentMeta(item) {
  const plain = item.name.replace(/\.[^.]+$/, "");
  return plain === item.title ? fmtSize(item.size) : `${item.name} · ${fmtSize(item.size)}`;
}

async function renderRecent() {
  if (phone) return;
  if (!recentSupported()) {
    $("recent-list").textContent = "";
    $("recent-empty").textContent = tr("This browser cannot keep the list of the songs opened: open them again from their folder.");
    $("recent-empty").hidden = false;
    return;
  }
  const items = await listRecent();
  const list = $("recent-list");
  list.textContent = "";
  for (const item of items) {
    const open = h("button", { type: "button", class: "open-it" }, h("span", { class: "title", text: item.title || item.name }), h("span", { class: "meta", text: recentMeta(item) }));
    open.addEventListener("click", () => openRecentItem(item));
    const forget = h("button", { type: "button", class: "forget", "aria-label": tr("Remove {name} from the list", { name: item.name }), title: tr("Remove from the list"), text: "✕" });
    forget.addEventListener("click", async () => {
      await removeRecent(item.id);
      renderRecent();
    });
    list.append(h("li", { class: "recent-item" }, open, forget));
  }
  $("recent-empty").textContent = tr("The songs you open are listed here, to open them again with one click.");
  $("recent-empty").hidden = items.length > 0;
  // The list did not answer (src/recent.js): said, with what may hold it up.
  const trouble = recentTrouble();
  $("recent-trouble").textContent = trouble ? tr("The list of the songs opened is not answering: close the other tabs and windows of EUTERIA (the installed app too), then come back here.") : "";
  $("recent-trouble").hidden = !trouble;
}

// ----- drag and drop, files opened with the installed app ----------------------------------

function wireDrop() {
  let depth = 0;
  const hasFiles = (e) => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  const overlay = (on) => ($("drop").hidden = !on);
  window.addEventListener("dragenter", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth++;
    overlay(true);
  });
  window.addEventListener("dragleave", (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) overlay(false);
  });
  window.addEventListener("dragover", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  });
  window.addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    overlay(false);
    const item = [...e.dataTransfer.items].find((i) => i.kind === "file");
    // The handle must be asked for during the drop event itself.
    const handle = !phone && item && item.getAsFileSystemHandle ? item.getAsFileSystemHandle().catch(() => null) : Promise.resolve(null);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    player.unlock();
    if (phone) addSong(file);
    else openDropped(file, handle);
  });
}

async function openDropped(file, handlePromise) {
  if (isAnalysisFile(file)) {
    importAnalysis(file); // an analysis (3.1): into the song open
    return;
  }
  let handle = await handlePromise;
  if (handle && handle.kind !== "file") handle = null;
  if (await isAudioFile(file)) {
    importAudio(file, { handle });
    return;
  }
  if (!(await confirmLeave())) return;
  const song = await openSong(file, { source: "file", handle });
  if (song && handle) keepRecent(handle, { title: song.fileTitle, size: file.size });
}

function wireLaunchQueue() {
  if (!("launchQueue" in window) || !window.launchQueue) return;
  window.launchQueue.setConsumer(async (params) => {
    const handle = params && params.files && params.files[0];
    if (!handle || handle.kind !== "file") return;
    if (phone) addSong(await handle.getFile());
    else openHandle(handle);
  });
}

// ----- the player -------------------------------------------------------------------------

function buildControls() {
  const f = app.fields;
  f.tempo = numberField({ label: tr("Tempo"), min: 50, max: 200, step: 5, unit: "%", onChange: (v) => player.setRate(v / 100) });
  if (!phone) {
    f.tempoSlider = h("input", { type: "range", min: "50", max: "200", step: "1", value: "100", "aria-label": tr("Tempo") });
    f.tempoSlider.addEventListener("input", () => player.setRate(+f.tempoSlider.value / 100));
    f.tempoSlider.addEventListener("dblclick", () => player.setRate(1));
    $("tempo-box").append(f.tempoSlider);
  }
  $("tempo-box").append(f.tempo.el);
  f.key = keyField({ label: tr("Key"), min: KEY_RANGE[0], max: KEY_RANGE[1], onChange: (v) => player.setSemitones(v) });
  // Transpose chords (3.5.0): one step to undo, kept with the song.
  $("key-chords").addEventListener("change", (e) => {
    if (!player.song) return;
    app.chordsKey = !!e.target.checked;
    editor.commitInput();
    settingsChanged();
    scheduleUi();
  });
  $("key-box").append(f.key.el);
  // The fine tuning (2.18): ◀ ▶ either side of the tuner's scale, the cents beside it.
  f.tuning = tunerField({ label: tr("Tuning"), min: CENTS_RANGE[0], max: CENTS_RANGE[1], onChange: (v) => player.setCents(v) });
  $("tuning-box").append(f.tuning.el);
  // The cards of the tracks, dragged by their grip to another place; the
  // bar at the top of the screen stays in view.
  sortable(phone ? $("tracks") : $("tl-rows"), {
    grip: ".grip",
    onMove: moveTrack,
    top: () => Math.max(0, document.querySelector(".appbar").getBoundingClientRect().bottom),
  });
  app.timeline = new Timeline($("timeline"), {
    compact: phone,
    varsOn: $("tl-wrap"),
    onSeek: (t) => {
      app.scrub = null;
      player.seek(t);
    },
    // A finger dragging the playhead: paused, it moves at once; playing,
    // the song jumps there when the finger lifts.
    onScrub: (t) => {
      if (player.playing) app.scrub = t;
      else player.seek(t);
      scheduleUi();
    },
    onLoop: (lp) => player.setLoop({ on: true, start: lp.start, end: lp.end }),
    onView: settingsChanged,
    onChange: updateZoom,
    onSelect: (sel, info) => {
      editor.onSelect(sel, info);
      // With the loop on, the sections selected (their lane) are looped.
      if (info && info.done && info.lane === "sections" && !info.cancelled && player.loop.on) loopBars(sel.lo, sel.hi);
    },
    onSectionMenu: openSectionMenu,
    // A stretch chosen on the bar numbers: with the loop on, the loop goes
    // there at once; else Loop loops it.
    onRange: (r) => {
      app.rangePick = ++app.picks;
      if (player.loop.on) player.setLoop({ on: true, start: r.start, end: r.end });
      scheduleUi();
    },
    // A bar tapped while Bars and Chords is closed: it opens on that bar.
    onBarTap: (i, info) => {
      if (editor.locked) notice(tr("Bars and Chords opens when the tempo detection ends."), "", 4000);
      else editor.openAt(i, info);
    },
    onClipSelect: clipsSelected,
    onClips: (key, clips) => setTrackClips(key, scaleClips(clips, player.context.sampleRate, true)),
  });
  detection = new TempoDetection({
    app,
    player,
    phone,
    notice,
    refreshPage: scheduleUi,
    apply: applyDetection,
    finished: detectionFinished,
  });
  $("find-bpm").addEventListener("click", findTempo);
  $("find-chords").addEventListener("click", findChords);
  wireMetronome();
  wireTrainer();
  separation = new SeparationFlow({
    app,
    player,
    phone,
    notice,
    practiceState,
    refreshPage: scheduleUi,
    waitTempo: () => detection.idle(),
    takes: (file) => recording.forNewProject(file),
    openFile: async (file, handle) => {
      const song = await openSong(file, { source: "file", handle, separated: true });
      if (song) keepRecent(handle, { title: song.fileTitle, size: file.size });
      return song;
    },
  });
  sectionMenu = new SectionMenu({ phone, onPick: pickSection });
  editor = new Editor({
    app,
    player,
    phone,
    timeline: app.timeline,
    changed: settingsChanged,
    refreshPage: scheduleUi,
    locked: () => detection.running,
    notice,
    step: stepBack,
    barsSelected: () => {
      app.barsPick = ++app.picks;
      if (app.timeline.clipSel.length) app.timeline.setClipSelection([]);
    },
    // The stretch chosen in the Bars lane, when it came after the bars
    // selected (3.5.0: what the corrections by hand act on).
    barRange: () => (app.timeline.range && app.rangePick > app.barsPick ? { ...app.timeline.range } : null),
    showTools: showBarTools,
  });
  // The community (3.3): searched and published in its window; the analysis
  // goes in and out as Share analysis and the Open of an analysis have it.
  community = new CommunityFlow({
    app,
    player,
    notice,
    paste: pasteAnalysis,
    analysisData,
    details: songDetails,
    askYes,
    countEvent,
    refreshPage: scheduleUi,
  });
  community.wire();
  recording = new RecordingFlow({
    app,
    player,
    phone,
    notice,
    refreshPage: scheduleUi,
    takesChanged,
    liveRow: { color: WAVE_COLORS.take, height: phone ? LIVE_LANE : TAKE_ROW },
  });
  // A take being recorded that needs memory takes back that of the takes
  // kept for undo, with the steps that needed them.
  recording.recorder.onroom = (bytes) => {
    const enough = Math.max(0, player.stashBytes - bytes);
    steps.forget(() => player.stashBytes <= enough);
  };
  if (phone) {
    // The transport joins the app bar: one banner at the top, always in view;
    // the tabs of the song's tools go under it, and their panels into the
    // player, where the one open comes up from the bottom of the screen.
    document.querySelector(".appbar").append($("transport"));
    $("transport").append($("ribbon-tabs"));
    $("player-view").append($("ribbon"));
  } else {
    // On a computer the tracks are the rows of the timeline; at the top of the
    // column of the tracks, beside the bars and the time scale, All stems and
    // Original only (after the eye, there while the bars and chords are hidden).
    $("ruler-eye").after($("quick"));
    $("tl-hint").before($("tracks-note"));
  }
}

// The names of the fields above, in the language in use.
function relabelControls() {
  const f = app.fields;
  f.tempo.relabel(tr("Tempo"));
  if (f.tempoSlider) f.tempoSlider.setAttribute("aria-label", tr("Tempo"));
  f.key.relabel(tr("Key"));
  f.tuning.relabel(tr("Tuning"));
}

function updateZoom() {
  const t = app.timeline;
  $("zoom-level").textContent = `${Math.round(t.zoom * 100)}%`;
  $("zoom-out").disabled = !player.song || t.zoom <= 1.0001;
  $("zoom-in").disabled = !player.song || t.zoom >= t.zoomMax - 0.0001;
  $("zoom-level").disabled = !player.song;
}

// The audio of every track, shown or only a source (2.23), for the clips that
// play another track's: key -> {peaks, length (seconds)}.
function audioSources() {
  const sr = player.context ? player.context.sampleRate : 48000;
  return new Map(player.tracks.map((t) => [t.key, { peaks: t.peaks, length: t.length / sr }]));
}

function waveRows() {
  const sr = player.context ? player.context.sampleRate : 48000;
  // Its length and its clips in seconds (src/clips.js).
  const cuts = (t) => ({ length: t.length / sr, clips: scaleClips(t.clips, 1 / sr) });
  if (phone) {
    const shown = player.shown;
    const t = shown.find((x) => x.peaks) || shown[0];
    return t ? [{ key: t.key, color: WAVE_COLORS.original, peaks: t.peaks, on: true, offset: t.start / sr, ...cuts(t) }] : [];
  }
  let stem = 0;
  return player.shown.map((t) => ({
    key: t.key,
    color: t.take ? WAVE_COLORS.take : STEM_NAMES.includes(t.key) ? WAVE_COLORS.stems[stem++ % 2] : WAVE_COLORS.original,
    peaks: t.peaks,
    on: t.on,
    offset: t.take ? t.start / sr : 0,
    height: t.take ? TAKE_ROW : null,
    ...cuts(t),
  }));
}

// ----- the clips of the tracks (a computer) -----------------------------------------
//
// Selected in the strip at the top of their tracks (app/timeline.js), which
// moves, trims and fades them. C, or the scissors of Clips (beside the
// overview, at the top of the column of the tracks), cuts
// the clips selected at the playhead (the part after it selected, to cut it
// again further on); X, Delete or Backspace, or ✕, takes them out of their
// tracks (silent there); Escape lets them go. Clips selected and bars
// selected (for their chords) never go together. Ctrl+C (⌘C) copies them,
// Ctrl+V (⌘V) pastes them at the playhead, in this song or another, as
// takes: copyClips(), pasteClips().

// The clips of track `key` changed (the timeline, a cut): the track takes
// them, and its row shows them as the track has them.
function setTrackClips(key, clips) {
  const t = player.track(key);
  if (!t) return;
  player.setClips(key, clips);
  app.timeline.setRowClips(key, scaleClips(t.clips, 1 / player.context.sampleRate));
  // A track deleted that stayed only for clips of others (2.23) leaves once
  // none of them plays its audio.
  if (recording.dropIdle()) takesChanged();
  scheduleUi();
}

// The clips selected: the bars no longer.
function clipsSelected(list) {
  if (list.length && editor.sel) editor.select(null);
  scheduleUi();
}

function cutClips() {
  const sel = app.timeline.clipSelection;
  if (!player.song || !sel.length) {
    notice(tr("Select a clip first: click its block in the strip at the top of its track."), "", 4000);
    return;
  }
  const sr = player.context.sampleRate;
  const now = [];
  let done = 0;
  for (const key of new Set(sel.map((s) => s.key))) {
    const t = player.track(key);
    if (!t) continue;
    let clips = clipsOf(t.clips, t.length);
    const pos = Math.round(player.position * sr) - t.start;
    // The highest first: a cut puts a clip after the one it cuts.
    const mine = sel.filter((s) => s.key === key).map((s) => s.i).sort((a, b) => b - a);
    const keep = [];
    for (const i of mine) {
      // Cut where it plays (clips may overlap: each selected there is cut).
      const out = cutClip(clips, i, pos, player.minClip);
      if (!out) {
        keep.push(i);
        continue;
      }
      clips = out.clips;
      for (let k = 0; k < keep.length; k++) keep[k] += 1;
      keep.push(out.index);
      done++;
    }
    setTrackClips(key, clips);
    for (const i of keep) now.push({ key, i });
  }
  if (!done) {
    notice(tr("The playhead is not on a clip selected: put it where the clip is to be cut."), "", 5000);
    return;
  }
  // The parts after the playhead stay selected.
  const pos = (s) => {
    const t = player.track(s.key);
    const c = clipsOf(t.clips, t.length)[s.i];
    return c ? (t.start + c.at) / sr : -1;
  };
  app.timeline.setClipSelection(now.filter((s) => pos(s) >= player.position - 1.5 / sr));
  scheduleUi();
}

function deleteClips() {
  const sel = app.timeline.clipSelection;
  if (!player.song || !sel.length) return;
  for (const key of new Set(sel.map((s) => s.key))) {
    const t = player.track(key);
    if (t) setTrackClips(key, removeClips(clipsOf(t.clips, t.length), sel.filter((s) => s.key === key).map((s) => s.i)));
  }
  app.timeline.setClipSelection([]);
  scheduleUi();
}

// Copy: the clips selected, as they sound (their fades in them), into the
// page's clipboard, which stays while other songs are opened: one piece of
// audio by track, each where it was against the others.
async function copyClips() {
  const sel = app.timeline.clipSelection;
  const song = player.song;
  if (!song || !sel.length) {
    notice(tr("Select a clip first: click its block in the strip at the top of its track."), "", 4000);
    return;
  }
  if (app.copying || player.busy) return;
  app.copying = true;
  scheduleUi();
  try {
    const pieces = [];
    for (const t of player.tracks) {
      const mine = sel.filter((s) => s.key === t.key).map((s) => s.i);
      if (!mine.length) continue;
      const piece = await player.copyClips(t.key, mine);
      if (player.song !== song) return;
      if (!piece) continue;
      // Named after the track and the song, unless pasted already (its name
      // says where it comes from).
      const title = t.take && t.take.pastedFrom && !t.name ? t.title : `${trackName(t)} (${song.title})`;
      pieces.push({ ...piece, title, bus: t.bus, gain: t.gain });
    }
    if (!pieces.length) return;
    const first = Math.min(...pieces.map((p) => p.start));
    const end = Math.max(...pieces.map((p) => p.start + p.length));
    app.clipboard = {
      song: song.title,
      seconds: (end - first) / player.context.sampleRate,
      tracks: pieces.map(({ start, ...p }) => ({ ...p, offset: start - first })),
    };
    const keys = MAC ? "⌘V" : "Ctrl+V";
    notice(tr("Copied {time} of {what}. Put the playhead where it goes, in this song or another, and paste it ({keys}).", { what: clipboardName(), time: fmtTime(app.clipboard.seconds, true), keys }), "ok", 7000);
  } finally {
    app.copying = false;
    scheduleUi();
  }
}

// Paste: what Copy took, at the playhead, as takes of the song open (each
// with its own audio: Sync, ✕ and Undo as for a take recorded), selected to
// be moved at once.
function pasteClips() {
  const clip = app.clipboard;
  if (!clip || !player.song || player.busy || recording.busy || app.saving) return;
  const keys = recording.paste(clip, Math.round(player.position * player.context.sampleRate));
  if (!keys) return;
  const list = keys.filter((key) => player.track(key)).map((key) => ({ key, i: 0 }));
  app.timeline.setClipSelection(list);
  clipsSelected(list);
  notice(tr("Pasted at {time}: {what}.", { time: fmtTime(player.position, true), what: clipboardName() }), "ok", 4000);
}

// What the clipboard holds, in words: its track, or how many and whence.
function clipboardName() {
  const clip = app.clipboard;
  if (!clip) return "";
  return clip.tracks.length === 1 ? clip.tracks[0].title : tr("{n} tracks from {song}", { n: clip.tracks.length, song: clip.song });
}

// Cut, Copy and Paste of the bars (the tab Bars and chords; 3.20.0), with
// their keys on a computer.
function labelBarTools() {
  if (phone) return; // the texts of the page, without keys
  const mod = MAC ? "⌘" : "Ctrl+";
  setAttr($("chord-cut"), "title", tr("Cut the chords, the sections and the notes of the selected bars ({keys})", { keys: `${mod}X` }));
  setAttr($("chord-copy"), "title", tr("Copy the chords, the sections and the notes of the selected bars ({keys})", { keys: `${mod}C` }));
  setAttr($("chord-paste"), "title", tr("Paste the chords, the sections and the notes copied ({keys})", { keys: `${mod}V` }));
}

// The tools of the clips (the tab Tracks), with their keys.
function labelClipTools() {
  const copy = $("clip-copy");
  setAttr(copy, "title", tr("Copy the clips selected ({keys})", { keys: MAC ? "⌘C" : "Ctrl+C" }));
  $("clip-copy-key").textContent = MAC ? "⌘C" : "Ctrl+C";
  $("clip-paste-key").textContent = MAC ? "⌘V" : "Ctrl+V";
}

// Python's toggle_loop(): a loop switched on appears where the user is
// looking. Here it starts at the bar being played if the playhead is in
// view, else in the middle of the view; it lasts 16 seconds, or as long as
// the loop it replaces, in whole bars when the song has a grid.
function loopInView() {
  const d = player.song.duration;
  const [v0, v1] = app.timeline.visibleRange();
  const span = Math.max(0.5, v1 - v0);
  let { start, end } = player.loop;
  const valid = end - start >= MIN_LOOP;
  if (valid && start >= v0 - 1e-6 && end <= v1 + 1e-6) return { start, end };
  let width = clamp(valid ? end - start : DEFAULT_LOOP_SECONDS, 0.5, Math.max(0.5, span * 0.5));
  const p = player.position;
  start = p >= v0 && p <= v1 ? p : (v0 + v1) / 2 - width / 2;
  start = clamp(start, 0, Math.max(0, d - width));
  const bars = app.grid.bars;
  if (bars.length > 1) {
    const barLen = (bars[bars.length - 1] - bars[0]) / (bars.length - 1);
    let i = 0;
    while (i + 1 < bars.length && bars[i + 1] <= start + 1e-6) i++;
    const n = Math.max(1, Math.round(width / barLen));
    const j = Math.min(bars.length - 1, i + n);
    return { start: bars[i], end: j > i ? bars[j] : Math.min(d, bars[i] + barLen) };
  }
  return { start, end: Math.min(d, start + width) };
}

// Loop: on the bars selected (a section, bars of the chords: 2.20) or the
// stretch chosen on the bar numbers, whichever was chosen last, if it is in
// view (or the loop of before); else as loopInView() says.
function toggleLoop() {
  if (!player.song) return;
  if (player.loop.on) {
    player.setLoop({ ...player.loop, on: false });
    return;
  }
  const [v0, v1] = app.timeline.visibleRange();
  const sel = editor && editor.on ? editor.sel : null;
  const bars = app.grid.bars;
  if (sel && bars.length && app.barsPick > app.rangePick) {
    const a = bars[Math.min(sel.lo, bars.length - 1)];
    const b = sel.hi + 1 < bars.length ? bars[sel.hi + 1] : player.song.duration;
    if (b > v0 && a < v1) {
      loopBars(sel.lo, sel.hi);
      return;
    }
  }
  const r = app.timeline.range;
  const chosen = r && r.end - r.start >= MIN_LOOP && r.end > v0 && r.start < v1;
  player.setLoop({ on: true, ...(chosen ? { start: r.start, end: r.end } : loopInView()) });
}

// Set start moves the start of the loop to the playhead; Set end moves its
// end there and switches the loop on: start, then end, and the loop plays.
function setLoopStartHere() {
  if (player.song) player.setLoopStart(player.position);
}

function setLoopEndHere() {
  if (!player.song) return;
  player.setLoopEnd(player.position);
  if (!player.loop.on) player.setLoop({ ...player.loop, on: true });
}

// After a jump made with a button or a key, the timeline shows the playhead.
function revealPlayhead() {
  if (player.song) app.timeline.reveal(player.position);
}

// The name a track shows: the one given to it (2.15), else its own (a stem's
// in the language in use; a take's as it is).
function trackName(t) {
  return t.name || tr(t.title);
}

// A double-click, or a double tap, on a track's name: two clicks this close.
const RENAME_CLICKS_MS = 400;

function trackRow(t) {
  const key = t.key;
  const title = trackName(t);
  const toggle = h(
    "button",
    { type: "button", class: "toggle", "aria-pressed": "false" },
    h("span", { class: "dot", "aria-hidden": "true" }),
    h("span", { class: "name", text: title })
  );
  // A take's name may be long (a take pasted: the song's too); beside ✕, in
  // a narrow window, so may a stem's: whole in the tip, with how to rename it
  // on a computer.
  if (!phone) toggle.title = tr("{title}: click to switch it on or off, double-click to rename it", { title });
  else if (t.take || deletable(t)) toggle.title = title;
  // A click switches the track on or off; a second one straight after (a
  // double-click, a double tap) switches it back and opens its name to be
  // changed (2.15). F2 too, on a computer.
  let lastClick = 0;
  toggle.addEventListener("click", (e) => {
    const track = player.track(key);
    if (track) player.setTrackOn(key, !track.on);
    if (!e.detail) return; // from the keyboard
    const at = performance.now();
    if (at - lastClick < RENAME_CLICKS_MS) {
      lastClick = 0;
      renameTrack(key);
    } else lastClick = at;
  });
  toggle.addEventListener("keydown", (e) => {
    if (e.key !== "F2") return;
    e.preventDefault();
    renameTrack(key);
  });
  const volume = numberField({ label: tr("{title} volume", { title }), min: 0, max: 200, step: 5, unit: "%", onChange: (v) => player.setTrackGain(key, sliderToGain(v)) });
  // The grip: dragged, or the arrow keys on it, to put the track elsewhere.
  const grip = h(
    "button",
    { type: "button", class: "grip", title: tr("Drag to move the track (or ↑ ↓)"), "aria-label": tr("Move {title}: drag it, or press the up or down arrow", { title }) },
    icon("grip")
  );
  const parts = [grip, toggle];
  let slider = null;
  let del = null;
  let sync = null;
  if (t.take || deletable(t)) {
    // ✕ deletes a take, a stem or the Original Track (Undo brings it back);
    // Sync moves a take in time. On the phone ✕ comes between the grip and
    // the name, on a computer after the name.
    del = h("button", { type: "button", class: "take-del", title: tr("Delete {title}", { title }), "aria-label": tr("Delete {title}", { title }), text: "✕" });
    del.addEventListener("click", () => (t.take ? recording.deleteTake(key) : deleteTrack(key)));
    if (phone) parts.splice(1, 0, del);
    else parts.push(del);
  }
  if (!phone) {
    slider = h("input", { type: "range", min: "0", max: "200", step: "1", "aria-label": tr("{title} volume", { title }) });
    slider.addEventListener("input", () => player.setTrackGain(key, sliderToGain(+slider.value)));
    slider.addEventListener("dblclick", () => player.setTrackGain(key, 1));
    parts.push(slider);
  }
  parts.push(volume.el);
  if (t.take) {
    sync = numberField({
      label: tr("{title} sync", { title }),
      min: -1000,
      max: 1000,
      step: 5,
      unit: "ms",
      inputMode: "text",
      format: fmtSigned,
      className: "sync",
      onChange: (v) => recording.setSync(key, v),
    });
    sync.el.title = tr("Sync: moves the take earlier (−) or later (+), in milliseconds, to put it in time with the song. The next takes from the same input get the same Sync.");
    parts.push(h("div", { class: "sync-row" }, h("span", { class: "mini-label", text: "Sync" }), sync.el));
  }
  return { key, el: h("div", { class: `track${t.take ? " take" : del ? " has-del" : ""}` }, ...parts), grip, toggle, volume, slider, del, sync };
}

// A track dragged to another place (or moved with the arrow keys on its
// grip): the cards and the rows of the timeline are drawn again in the new
// order, kept with the song's settings and written in its file by Save.
function moveTrack(from, to, byKey) {
  // From the rows (the tracks shown) to the list of every track.
  const shown = player.shown;
  const t = shown[from];
  const there = shown[Math.max(0, Math.min(shown.length - 1, to))];
  if (!t || !there || !player.moveTrack(t.key, player.tracks.indexOf(there))) return;
  renderPlayer(app.timeline.getView());
  if (byKey) {
    const row = app.rows.find((r) => r.key === t.key);
    if (row) row.grip.focus();
  }
}

// ----- the names of the tracks (2.15) ------------------------------------------------
//
// A track's name, double-clicked (a double tap on the phone, F2 on a
// computer), becomes a field in its place: Return or a click elsewhere keeps
// the name typed, Escape leaves it as it was, and an empty one gives the
// track its own name back. The names are kept with the song (Undo, Save).

function renameTrack(key) {
  const row = app.rows.find((r) => r.key === key);
  const t = player.track(key);
  if (!row || !t || row.renaming || player.busy) return;
  const { toggle } = row;
  const input = h("input", {
    type: "text",
    class: "track-rename",
    maxlength: String(TRACK_NAME_MAX),
    spellcheck: "false",
    autocomplete: "off",
    "aria-label": tr("Name of {title} (empty: its own name back)", { title: tr(t.title) }),
  });
  input.value = trackName(t);
  input.placeholder = tr(t.title);
  // In the toggle's place, in the row's grid or in line.
  const style = getComputedStyle(toggle);
  input.style.gridColumn = style.gridColumn;
  input.style.gridRow = style.gridRow;
  toggle.after(input);
  toggle.hidden = true;
  row.renaming = true;
  let done = false;
  const finish = (keep) => {
    if (done) return;
    done = true;
    row.renaming = false;
    const typed = trackNameOf(input.value);
    input.remove();
    toggle.hidden = false;
    if (keep) setTrackName(key, typed);
    const again = app.rows.find((r) => r.key === key);
    if (again && document.activeElement === document.body) again.toggle.focus();
  };
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    finish(e.key === "Enter");
  });
  input.addEventListener("blur", () => finish(true));
  input.focus();
  input.select();
}

// The name given to a track (null, or its own: its own again).
function setTrackName(key, name) {
  const t = player.track(key);
  if (!t) return;
  const value = name && name !== tr(t.title) && name !== t.title ? name : null;
  if ((t.name || null) === value) return;
  player.setTrackName(key, value);
  renderPlayer(app.timeline.getView());
  rememberSettings();
  scheduleUi();
}

// ----- the stems and the Original Track, deleted with ✕ (2.13) -------------------------------
//
// To tidy a project and make its file smaller: a stem, or the Original Track
// of a song that has stems, leaves the song with its ✕ (Undo brings it back;
// one of them always stays), and the next Save takes its audio out of the
// file. Should an undo bring it back after that Save, its audio (read from
// the file before the Save changed it) goes back in at the next Save.

// The files of the stems and the Original Track that the project has.
function baseFilesOf(song) {
  const files = new Map();
  if (isAudioSong(song)) return files; // the audio file is the song
  const audio = song.manifest.audio || {};
  const info = audio.tracks || {};
  for (const t of player.tracks) {
    if (t.take) continue;
    const member = t.key === "original" ? audio.original_member : (audio.stems || {})[t.key];
    if (member) files.set(t.key, { member, info: info[member] || null, crc: null, inFile: true, data: null });
  }
  return files;
}

// A stem, or the Original Track, that ✕ may delete: one of the project's
// files, and not the last of them in the song.
function deletable(t) {
  return !t.take && app.baseFiles.has(t.key) && player.shown.filter((x) => !x.take).length > 1;
}

// Stems or the Original Track deleted, or brought back, since the file
// (what a Save changes in it).
function baseChanged() {
  for (const [key, f] of app.baseFiles) if (f.inFile !== !!player.track(key)) return true;
  return false;
}

// Those of them in the song now; deleted or brought back since the last
// Save (in the file, or a copy downloaded: changes to save).
const baseNow = () => new Set([...app.baseFiles.keys()].filter((key) => player.track(key)));
function baseDirty() {
  for (const key of app.baseFiles.keys()) if (app.baseKept.has(key) !== !!player.track(key)) return true;
  return false;
}

// The files to take out of the project, and those to put back in it
// ([{name, data, crc}]; null if the audio of one is not at hand).
function baseDrop() {
  return [...app.baseFiles].filter(([key, f]) => f.inFile && !player.track(key)).map(([, f]) => f.member);
}

function baseAdd() {
  const out = [];
  for (const [key, f] of app.baseFiles) {
    if (f.inFile || !player.track(key)) continue;
    if (!f.data) return null;
    out.push({ name: f.member, data: f.data, crc: f.crc });
  }
  return out;
}

// The project's manifest with the stems and the Original Track of the song
// (src/manifest.js withBaseTracks()).
const withBase = (manifest) => withBaseTracks(manifest, app.baseFiles, new Set(player.tracks.map((t) => t.key)));

// Before a Save changes the file: the audio of the tracks deleted that an
// undo can still bring back, read from it.
async function keepBaseAudio(zip) {
  for (const [key, f] of app.baseFiles) {
    if (!f.inFile || player.track(key) || !player.stash.has(key) || f.data) continue;
    const entry = zip.directory.entries.find((e) => e.name === f.member);
    f.data = await zip.bytes(f.member);
    f.crc = entry ? entry.crc : null;
  }
}

// Saved in the song's file: it has the tracks of the song now.
function baseSaved() {
  for (const [key, f] of app.baseFiles) {
    f.inFile = !!player.track(key);
    if (f.inFile) f.data = null;
  }
  app.baseKept = baseNow();
}

// The tracks of the song changed (a take recorded, pasted or deleted, a stem
// or the Original Track deleted, an undo): the rows and the cards again, the
// settings kept, a step of History.
function takesChanged() {
  renderPlayer(app.timeline.getView());
  rememberSettings();
  steps.note();
}

// ✕ on a stem or on the Original Track. The Original Track on alone: the
// stems on in its place, so that the song still plays.
function deleteTrack(key) {
  const t = player.track(key);
  if (!t || !deletable(t) || player.busy || recording.busy) return;
  const alone = key === "original" && t.on && !player.shown.some((x) => x !== t && !x.take && x.on);
  if (!recording.stash(key)) return;
  recording.dropIdle();
  if (alone) player.allStems();
  takesChanged();
  if (t.sourceOnly) notice(tr("{track} deleted: its audio stays in the song for the clips moved from it to other tracks.", { track: trackName(t) }), "ok", 6000);
  else notice(tr("{track} deleted: Save takes it out of the file.", { track: trackName(t) }), "ok", 4000);
}

// "Don't save": the stems and the Original Track as the file has them.
async function revertBase() {
  for (const [key, f] of app.baseFiles) {
    if (f.inFile && !player.track(key) && player.stash.has(key)) await player.unstashTrack(key);
    else if (!f.inFile && player.track(key)) recording.stash(key, true);
  }
}

function showSongMeta() {
  const song = player.song;
  const n = player.shown.length;
  $("song-meta").textContent = song ? `${song.kind === "audio" ? tr("Audio file") : trn(n, "{n} track", "{n} tracks")} · ${fmtTime(song.duration)}` : "";
}

function renderPlayer(view = null) {
  const song = player.song;
  const box = phone ? $("tracks") : $("tl-rows");
  box.textContent = "";
  app.rows = [];
  renderExports(); // the exports of this song
  showTitle();
  if (!song) {
    $("song-meta").textContent = "";
    app.timeline.setSong({ duration: 0, sampleRate: 48000, rows: [], grid: emptyGrid() });
    updateZoom();
    scheduleUi();
    return;
  }
  showSongMeta();
  for (const t of player.shown) {
    const row = trackRow(t);
    app.rows.push(row);
    box.append(row.el);
  }
  $("quick").hidden = !player.hasStems;
  $("original-only").hidden = !player.track("original"); // deleted (✕)
  $("tracks-note").hidden = player.anyStems;
  // The grid goes on to the song's end when a take made it longer, and back
  // when it is shorter again (not when it opens: its grid is its own).
  if (app.gridFit && app.gridFit.song === song && app.gridFit.duration !== song.duration) app.grid = extendGrid(app.grid, song.duration);
  app.gridFit = { song, duration: song.duration };
  app.shownDuration = song.duration;
  app.timeline.setSong({ duration: song.duration, sampleRate: song.sampleRate, rows: waveRows(), sources: audioSources(), grid: app.grid, gridVisible: app.gridVisible, view });
  app.timeline.setLoop(player.loop);
  app.timeline.setPosition(player.position, player.playing);
  if (recording) recording.drawLive(); // a take being recorded: its card again beside its row
  updateZoom();
  updateUi();
  if (phone && !player.shown.some((t) => t.peaks) && player.shown.some((t) => !t.take)) drawAnotherWave();
}

// The phone draws the Original Track's waveform; with that deleted (✕), the
// first stem left in its place, drawn once its samples are back from the
// audio thread (a moment).
async function drawAnotherWave() {
  const song = player.song;
  if ((await player.drawFirstTrack()) && player.song === song) renderPlayer(app.timeline.getView());
}

// ----- export -------------------------------------------------------------------------------

async function exportMp3() {
  if (!player.song || player.busy) return;
  setExportStatus(tr("Measuring the level…"));
  try {
    const r = await player.exportMp3((p) => {
      const pct = Math.round(p.fraction * 100);
      setExportStatus(p.phase === "measure" ? tr("Measuring the level… {pct}%", { pct }) : tr("Encoding… {pct}%", { pct }));
    });
    for (const e of songExports()) e.selected = false; // the new one is the selection
    const owner = app.current ? app.current.owner : null;
    app.exports.unshift({ id: Date.now(), owner, file: r.file, url: URL.createObjectURL(r.file), name: r.name, seconds: r.seconds, tempo: r.tempo, key: r.key, cents: r.cents, selected: true });
    while (app.exports.length > MAX_EXPORTS) URL.revokeObjectURL(app.exports.pop().url);
    setExportStatus(() => {
      const lowered = r.reductionDb >= 0.1 ? ` · ${tr("lowered {db} dB to avoid clipping", { db: r.reductionDb.toFixed(1) })}` : "";
      const full = r.fullOn ? ` · ${tr("Original Track not included")}` : "";
      return `${tr("Ready: {name}", { name: r.name })}\n${fmtTime(r.seconds)} · ${fmtSize(r.file.size)}${lowered}${full}`;
    }, "ok");
    app.exportShown = app.exports[0].id;
    renderExports();
    showExports(true);
    countEvent("mp3-exported");
  } catch (error) {
    setExportStatus(error.notice ? error.message : tr("The export failed: {error}", { error: (error && error.message) || error }), "error");
  }
  if (player.lost.length) {
    const names = player.lost.map((k) => (TRACK_TITLES[k] ? tr(TRACK_TITLES[k]) : k)).join(", ");
    notice(
      trn(
        player.lost.length,
        "{names}: lost after the failed export. Open the song again to get it back.",
        "{names}: lost after the failed export. Open the song again to get them back.",
        { names }
      ),
      "error"
    );
  }
}

const EXPORT_HINT = () =>
  tr("The stems and the takes that are on, as they sound now (volumes, tempo, key); with no stem on, the Original Track. The MP3 files of this song stay here until EUTERIA closes: they are not saved in the project.");
// The exports of the song open: each export belongs to the song it was made from.
const songExports = () => app.exports.filter((e) => !!app.current && e.owner === app.current.owner);
const selectedExports = () => songExports().filter((e) => e.selected);

function canShareFiles(files) {
  try {
    return !!(navigator.canShare && navigator.canShare({ files }));
  } catch (_) {
    return false;
  }
}

function renderExports() {
  const box = $("exports");
  box.textContent = "";
  for (const e of songExports()) {
    const tick = h("input", { type: "checkbox", "aria-label": tr("Select {name}", { name: e.name }) });
    tick.checked = e.selected;
    tick.addEventListener("change", () => {
      e.selected = tick.checked;
      updateExportActions();
    });
    // The key, with the fine tuning when there is one (2.18): "+2 −23c".
    const key = `${e.key > 0 ? "+" : ""}${e.key}${e.cents ? ` ${fmtSigned(e.cents)}c` : ""}`;
    const meta = `${fmtTime(e.seconds)} · ${fmtSize(e.file.size)} · ${tr("tempo {tempo}%", { tempo: e.tempo })} · ${tr("key {key}", { key })}`;
    const del = h("button", { type: "button", class: "export-del", title: tr("Delete"), "aria-label": tr("Delete {title}", { title: e.name }), text: "✕" });
    del.addEventListener("click", () => deleteExports([e]));
    box.append(
      h("div", { class: "export-item" }, h("label", { class: "export-pick" }, tick, h("span", { class: "name", text: e.name }), h("span", { class: "meta", text: meta })), del)
    );
  }
  updateExportActions();
}

// The exports live in memory only (never in the song's file, nor on the
// device): deleting one frees its memory at once. They go with their song
// when it is deleted from the library.
function deleteExports(list) {
  for (const e of list) URL.revokeObjectURL(e.url);
  app.exports = app.exports.filter((e) => !list.includes(e));
  if (list.some((e) => e.id === app.exportShown)) {
    app.exportShown = null;
    setExportStatus("");
  }
  renderExports();
}

function updateExportActions() {
  const shown = songExports();
  const chosen = shown.filter((e) => e.selected);
  const count = shown.length;
  $("exports-head").hidden = !count;
  if (count) {
    const size = shown.reduce((sum, e) => sum + e.file.size, 0);
    $("exports-count").textContent = trn(count, "{n} file · {size}", "{n} files · {size}", { size: fmtSize(size) });
  }
  $("export-actions").hidden = !count;
  const toggle = $("exports-toggle");
  toggle.hidden = !count;
  const listed = count ? $("exports-count").textContent : "";
  if (toggle.textContent !== listed) toggle.textContent = listed;
  if (!count) showExports(false);
  const n = chosen.length;
  $("download").disabled = !n;
  $("download").textContent = n > 1 ? tr("Download {n} files", { n }) : tr("Download");
  const share = $("share");
  share.hidden = !canShareFiles(n ? chosen.map((e) => e.file) : [new File([new Uint8Array(4)], "x.mp3", { type: "audio/mpeg" })]);
  share.disabled = !n;
  share.textContent = n > 1 ? tr("Share {n} files…", { n }) : tr("Share…");
  $("download").classList.toggle("primary", share.hidden);
}

// One file after the other, each as its own download.
async function downloadSelected() {
  const chosen = selectedExports();
  for (let i = 0; i < chosen.length; i++) {
    const a = h("a", { href: chosen[i].url, download: chosen[i].name });
    document.body.append(a);
    a.click();
    a.remove();
    if (i < chosen.length - 1) await new Promise((r) => setTimeout(r, 600));
  }
}

async function shareSelected() {
  const files = selectedExports().map((e) => e.file);
  if (!files.length) return;
  try {
    await navigator.share({ files, title: files.length === 1 ? files[0].name : tr("{n} files from EUTERIA", { n: files.length }) });
  } catch (error) {
    if (!error || error.name !== "AbortError") setExportStatus(tr("Sharing failed: {error}", { error: (error && error.message) || error }), "error");
  }
}

// ----- the chord chart (MuseScore) -------------------------------------------------------------
//
// Export for MuseScore (the File export and sharing card) writes the bars and
// chords of the song as a chord chart in MusicXML (src/musicxml.js), as they
// are now (edits not saved yet too), in the key of now, with a new line after
// Bars per line (kept in this browser) and at each section: sent with the
// share sheet on a smartphone that can share it, downloaded elsewhere.
//
// The details of the song (Song, the first group of the card; 2.16 for those
// of the chart, 3.0 for the others; 3.5.0: in rows of three, Title, Album,
// Year; Composer, Performer, Transcribed by; Arranger, Lyricist, Copyright):
// Title (the song's name until another is typed; emptied, the song's name
// again), Composer, Arranger, Lyricist and Copyright at the top of the chart,
// Transcribed by as its subtitle ("Transcribed by: name"; the Subtitle of
// before, no longer shown, kept); Performer, Album and Year, which recording
// it is. Each change is one step to undo and a change to
// save, kept in this browser until it is saved in the project
// (music.chart_credits, music.recording). The tags of the audio file
// (src/tags.js) fill those still empty as the song opens (withTags()), until
// the details are first saved; then they open as they were saved (3.18.1).
// The title is kept as typed, the song's name too when typed in place of
// another (3.18.1; before, none of its own: the tags gave theirs back).

const CHART_KEY = "euteria-chart-lines";
const CHART_LINES = [1, 12];
let chartLines = 4;
try {
  const kept = +localStorage.getItem(CHART_KEY);
  if (Number.isInteger(kept) && kept >= CHART_LINES[0] && kept <= CHART_LINES[1]) chartLines = kept;
} catch (_) {}
let chartField = null;
// 3.6.0: the chart made compact (src/musicxml.js chartPlan()): its lines
// optimised and its repeats, each on until turned off, kept in this browser.
// The trim and the pickup always. 3.8.0: Lyrics, the words of the song under
// the slashes; it can be ticked once the song has words (chartLyrics());
// 3.10.1: ticked then, for each song (renderChartLyrics()).
const CHART_OPTIONS = { optimize: "euteria-chart-optimize", repeats: "euteria-chart-repeats" };
const chartOption = (k) => {
  try {
    return localStorage.getItem(CHART_OPTIONS[k]) !== "0";
  } catch (_) {
    return true;
  }
};
// The words of the song open for the chart (Map bar -> Map slot -> the words
// starting there, src/lyrics.js chartWords()), or null: no lyrics placed on
// its bars (3.9.0: the Lyrics tab).
const chartLyrics = () => (player.song ? chartWords(app.lyrics, app.grid) : null);
// Lyrics can be ticked only when the song has words; it is ticked when a
// song with words is opened, or its words are placed on its bars (3.10.1),
// and stays as chosen then for the song. (Cheap: as the page is updated, the
// bars found after the lyrics too.)
let chartLyricsFor = null; // the song with words the box was ticked for
const renderChartLyrics = () => {
  // 3.12.0: Text and chords (PDF), with lyrics.
  const print = $("print-lyrics");
  const words = !!(player.song && app.lyrics);
  if (print && print.disabled !== !words) print.disabled = !words;
  const box = $("chart-lyrics");
  if (!box) return;
  const on = !!(player.song && app.lyrics && app.grid.bars.length && placedCount(app.lyrics));
  if (box.disabled !== !on) box.disabled = !on;
  const song = on ? player.song : null;
  if (song !== chartLyricsFor) {
    chartLyricsFor = song;
    box.checked = !!song;
  }
};

// ----- the lyrics (3.9.0) -----------------------------------------------------------------
//
// The lyrics in the card of the timeline (3.10.0: a card under it; 3.12.0:
// its tab Lyrics; app/lyrics-sheet.js): the words of the song on its bars,
// under the chords, the bar playing lit; on a computer corrected there by
// hand. The Lyrics tab of the tools (app/lyrics-panel.js, a computer only):
// the words pasted (their box in the card) and synced on the Vocals track by
// Whisper. Each change is a step to undo and a change to save, kept in this
// browser until it is saved in the project (music.lyrics, src/lyrics.js).
// The phone shows them for a song with lyrics, to read.

let lyricsPanel = null;
let lyricsSheet = null;

// What the chords look like now (the card draws them again when it changes):
// the names of the song's chords in its key, and the notation.
let chordLook = null;
const chordKey = () => {
  const names = app.timeline.chordNames;
  const notation = getNotation();
  if (!chordLook || chordLook.names !== names || chordLook.notation !== notation) chordLook = { names, notation };
  return chordLook;
};

// The song's lyrics now (null: none), a step.
function setLyrics(lyrics) {
  if (!player.song || sameLyrics(lyrics, app.lyrics)) return;
  app.lyrics = lyrics;
  rememberSettings();
  steps.note();
  renderLyrics();
}

function renderLyrics() {
  renderChartLyrics();
  if (lyricsPanel) lyricsPanel.render();
  renderStage();
  if (lyricsSheet) lyricsSheet.render();
  scheduleUi();
}

// ----- the tracks and the lyrics, one card (3.12.0) ---------------------------------------
//
// The card of the timeline shows the tracks (the timeline; the phone: its
// tracks under it) or the lyrics (the Lyrics card of 3.10.0 to 3.11.0), by
// its tabs: shown while the song has lyrics, or (a computer) the Lyrics tab
// of the tools is open or the words are being written. The tab chosen is kept
// in this browser; the tools' Lyrics tab, or words just synced, show the
// lyrics; the tools' Tracks and Bars and chords tabs, the tracks.

const STAGE_KEY = "euteria-stage";
let stageChosen = (() => {
  try {
    return localStorage.getItem(STAGE_KEY) === "lyrics" ? "lyrics" : "tracks";
  } catch (_) {
    return "tracks";
  }
})();
const lyricsOpen = () => !!ribbon && ribbon.current === "lyrics";
const lyricsShown = () => !!player.song && (!!app.lyrics || (!phone && (lyricsOpen() || (!!lyricsPanel && lyricsPanel.editing))));
const stageNow = () => (lyricsShown() ? stageChosen : "tracks");

function setStage(name) {
  if ((name !== "tracks" && name !== "lyrics") || name === stageChosen) return;
  stageChosen = name;
  try {
    localStorage.setItem(STAGE_KEY, name);
  } catch (_) {}
  renderStage();
  if (lyricsSheet) lyricsSheet.render();
  scheduleUi();
}

// The tools' tab opened: the lyrics, or the tracks, for those that work on them.
function stageFollows(tab) {
  if (tab === "lyrics") setStage("lyrics");
  else if (tab === "tracks" || tab === "bars") setStage("tracks");
}

function renderStage() {
  const head = $("stage-head");
  const shown = lyricsShown();
  if (head.hidden !== !shown) head.hidden = !shown;
  const now = stageNow();
  const card = document.querySelector(".timeline-card");
  if (card.classList.contains("stage-lyrics") !== (now === "lyrics")) card.classList.toggle("stage-lyrics", now === "lyrics");
  for (const b of head.querySelectorAll("[data-stage]")) setAttr(b, "aria-selected", String(b.dataset.stage === now));
}

function wireLyrics() {
  for (const b of $("stage-head").querySelectorAll("[data-stage]")) b.addEventListener("click", () => setStage(b.dataset.stage));
  if (!phone) {
    lyricsPanel = new LyricsPanel({
      player,
      lyrics: () => app.lyrics,
      set: setLyrics,
      grid: () => app.grid,
      open: lyricsOpen,
      busy: scheduleUi,
      // The card drawn again; the box for the words open: the card on the lyrics.
      shown: () => {
        if (lyricsPanel && lyricsPanel.editing) setStage("lyrics");
        renderStage();
        if (lyricsSheet) lyricsSheet.render();
      },
      synced: () => setStage("lyrics"),
    });
  }
  lyricsSheet = new LyricsSheet({
    phone,
    player,
    grid: () => app.grid,
    lyrics: () => app.lyrics,
    set: setLyrics,
    seek: (t) => {
      if (player.song && !player.recording) {
        player.seek(t);
        scheduleUi();
      }
    },
    chord: (bar, k) => app.timeline.chordShown(bar, k),
    chordKey,
    voice: () => (lyricsPanel ? lyricsPanel.voice() : Promise.resolve(null)),
    // The card's tab Lyrics chosen (renderStage()).
    shown: () => stageNow() === "lyrics",
    boxOpen: () => !!lyricsPanel && lyricsPanel.boxOpen,
    locked: () => !!lyricsPanel && lyricsPanel.busy,
    // 3.15.0: a chord written on a beat from the card, as the fields write it.
    writeChord: (bar, slot, text) => editor.writeBeat(bar, slot, text),
    chordsLocked: () => editor.locked,
  });
}

function wireChart() {
  chartField = numberField({
    label: tr("Bars per line"),
    min: CHART_LINES[0],
    max: CHART_LINES[1],
    onChange: (v) => {
      chartLines = v;
      try {
        localStorage.setItem(CHART_KEY, String(v));
      } catch (_) {}
    },
  });
  chartField.set(chartLines);
  $("chart-lines-box").append(chartField.el);
  $("export-chart").addEventListener("click", exportChart);
  $("print-lyrics").addEventListener("click", printLyrics);
  for (const k of Object.keys(CHART_OPTIONS)) {
    const box = $(`chart-${k}`);
    box.checked = chartOption(k);
    box.addEventListener("change", () => {
      try {
        localStorage.setItem(CHART_OPTIONS[k], box.checked ? "1" : "0");
      } catch (_) {}
    });
  }
  renderChartLyrics();
  for (const k of DETAIL_FIELDS) {
    const input = $(`credit-${k}`);
    if (!input) continue; // the subtitle, no longer shown (3.5.0)
    input.addEventListener("change", () => {
      setCredit(k, input.value);
      if (k === "transcriber" && creditOf(input.value)) {
        try {
          localStorage.setItem(TRANSCRIBER_KEY, creditOf(input.value));
        } catch (_) {}
      }
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        input.blur(); // the change, then
      } else if (e.key === "Escape") {
        e.preventDefault();
        input.value = shownCredit(k); // as it was
        input.blur();
      }
    });
  }
}

// The details of a song with what the tags of its audio file say (3.0,
// src/tags.js) in the fields still empty: the performer, the album, the year,
// the composer (3.6.0), and the title when the song's name (its file's) says
// it otherwise; the composer or the performer still missing, the other
// (paired()). Only for a song whose details were never saved (3.18.1).
function withTags(details, song) {
  const t = song.tags;
  if (!t) return details;
  const out = { ...details };
  for (const [k, v] of [
    ["performer", t.artist],
    ["composer", t.composer],
    ["album", t.album],
    ["year", t.year],
  ])
    if (!out[k] && v) out[k] = creditOf(v);
  const title = creditOf(t.title);
  if (!out.title && title && title !== song.title) out.title = title;
  return paired(out);
}

// What a field of the details shows: the detail, or for the title the song's name.
function shownCredit(k) {
  const v = app.credits[k];
  return v || (k === "title" && player.song ? player.song.title : "");
}

function setCredit(k, value, { pair = true } = {}) {
  if (!player.song) return;
  let v = creditOf(value, k);
  // The song's name where the field shows it already: still none of its own;
  // typed in place of another title, kept as typed (3.18.1).
  if (k === "title" && v === player.song.title && !app.credits.title) v = null;
  if ((app.credits[k] || null) !== v) {
    app.credits = pair ? paired({ ...app.credits, [k]: v }, k) : { ...app.credits, [k]: v };
    rememberSettings();
    scheduleUi();
    steps.note();
  }
  renderCredits(true);
}

// The composer and the performer (3.6.0): one given, the other still empty
// takes the same (so they are, most often); either is changed as one likes
// after. `from`: the one given (else whichever there is).
function paired(credits, from = null) {
  const out = { ...credits };
  const pairs = [
    ["performer", "composer"],
    ["composer", "performer"],
  ];
  for (const [a, b] of pairs) if ((!from || from === a) && out[a] && !out[b]) out[b] = out[a];
  return out;
}

// The fields show the details (the one being typed in is left alone, unless
// `all`: undone, or the song changed).
function renderCredits(all = false) {
  for (const k of DETAIL_FIELDS) {
    const input = $(`credit-${k}`);
    if (!input) continue;
    input.disabled = !player.song;
    if (!all && document.activeElement === input) continue;
    const v = shownCredit(k);
    if (input.value !== v) input.value = v;
  }
}

// Text and chords (PDF) (3.12.0): the lyrics as Text and chords shows them
// (app/lyrics-sheet.js printSheet()), under the title and the details of the
// song (Song), alone on white pages (#print-sheet, app.css @media print); the
// page's title the song's meanwhile (the PDF's name).
function printLyrics() {
  if (!player.song || !app.lyrics || !lyricsSheet) return;
  const typing = DETAIL_FIELDS.find((k) => document.activeElement === $(`credit-${k}`));
  if (typing) setCredit(typing, $(`credit-${typing}`).value);
  const c = app.credits;
  const title = c.title || player.song.title || "EUTERIA";
  const sheet = $("print-sheet");
  const head = h("header", { class: "ps-head" }, h("h1", { text: title }));
  const by = [...new Set([c.composer, c.performer].filter(Boolean))].join(" · ");
  if (by) head.append(h("p", { class: "ps-by", text: by }));
  if (c.instructions) head.append(h("p", { class: "ps-dir", text: c.instructions }));
  if (c.transcriber) head.append(h("p", { class: "ps-sub", text: tr("Transcribed by: {name}", { name: c.transcriber }) }));
  const body = h("div", { class: "ps-body" });
  const made = lyricsSheet.printSheet();
  if (made) body.append(made);
  sheet.replaceChildren(head, body);
  const before = document.title;
  document.title = `${title}${c.performer ? ` - ${c.performer}` : ""}`;
  const done = () => {
    window.removeEventListener("afterprint", done);
    document.title = before;
    sheet.replaceChildren();
  };
  window.addEventListener("afterprint", done);
  window.print();
}

async function exportChart() {
  if (!player.song || !app.grid.bars.length) return;
  editor.commitInput();
  // A detail being typed counts.
  const typing = DETAIL_FIELDS.find((k) => document.activeElement === $(`credit-${k}`));
  if (typing) setCredit(typing, $(`credit-${typing}`).value);
  const c = app.credits;
  const title = c.title || player.song.title || "EUTERIA";
  const shift = app.chordShift; // 3.14.0: as shown (3.5.0 to 3.13.1: the key, with Transpose chords on)
  const xml = chartXml({
    title,
    // 3.5.0: who transcribed it, as the subtitle (else the subtitle of before).
    subtitle: c.transcriber ? tr("Transcribed by: {name}", { name: c.transcriber }) : c.subtitle || "",
    composer: c.composer || "",
    // 3.7.0: the instructions (a capo, a tuning) over the first line, at the
    // left; the arranger, the lyricist and the copyright no longer shown nor
    // written.
    instructions: c.instructions || "",
    grid: app.grid,
    shift,
    barsPerLine: chartLines,
    compact: true,
    optimize: $("chart-optimize").checked,
    repeats: $("chart-repeats").checked,
    // 3.8.0: the words of the song, when it has some and Lyrics is ticked.
    lyrics: $("chart-lyrics").checked ? chartLyrics() : null,
    software: `EUTERIA Web ${VERSION}`.trim(),
  });
  const name = `${safeName(title)}.musicxml`;
  const file = new File([xml], name, { type: "application/vnd.recordare.musicxml+xml" });
  const said = shift
    ? shift === player.semitones
      ? tr("Chord chart exported in the key of now ({shift}): {name}. Open it in MuseScore.", { shift: fmtSigned(shift), name })
      : tr("Chord chart exported with the chords moved by {shift}, as shown: {name}. Open it in MuseScore.", { shift: fmtSigned(shift), name })
    : tr("Chord chart exported: {name}. Open it in MuseScore.", { name });
  if (shareMode() === "share") {
    try {
      await navigator.share({ files: [file], title });
    } catch (error) {
      if (error && error.name === "AbortError") return;
      downloadBlob(file, name);
    }
  } else downloadBlob(file, name);
  notice(said, "ok", 8000);
}

// ----- the analysis of the song (3.1, src/shared.js) ------------------------------------
//
// The bars, the sections, the chords and the details of the song, as the
// community has them (3.6.0: Share analysis, which made a file of them, is
// gone: the community passes them on). A file of before (.euteria-analysis)
// still goes into the song open, dropped on the page or opened where the
// input is used (3.2: onto its own bars). One step to undo; the arrows that
// come up then move what it pasted, a beat or a bar at a time, in the same
// step.

// Its title, as the details give it.
const shownTitle = () => app.credits.title || (player.song && player.song.title) || "EUTERIA";

// The analysis of the song open, as the file (and the community) have it:
// 3.14.0, its chords as shown (moved by the chords' shift).
function analysisData() {
  const title = shownTitle();
  const grid = app.chordShift ? { ...app.grid, chords: movedChords(app.grid.chords, app.chordShift) } : app.grid;
  return analysisJson({ details: { ...app.credits, title }, duration: player.song.duration, grid, app: `EUTERIA Web ${VERSION}`.trim(), lyrics: app.lyrics });
}

// Chords (Map: bar -> the chords of its beats) moved by `semitones`, in
// letters (3.14.0).
function movedChords(chords, semitones) {
  if (!semitones) return chords;
  const view = chordView(chordTexts(chords), semitones, { letters: true });
  const out = new Map();
  for (const [i, slots] of chords) out.set(i, slots.map((t) => (t ? view.show(t) : t)));
  return out;
}

// The chords' shift kept within an octave each way (3.14.0).
function chordShiftOf(semitones) {
  let k = Math.round(+semitones || 0);
  while (k > 12) k -= 12;
  while (k < -12) k += 12;
  return k;
}

// The details being typed count.
function commitDetails() {
  editor.commitInput();
  const typing = DETAIL_FIELDS.find((k) => document.activeElement === $(`credit-${k}`));
  if (typing) setCredit(typing, $(`credit-${typing}`).value);
}

// The details of the song open the community goes by: its title (the
// song's name until another is given), performer, composer (3.6.0), who
// transcribed it (3.6.0: the name shown beside the analysis), album and year.
function songDetails() {
  commitDetails();
  const c = app.credits;
  return { title: shownTitle(), performer: c.performer || "", composer: c.composer || "", transcriber: c.transcriber || "", album: c.album || "", year: c.year || "" };
}

// Publish to the community (3.6.0): the title (the song's name until
// another is given), the composer and who transcribed the song, asked for in
// Song when missing (the performer, the album and the year as one likes);
// Transcribed by, empty, takes the name last typed there in this browser.
// Then its window.
function publishCommunity() {
  if (!player.song || !app.grid.bars.length) return;
  commitDetails();
  if (!(app.credits.transcriber || "").trim()) {
    const last = lastTranscriber();
    if (last) setCredit("transcriber", last);
  }
  const missing = ["composer", "transcriber"].filter((k) => !(app.credits[k] || "").trim());
  if (missing.length) {
    const said = missing.length === 2 ? tr("Write the composer and who transcribed it (Transcribed by) in Song first: the community needs them with the title.") : missing[0] === "composer" ? tr("Write the composer in Song first: the community needs it with the title.") : tr("Write who transcribed it (Transcribed by) in Song first: the community shows it beside the analysis.");
    notice(said, "error", 8000);
    const field = $(`credit-${missing[0]}`);
    if (field) field.focus();
    return;
  }
  community.openPublish();
}

// The name last typed in Transcribed by, in this browser (3.6.0): one's own,
// as a rule (one taken in with an analysis is not kept).
const TRANSCRIBER_KEY = "euteria-transcriber";
function lastTranscriber() {
  try {
    return creditOf(localStorage.getItem(TRANSCRIBER_KEY)) || "";
  } catch (_) {
    return "";
  }
}

async function importAnalysis(file) {
  let shared;
  try {
    shared = readShared(await file.text());
  } catch (error) {
    notice(error.message, "error", 8000);
    return;
  }
  // 3.5.0: opened with Open EUTERIA project, from the library on a
  // smartphone too: the song it went into is shown.
  if (pasteAnalysis(shared, shared.details.title || file.name.replace(/\.[^.]*$/, "")) && app.view !== "player") showView("player");
}

// An analysis (src/shared.js readAnalysis()) put into the song open: its
// chords and sections onto the song's bars (or, without any, with the
// analysis' bars), what the song's details lack from it. The arrows of the
// import then move them (app.paste). Returns whether it went in.
function pasteAnalysis(shared, title) {
  const song = player.song;
  if (!song) {
    notice(tr("Open the song first (its audio), then import the analysis into it."), "error", 8000);
    return false;
  }
  if (player.busy) return false;
  if (editor.locked) {
    notice(tr("Bars and Chords opens when the tempo detection ends."), "", 4000);
    return false;
  }
  const had = app.grid.bars.length > 0;
  // 3.14.0: its chords shown as they were shared (the song keeps them moved
  // back by the chords' shift).
  if (app.chordShift && shared.music && shared.music.chords && typeof shared.music.chords === "object") {
    // The chords of a bar: the chords of its beats, or one (older files).
    const given = shared.music.chords;
    const texts = Object.values(given).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((t) => typeof t === "string" && t);
    const view = chordView(texts, -app.chordShift, { letters: true });
    const back = (t) => (typeof t === "string" && t ? view.show(t) : t);
    const chords = {};
    for (const [k, v] of Object.entries(given)) chords[k] = Array.isArray(v) ? v.map(back) : back(v);
    shared = { ...shared, music: { ...shared.music, chords } };
  }
  const made = pasteShared(shared, app.grid, song.duration);
  if (made.empty) {
    notice(tr("The analysis of {title} has no chords nor sections to import.", { title }), "error", 8000);
    return false;
  }
  editor.imported(made.grid, made.built);
  // 3.9.0: its lyrics, on the song's bars as its chords (in their place,
  // those the song had: Undo brings them back).
  const words = shared.lyrics ? pasteLyrics(shared.lyrics, app.grid, { bars: made.barsMoved }) : null;
  if (words) setLyrics(words);
  for (const k of DETAIL_FIELDS) if (shared.details[k] && !app.credits[k]) setCredit(k, shared.details[k], { pair: false });
  const both = paired(app.credits);
  if (both.composer !== app.credits.composer) setCredit("composer", both.composer, { pair: false });
  if (both.performer !== app.credits.performer) setCredit("performer", both.performer, { pair: false });
  steps.flush(); // the import, a step of its own: the arrows go on in it
  app.paste = { song, base: made.base, bars: 0, beats: 0, grid: app.grid, depth: steps.undos.length, title, lyrics: words ? shared.lyrics : null, barsMoved: made.barsMoved, lyricsSet: app.lyrics };
  const parts = [had ? tr("Chords and sections of {title} pasted onto the bars of this song.", { title }) : tr("Analysis of {title} imported with its bars: check that they fall on your recording.", { title })];
  if (made.tempo === "double") parts.push(tr("Your bars are at twice its tempo: halve them (÷2, Tempo and key) and import it again."));
  else if (made.tempo === "half") parts.push(tr("Your bars are at half its tempo: double them (×2, Tempo and key) and import it again."));
  else if (made.tempo === "other") parts.push(tr("Your bars are at another tempo than its own: check them."));
  if (made.meter) parts.push(tr("It is in {meter}, this song in {mine}.", { meter: made.meter, mine: app.grid.meter }));
  if (words) parts.push(tr("Its lyrics came with it (Lyrics)."));
  parts.push(tr("If they do not fall in place, move them with the arrows (Import). Undo takes the import away."));
  notice(parts.join(" "), made.tempo || made.meter ? "" : "ok", 15000);
  countEvent("analysis-imported");
  scheduleUi();
  return true;
}

// The arrows of the import: what it pasted, still as it left it (nothing
// else changed the chords or the sections since), moved by `bars` bars (the
// chords and the sections) or `beats` beats (the chords), from where it was
// pasted. In the import's own step, while that is the last one.
const pasteActive = () => !!(app.paste && app.paste.song === player.song && app.grid === app.paste.grid && !editor.locked);

function shiftImport(bars, beats) {
  if (!pasteActive()) return;
  const p = app.paste;
  steps.flush();
  p.bars += bars;
  p.beats += beats;
  const g = app.grid;
  const { chords, sections } = shiftPaste(p.base, p, g.bars.length, g.parts && g.parts.length ? (i) => barMeter(g, i) : g.meter);
  const said = shiftSaid(p);
  // Its lyrics (3.9.0) with the chords, while they are as the import (or
  // its arrows) left them.
  const words = p.lyrics && sameLyrics(app.lyrics, p.lyricsSet) ? pasteLyrics(p.lyrics, g, { bars: p.barsMoved + p.bars, beats: p.beats }) : null;
  const apply = () => {
    editor.shifted(chords, sections, said);
    if (words) setLyrics(words);
  };
  if (steps.undos.length === p.depth) steps.extend(apply);
  else apply();
  p.grid = app.grid;
  if (words) p.lyricsSet = app.lyrics;
  scheduleUi();
}

// Where the arrows have taken the chords the import pasted.
function shiftSaid(p) {
  const n = slotCount(app.grid.meter);
  const total = p.bars * n + p.beats;
  if (!total) return tr("The imported chords are back where the import put them.");
  const bars = Math.floor(Math.abs(total) / n);
  const beats = Math.abs(total) % n;
  const b = bars ? trn(bars, "{n} bar", "{n} bars") : "";
  const t = beats ? trn(beats, "{n} beat", "{n} beats") : "";
  const what = b && t ? tr("{bars} and {beats}", { bars: b, beats: t }) : b || t;
  return total > 0 ? tr("Imported chords moved {what} later.", { what }) : tr("Imported chords moved {what} earlier.", { what });
}

// A question with a yes and a no (#ask-dialog): resolves with the yes.
function askYes({ title, hint = "", ok }) {
  const dialog = $("ask-dialog");
  $("ask-title").textContent = title;
  $("ask-hint").textContent = hint;
  $("ask-ok").textContent = ok;
  return new Promise((resolve) => {
    const done = () => {
      dialog.removeEventListener("close", done);
      resolve(dialog.returnValue === "ok");
    };
    dialog.returnValue = "";
    dialog.addEventListener("close", done);
    dialog.showModal();
  });
}

function renderChart() {
  const song = player.song;
  const ready = !!song && app.grid.bars.length > 0;
  $("export-chart").disabled = !ready;
  chartField.disable(!song);
  renderCredits();
  const text = song && !ready ? tr("This song has no bars yet: the chord chart is made from them.") : "";
  const status = $("chart-status");
  if (status.textContent !== text) status.textContent = text;
}

// ----- saving the song ------------------------------------------------------------------------
//
// The edits (grid, chords) and the practice settings go into the song's
// manifest.json. A song of the library (phone) is updated in place; on a
// computer Chrome and Edge write the file itself, the other browsers download
// a copy. An audio file becomes an EUTERIA project (.euteria) holding it.

function practiceState() {
  const sr = player.context ? player.context.sampleRate : 48000;
  return {
    rate: player.rate,
    semitones: player.semitones,
    cents: player.cents,
    loop: player.loop,
    gridVisible: app.gridVisible,
    chordsKey: app.chordsKey,
    chordShift: app.chordShift,
    tracks: player.tracks.map((t) => ({ key: t.key, on: t.on, gain: t.gain, clips: clipsToManifest(t.clips, sr), name: t.name || null, sourceOnly: !!t.sourceOnly })),
    credits: { ...app.credits },
    lyrics: app.lyrics,
  };
}

// How Save works for the open song: "library" (the song in the app is
// updated), "file" (the file itself), "new-file" (an audio file saved as a
// project where the user chooses), "copy" (a download).
function saveMode() {
  const cur = app.current;
  if (!cur || !player.song) return null;
  if (cur.source === "library") return "library";
  if (player.song.kind === "audio" || (cur.created && !cur.handle)) return "showSaveFilePicker" in window ? "new-file" : "copy";
  return cur.handle && typeof cur.handle.createWritable === "function" ? "file" : "copy";
}

let shareSheet = null;
// How Share project works: "share" (the share sheet takes project files:
// Safari, and every browser on iPhone and iPad, Safari underneath),
// "download" (a smartphone whose browser cannot share them: Chrome, Edge and
// the other Chromium browsers answer yes to canShare() for any file, then
// refuse to share anything but images, audio, video, PDF and text),
// "explain" (a computer: the project file saved is shared with the app
// wanted).
function shareMode() {
  if (!phone) return "explain";
  if (shareSheet === null) {
    let can = false;
    try {
      can = !!(navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(4)], "song.euteria", { type: "application/zip" })] }));
    } catch (_) {}
    const chromium = !ios && (!!navigator.userAgentData || /\b(Chrome|Chromium|Edg|EdgA|OPR|SamsungBrowser)\//.test(ua));
    shareSheet = can && !chromium;
  }
  return shareSheet ? "share" : "download";
}

// What Save does for the open song, said in its tooltip.
function saveTitle() {
  const mode = saveMode();
  const audio = !!player.song && player.song.kind === "audio";
  const what = {
    library: audio ? tr("Save the song as an EUTERIA project, in the library") : tr("Save the changes in the song"),
    file: app.current ? tr("Save the changes in {name}", { name: app.current.name }) : tr("Save the changes in the file"),
    "new-file": tr("Save the song as an EUTERIA project (.euteria): you choose where"),
    copy: audio ? tr("This browser cannot write files: download the song as an EUTERIA project") : tr("This browser cannot write the file: download a copy with the changes"),
  }[mode];
  return what ? `${what} (${/Mac/.test(navigator.platform || "") ? "⌘S" : "Ctrl+S"})` : tr("Save");
}

// Messages of Save and Share project: at the top, and in the card.
function reportSave(text, kind = "", ms = 6000, action = null) {
  notice(text, kind, ms, null, action);
  app.projectMessage = { text, kind, until: ms ? performance.now() + ms : Infinity };
  scheduleUi();
  if (ms) setTimeout(scheduleUi, ms + 50);
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}

async function writePermission(handle) {
  try {
    if ((await handle.queryPermission({ mode: "readwrite" })) === "granted") return true;
    return (await handle.requestPermission({ mode: "readwrite" })) === "granted";
  } catch (_) {
    return false;
  }
}

// The file as written: its manifest must read back.
async function checkSaved(file, id) {
  const m = JSON.parse(await (await openZip(file)).text("manifest.json"));
  if (m.project_id !== id) throw new Error(tr("the file read back is not the one written"));
}

// The song is now `file` (saved in place): its settings follow it.
function savedInPlace(file, manifest) {
  const cur = app.current;
  const oldKey = cur.key;
  const oldOwner = cur.owner;
  player.song.manifest = manifest;
  player.song.kind = "project";
  player.song.fileTitle = player.song.title; // and its name
  app.analysisInFile = !!app.analysis; // the file has the tempo detection now
  cur.file = file;
  cur.name = file.name;
  cur.key = settingsKey(player.song, file);
  // An audio file saved as a project keeps its exports.
  cur.owner = songOwner();
  for (const e of app.exports) if (e.owner === oldOwner) e.owner = cur.owner;
  prepareSoon();
  editor.saved(true);
  recording.saved(true);
  baseSaved();
  stepsSaved(true);
  rememberSettings();
  if (cur.source === "library") {
    if (cur.key !== oldKey) forgetSettings(oldKey);
    library.update(cur.entryId, { settingsKey: cur.key, kind: "project", title: player.song.title });
    renderLibrary();
  }
  showSongMeta();
}

// The file of a project takes the project's name in its folder (Chrome and
// Edge move files), before anything is written. Chrome renames a file only
// for a page that may write its folder, or within a few seconds of a click
// (5 s; EUTERIA holds the file alone, not its folder). So the list of the
// songs opened has RENAME_CHECK_MS to say whether a file of that name may be
// written by the app (Chrome would let the move replace it) and which entry
// is this file's (3.3.2: Save waited on the list, and a list that did not
// answer let the click run out). Refused, or the list silent, Save asks
// where to write the project under its new name (saveSong()). Resolves with
// {moved, id (its entry in the songs opened), from (the old name)} or
// {why: "browser", "unknown", "taken", "failed", error, id}.
const RENAME_CHECK_MS = 800;
async function renameFile(handle, wanted) {
  const from = handle.name;
  if (typeof handle.move !== "function") return { why: "browser" };
  const check = await within(() => Promise.all([recentWritable(wanted, handle), recentId(handle)]), RENAME_CHECK_MS, null);
  if (!check || check[0] === null) return { why: "unknown" };
  const id = check[1];
  if (check[0]) return { why: "taken", id };
  try {
    await handle.move(wanted);
  } catch (error) {
    return { why: "failed", error: (error && error.message) || String(error), id };
  }
  // Read from its new place from now on (the old one is gone); listed so
  // once written (savedInFile()).
  try {
    const file = await handle.getFile();
    app.current.file = file;
    app.current.name = file.name;
  } catch (_) {}
  return { moved: true, id, from };
}

// A project written in its file: read back, listed in the songs opened.
// rename: what renameFile() said, if it was asked. Resolves with the message:
// {text, kind, ms}.
async function savedInFile(manifest, rename) {
  const cur = app.current;
  const song = player.song;
  const handle = cur.handle;
  const saved = await handle.getFile();
  await checkSaved(saved, manifest.project_id);
  savedInPlace(saved, manifest);
  keepRecent(handle, { title: song.title, size: saved.size, id: (rename && rename.id) || null });
  const name = saved.name;
  const wanted = `${safeName(song.title)}.euteria`;
  const kept = (text) => ({ text, kind: "", ms: 12000 });
  if (!rename) return { text: tr("Saved in {name}.", { name }), kind: "ok", ms: 6000 };
  if (rename.moved) return { text: tr("Saved: the file is now {name}.", { name }), kind: "ok", ms: 6000 };
  if (rename.why === "declined") return kept(tr("Saved in {name}: the file keeps its name.", { name }));
  // Refused, and the save dialog could not open in that click (a permission
  // asked first may have used it up): Rename… opens it with a click of its own.
  if ("showSaveFilePicker" in window) {
    return { text: tr("Saved in {name}. Rename gives the file the project's name, {wanted}.", { name, wanted }), kind: "", ms: 0, action: { label: tr("Rename…"), run: renameWithDialog } };
  }
  if (rename.why === "browser") return kept(tr("Saved in {name}. This browser cannot rename files: rename it {wanted} in its folder if you like.", { name, wanted }));
  if (rename.why === "taken") return kept(tr("Saved in {name}. It was not renamed {wanted}: a file with that name may already be in its folder.", { name, wanted }));
  return kept(tr("Saved in {name}. It could not be renamed {wanted}: {error}", { name, wanted, error: rename.error }));
}

// Rename…: the save dialog in the file's folder, the project's name filled
// in, opened by a click of its own; the project written in the file chosen,
// then the old file removed (saveSong()).
async function renameWithDialog() {
  const cur = app.current;
  const song = player.song;
  if (!song || !cur || !cur.handle || player.busy || app.saving) return;
  let picked;
  try {
    picked = await window.showSaveFilePicker({
      suggestedName: `${safeName(song.title)}.euteria`,
      startIn: cur.handle,
      types: [{ description: tr("EUTERIA project"), accept: { "application/x-euteria": [".euteria"] } }],
    });
  } catch (error) {
    if (error && error.name === "AbortError") return;
    reportSave(tr("The save dialog could not open: {error}", { error: (error && error.message) || error }), "error", 0);
    return;
  }
  if (await picked.isSameEntry(cur.handle)) return;
  await saveSong({ renameTo: picked });
}

// One Save at a time (3.3.2): a Save asked while one runs (a second click,
// Ctrl+S, Save in the window of Library) gets that one's result.
function saveSong(options) {
  if (app.saveRun) return app.saveRun;
  const run = saveNow(options);
  app.saveRun = run;
  const done = () => {
    if (app.saveRun === run) app.saveRun = null;
  };
  run.then(done, done);
  return run;
}

// Resolves with how it was saved ("library", "file", "new-file", "copy"),
// or false. quiet: no message when it worked. made: the project just shared
// (projectNow()), saved as it is. renameTo: the file chosen in the save
// dialog of Rename… (renameWithDialog()), which takes the project's place.
async function saveNow({ quiet = false, made = null, renameTo = null } = {}) {
  const song = player.song;
  const cur = app.current;
  if (!song || !cur || player.busy || app.saving) return false;
  if (recording.busy) {
    notice(recording.recording ? tr("Stop recording first, then save.") : tr("Wait a moment: the take is being prepared."), "", 4000);
    return false;
  }
  editor.commitInput();
  // Saving… from the click on (3.3.2): what needs the click, below, may take
  // a moment, and Save is not asked twice meanwhile.
  app.saving = true;
  scheduleUi();
  const say = (text, kind) => quiet || reportSave(text, kind);
  // The project's name is its file's too (in the library, its entry's; a
  // copy's).
  const wanted = `${safeName(song.title)}.euteria`;
  const told = (m) => (quiet && m.kind === "ok") || reportSave(m.text, m.kind, m.ms, m.action || null);
  let mode = saveMode();
  let target = null;
  let rename = null;
  let replaces = null; // the file the one chosen replaces
  let ready = false; // from here on the writing below sees to app.saving
  try {
    // What needs the click comes first: the permission to write, the place,
    // the file's new name.
    if (mode === "file" && !(await writePermission(cur.handle))) {
      mode = "copy";
      reportSave(tr("EUTERIA may not write the file: a copy is downloaded instead."));
    }
    if (mode === "file" && !renameTo && cur.handle.name !== wanted) rename = await renameFile(cur.handle, wanted);
    // The rename refused (or the list of the songs opened silent): the save
    // dialog, in the file's folder with the new name. Confirmed, the project
    // is written there and the old file removed (a rename in two steps); not,
    // it is saved where it is, and not asked again for that name until the
    // page is opened again.
    const askKey = rename && `${cur.handle.name}|${wanted}`;
    if (rename && !rename.moved && "showSaveFilePicker" in window && app.renameDeclined.has(askKey)) rename = { why: "declined", id: rename.id };
    else if (rename && !rename.moved && "showSaveFilePicker" in window) {
      try {
        const picked = await window.showSaveFilePicker({
          suggestedName: wanted,
          startIn: cur.handle,
          types: [{ description: tr("EUTERIA project"), accept: { "application/x-euteria": [".euteria"] } }],
        });
        // The same file chosen: saved where it is, under its name.
        if (await picked.isSameEntry(cur.handle)) {
          app.renameDeclined.add(askKey);
          rename = { why: "declined", id: rename.id };
        } else {
          target = picked;
          replaces = cur.handle;
          mode = "new-file";
        }
      } catch (error) {
        if (error && error.name === "AbortError") {
          app.renameDeclined.add(askKey);
          rename = { why: "declined", id: rename.id };
        }
      }
    }
    if (renameTo && mode === "file") {
      target = renameTo;
      replaces = cur.handle;
      mode = "new-file";
    }
    if (mode === "new-file" && !target) {
      try {
        target = await window.showSaveFilePicker({
          id: "euteria-songs",
          suggestedName: `${safeName(song.title)}.euteria`,
          types: [{ description: tr("EUTERIA project"), accept: { "application/x-euteria": [".euteria"] } }],
        });
      } catch (error) {
        if (error && error.name === "AbortError") return false;
        mode = "copy";
      }
    }
    ready = true;
  } finally {
    if (!ready) {
      app.saving = false;
      scheduleUi();
    }
  }
  try {
    await recording.ready(); // the takes recorded, as MP3
    const file = cur.file;
    const takes = recording.takes;
    if (isAudioSong(song)) {
      // An audio file: a new project around it (and its takes).
      const member = audioMember(file);
      const manifest = made
        ? made.manifest
        : newProjectManifest({ id: newProjectId(), title: song.title, fileName: file.name, member, grid: app.grid, state: practiceState(), takes, analysis: app.analysis });
      const id = manifest.project_id;
      const blob = made ? made.blob : await buildProject([
        { name: "manifest.json", data: manifestBytes(manifest) },
        { name: member, data: file, crc: cur.ready && cur.ready.file === file ? cur.ready.crc : null },
        ...recording.membersToAdd(),
      ]);
      const name = `${safeName(song.title)}.euteria`;
      if (mode === "library") {
        const entry = library.get(cur.entryId);
        await library.replace(entry, blob, name, "project");
        const saved = await library.file(library.get(cur.entryId));
        await checkSaved(saved, id);
        savedInPlace(saved, manifest);
        say(tr("Saved: the song is now an EUTERIA project, with its bars and chords."), "ok");
        return mode;
      } else if (mode === "new-file") {
        const w = await target.createWritable();
        try {
          await w.write(blob);
          await w.close();
        } catch (error) {
          await w.abort().catch(() => {});
          throw error;
        }
        const saved = await target.getFile();
        await checkSaved(saved, id);
        cur.handle = target;
        cur.source = "file";
        savedInPlace(saved, manifest);
        keepRecent(target, { title: song.title, size: saved.size });
        say(tr("Saved in {name}.", { name: saved.name }), "ok");
        return mode;
      }
      downloadBlob(blob, name);
      editor.saved(false);
      recording.saved(false);
      stepsSaved(false);
      rememberSettings();
      say(tr("Downloaded: {name}.", { name }), "ok");
      return "copy";
    }
    // A project: its manifest.json rewritten; the whole file written again
    // if takes were recorded or deleted, or stems or the Original Track
    // deleted (or brought back).
    const manifest = made ? made.manifest : withBase(savedManifest(song.manifest, app.grid, practiceState(), takes, app.analysis, song.title));
    const bytes = manifestBytes(manifest);
    const zip = await openZip(file);
    // What the Save takes out of the file and what it puts in; first, the
    // audio of what it takes out that an undo may bring back.
    if (mode !== "copy" && baseDrop().length) await keepBaseAudio(zip);
    const base = baseAdd();
    if (!base) throw new Error(tr("Its file could not be read: open the song again."));
    const edits = { manifestBytes: bytes, drop: [...recording.dropMembers, ...baseDrop()], add: [...recording.membersToAdd(), ...base] };
    if (mode === "new-file") {
      // A project made here, saved for the first time where the user chooses.
      const blob = made ? made.blob : composeEdited(file, await zipLayout(zip), edits);
      const w = await target.createWritable();
      try {
        await w.write(blob);
        await w.close();
      } catch (error) {
        await w.abort().catch(() => {});
        throw error;
      }
      const saved = await target.getFile();
      await checkSaved(saved, manifest.project_id);
      cur.handle = target;
      cur.source = "file";
      savedInPlace(saved, manifest);
      // A rename in two steps: the old file goes once the new one is read
      // back whole, and the new one takes its place in the songs opened.
      let kept = null;
      if (replaces) {
        try {
          await replaces.remove();
        } catch (_) {
          kept = replaces.name;
        }
      }
      keepRecent(target, { title: song.title, size: saved.size, id: (rename && rename.id) || null, replaces });
      if (!replaces) say(tr("Saved in {name}.", { name: saved.name }), "ok");
      else if (!kept) say(tr("Saved: the file is now {name}.", { name: saved.name }), "ok");
      else reportSave(tr("Saved in {name}. The old file, {old}, could not be deleted: delete it in its folder if you like.", { name: saved.name, old: kept }), "", 12000);
      return mode;
    }
    if (recording.rewrite || baseChanged()) {
      const blob = made ? made.blob : composeEdited(file, await zipLayout(zip), edits);
      if (mode === "library") {
        const entry = library.get(cur.entryId);
        await library.replace(entry, blob, wanted, "project");
        const saved = await library.file(library.get(cur.entryId));
        await checkSaved(saved, manifest.project_id);
        savedInPlace(saved, manifest);
        say(tr("Saved."), "ok");
      } else if (mode === "file") {
        const w = await cur.handle.createWritable();
        try {
          await w.write(blob);
          await w.close();
        } catch (error) {
          await w.abort().catch(() => {});
          throw error;
        }
        told(await savedInFile(manifest, rename));
      } else {
        const name = wanted;
        downloadBlob(blob, name);
        editor.saved(false);
        recording.saved(false);
        app.baseKept = baseNow(); // in the copy (the song's file still has them all)
        stepsSaved(false);
        rememberSettings();
        say(tr("Downloaded a copy with the changes: {name}.", { name }), "ok");
      }
      return mode;
    }
    if (mode === "library") {
      const entry = library.get(cur.entryId);
      const { at, bytes: tail } = await manifestPatch(zip, bytes);
      await library.patch(entry, at, tail);
      if (entry.name !== wanted) library.update(cur.entryId, { name: wanted });
      const saved = await library.file(library.get(cur.entryId));
      await checkSaved(saved, manifest.project_id);
      savedInPlace(saved, manifest);
      say(tr("Saved."), "ok");
    } else if (mode === "file") {
      const { at, bytes: tail } = await manifestPatch(zip, bytes);
      const w = await cur.handle.createWritable({ keepExistingData: true });
      try {
        await w.truncate(at);
        await w.write({ type: "write", position: at, data: tail });
        await w.close();
      } catch (error) {
        await w.abort().catch(() => {});
        throw error;
      }
      told(await savedInFile(manifest, rename));
    } else {
      const name = wanted;
      downloadBlob(composeEdited(file, await zipLayout(zip), { manifestBytes: bytes }), name);
      editor.saved(false);
      recording.saved(false);
      app.baseKept = baseNow();
      stepsSaved(false);
      rememberSettings();
      say(tr("Downloaded a copy with the changes: {name}.", { name }), "ok");
    }
    return mode;
  } catch (error) {
    const changed = error && error.name === "NotReadableError";
    reportSave(
      changed
        ? tr("The song could not be saved: its file changed since it was opened. Open it again (the edits are kept).")
        : tr("The song could not be saved. {error}", { error: (error && error.message) || error }),
      "error",
      0
    );
    return false;
  } finally {
    app.saving = false;
    scheduleUi();
  }
}

// ----- sharing the project ---------------------------------------------------------------------
//
// Share project sends the song's file as it is now (bars, chords, practice
// settings) with the share sheet: email, WhatsApp, Files, AirDrop. Safari
// opens the share sheet only while the tap is being handled, so the file is
// put together at once, from slices of the song's file (src/zipwrite.js),
// with what that needs read beforehand, when the song opens or is saved:
// where the members of a project lie, the CRC-32 of an audio file. A song of
// the library is saved after. Where the browser cannot share project files
// (Chrome, Edge), a phone downloads the project, a computer saves it in its
// file and says to attach that.

const audioMember = (file) => {
  const ext = extensionOf(file.name);
  return `audio/original.${AUDIO_EXTENSIONS.includes(ext) ? ext : "audio"}`;
};
const isAudioSong = (song) => song.kind === "audio" || !song.manifest;

// Reads what projectNow() needs from the song's file as it is now.
async function prepareShare() {
  const cur = app.current;
  const song = player.song;
  if (!cur || !song) return null;
  const file = cur.file;
  if (cur.ready && cur.ready.file === file) return cur.ready;
  if (cur.preparing && cur.preparing.file === file) return cur.preparing.promise;
  const audio = isAudioSong(song);
  const promise = (async () => {
    // An audio file is read 1 MB at a time, the page kept responsive.
    const ready = audio ? { file, crc: await crc32Blob(file, 1 << 20) } : { file, layout: await zipLayout(await openZip(file)) };
    if (cur.file === file) cur.ready = ready;
    return ready;
  })().catch(() => null);
  cur.preparing = { file, promise };
  const ready = await promise;
  if (cur.preparing && cur.preparing.promise === promise) cur.preparing = null;
  return ready;
}

// After the song opens or is saved, where the share sheet takes projects;
// elsewhere what is needed is read when needed.
function prepareSoon() {
  const cur = app.current;
  const song = player.song;
  if (!cur || !song || shareMode() !== "share") return;
  setTimeout(() => app.current === cur && prepareShare(), isAudioSong(song) ? 300 : 0);
}

// The project as it is now, put together at once: {file, manifest, blob},
// or null while prepareShare() has not read what it needs, or a take is
// still being encoded.
// The project as it is now: {manifest, blob, file}, or null if what it needs
// is not ready. as: {id, title} for a new project (Save as new project).
function projectNow(as = null) {
  const song = player.song;
  const cur = app.current;
  const ready = cur && cur.ready;
  if (!song || !ready || ready.file !== cur.file || recording.busy) return null;
  const add = recording.membersToAdd();
  if (!add) return null;
  const takes = recording.takes;
  const title = as ? as.title : song.title;
  if (isAudioSong(song)) {
    if (ready.crc == null) return null;
    const member = audioMember(cur.file);
    const manifest = newProjectManifest({ id: as ? as.id : newProjectId(), title, fileName: cur.file.name, member, grid: app.grid, state: practiceState(), takes, analysis: app.analysis });
    const blob = composeProject([
      { name: "manifest.json", data: manifestBytes(manifest) },
      { name: member, data: cur.file, crc: ready.crc },
      ...add,
    ]);
    return { manifest, blob, file: new File([blob], `${safeName(title)}.euteria`, { type: "application/zip" }) };
  }
  if (!ready.layout) return null;
  // The stems or the Original Track brought back after a Save took them out
  // of the file: their audio, kept since.
  const base = baseAdd();
  if (!base) return null;
  const manifest = withBase(savedManifest(song.manifest, app.grid, practiceState(), takes, app.analysis, title));
  if (as) manifest.project_id = as.id;
  const blob = composeEdited(cur.file, ready.layout, { manifestBytes: manifestBytes(manifest), drop: [...recording.dropMembers, ...baseDrop()], add: [...add, ...base] });
  return { manifest, blob, file: new File([blob], `${safeName(title)}.euteria`, { type: "application/zip" }) };
}

// ----- new projects: an empty one, or the song saved as a new project ------------------

// The name asked in a small window: resolves with it, or null.
function askName({ title, hint = "", ok, value = "" }) {
  const dialog = $("name-dialog");
  const input = $("name-input");
  $("name-title").textContent = title;
  $("name-hint").textContent = hint;
  $("name-ok").textContent = ok;
  input.value = value;
  $("name-ok").disabled = !value.trim();
  return new Promise((resolve) => {
    const done = () => {
      dialog.removeEventListener("close", done);
      const name = input.value.trim().replace(/\s+/g, " ").slice(0, 120);
      resolve(dialog.returnValue === "ok" && name ? name : null);
    };
    dialog.returnValue = "";
    dialog.addEventListener("close", done);
    dialog.showModal();
    input.focus();
    input.select();
  });
}

// "New project", or "New project 2"…: a name not taken in the library or
// among the recent songs.
async function freshName(base) {
  const list = library ? library.list() : await listRecent();
  const taken = new Set(list.map((e) => String(e.title || "").toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base} ${n}`.toLowerCase())) return `${base} ${n}`;
}

const EMPTY_BPM = 120;
const EMPTY_BARS = 16; // the length of an empty project, before a take makes it longer

// A project with no audio, to record into: a grid at 120 BPM in 4/4 for the
// metronome and the chords, 16 bars long until a take goes past them. On the
// phone it goes in the library at once; on a computer Save asks where.
async function newEmptyProject() {
  if (player.busy || app.adding || app.saving) return;
  if (!(await confirmLeave())) return;
  const name = await askName({
    title: tr("New empty project"),
    hint: tr("A project with no audio, to record into: Rec records, with the metronome if you like, and the project gets longer as you play."),
    ok: tr("Create"),
    value: await freshName(tr("New project")),
  });
  if (!name) return;
  const length = (EMPTY_BARS * 4 * 60) / EMPTY_BPM;
  const grid = newGrid(EMPTY_BPM, "4/4", length);
  const state = { rate: 1, semitones: 0, cents: 0, loop: null, gridVisible: true, tracks: [] };
  const manifest = emptyProjectManifest({ id: newProjectId(), title: name, grid, state, length });
  const blob = await buildProject([{ name: "manifest.json", data: manifestBytes(manifest) }]);
  const file = new File([blob], `${safeName(name)}.euteria`, { type: "application/zip" });
  if (!library) {
    await openSong(file, { source: "file", created: true });
    return;
  }
  app.adding = true;
  renderLibrary();
  let entry = null;
  try {
    entry = await library.add(file, "project");
    app.persisted = await requestPersistence();
  } catch (error) {
    notice((error && error.message) || String(error), "error");
  }
  app.adding = false;
  renderLibrary();
  if (entry) await openEntry(entry, true);
}

// Save as new project: the song as it is now, with a new name, in a new
// project; the song goes on as that project, and the one saved before stays
// as it was saved (its changes not saved go with the copy).
async function saveAsNew() {
  const song = player.song;
  const cur = app.current;
  if (!song || !cur || player.busy || app.saving || app.sharing) return;
  if (recording.busy) {
    notice(recording.recording ? tr("Stop recording first, then save.") : tr("Wait a moment: the take is being prepared."), "", 4000);
    return;
  }
  editor.commitInput();
  const name = await askName({
    title: tr("Save as new project"),
    hint: tr("The song as it is now, in a new project with this name. You go on working on the new one; the one saved before stays as it was saved."),
    ok: tr("Save"),
    value: tr("{title} (copy)", { title: song.title }),
  });
  if (!name) return;
  const fileName = `${safeName(name)}.euteria`;
  let target = null;
  if (!library && "showSaveFilePicker" in window) {
    try {
      target = await window.showSaveFilePicker({
        id: "euteria-songs",
        suggestedName: fileName,
        types: [{ description: tr("EUTERIA project"), accept: { "application/x-euteria": [".euteria"] } }],
      });
    } catch (error) {
      if (error && error.name === "AbortError") return;
    }
  }
  app.saving = true;
  scheduleUi();
  try {
    await prepareShare();
    await recording.ready();
    const made = projectNow({ id: newProjectId(), title: name });
    if (!made) throw new Error(tr("Its file could not be read: open the song again."));
    // The new project has not the stems or the Original Track deleted: their
    // audio, from the project saved before, for an undo that brings them back.
    if (baseDrop().length) await keepBaseAudio(await openZip(cur.file));
    const oldKey = cur.key;
    if (library) {
      const estimate = await storageEstimate();
      if (estimate && estimate.quota && estimate.quota - estimate.usage < made.blob.size * 1.05 + 5e6) {
        throw new Error(tr("There is not enough space for {name} ({size}). Delete songs you no longer need, or free some space on the device.", { name: fileName, size: fmtSize(made.blob.size) }));
      }
      const entry = await library.add(new File([made.blob], fileName, { type: "application/zip" }), "project");
      const saved = await library.file(entry);
      await checkSaved(saved, made.manifest.project_id);
      steps.absorb(() => (song.title = name)); // the new project's name, not a step
      cur.source = "library";
      cur.entryId = entry.id;
      cur.created = false;
      savedInPlace(saved, made.manifest);
    } else if (target) {
      const w = await target.createWritable();
      try {
        await w.write(made.blob);
        await w.close();
      } catch (error) {
        await w.abort().catch(() => {});
        throw error;
      }
      const saved = await target.getFile();
      await checkSaved(saved, made.manifest.project_id);
      steps.absorb(() => (song.title = name));
      cur.handle = target;
      cur.source = "file";
      cur.created = false;
      savedInPlace(saved, made.manifest);
      keepRecent(target, { title: name, size: saved.size });
    } else {
      downloadBlob(made.blob, fileName);
      reportSave(tr("Downloaded: {name}. Open it to go on with the new project.", { name: fileName }), "ok");
      return;
    }
    // The song saved before: as it was saved, its changes gone with the copy.
    if (oldKey && oldKey !== cur.key) forgetSettings(oldKey);
    showTitle();
    renderLibrary();
    reportSave(tr("Saved as a new project: {name}.", { name }), "ok");
  } catch (error) {
    reportSave(tr("The song could not be saved. {error}", { error: (error && error.message) || error }), "error", 0);
  } finally {
    app.saving = false;
    scheduleUi();
  }
}

// The same, waiting for what it needs.
async function projectFile() {
  await prepareShare();
  await recording.ready();
  const made = projectNow();
  if (!made) throw new Error(tr("Its file could not be read: open the song again."));
  return made.file;
}

function shareProject() {
  const song = player.song;
  const cur = app.current;
  if (!song || !cur || app.saving || app.sharing || player.busy || recording.busy) return;
  editor.commitInput();
  const mode = shareMode();
  if (mode === "explain") {
    explainSharing();
    return;
  }
  if (mode === "download") {
    downloadProject();
    return;
  }
  let made = null;
  try {
    made = projectNow();
  } catch (_) {}
  if (made) sendProject(made); // the share sheet opens during this tap
  else sendWhenReady();
}

// The share sheet, then the song of the library saved. The share sheet
// copies the file as it opens: should it stay open long (or never answer,
// as on older iPhones), the song is saved all the same after a while. late:
// the tap may no longer count (Safari then asks for another one).
const SHARE_SAVE_MS = 15000;
async function sendProject(made, late = false) {
  const cur = app.current;
  const inLibrary = cur.source === "library" && !!library;
  app.sharing = true;
  scheduleUi();
  let settled = false;
  const shared = navigator.share({ files: [made.file], title: player.song.title }).then(
    () => ((settled = true), null),
    (e) => ((settled = true), e || new Error("unknown error"))
  );
  let error = await Promise.race([shared, new Promise((r) => setTimeout(() => r(null), SHARE_SAVE_MS))]);
  app.sharing = false;
  if (late && settled && error && error.name === "NotAllowedError") {
    scheduleUi();
    reportSave(tr("The project is ready: tap Share project again to send it."));
    return;
  }
  // Refused although asked during the tap: a browser that cannot share
  // project files (as Chrome, should one pass for another): Download project.
  const refused = !late && !ios && !!error && error.name === "NotAllowedError";
  if (refused) shareSheet = false;
  scheduleUi();
  let saved = false;
  if (inLibrary && app.current === cur) {
    saved = !!(await saveSong({ quiet: true, made }));
    if (!saved) return; // saveSong says why
    if (!settled) reportSave(tr("Saved."), "ok"); // the share sheet still open
  }
  if (!settled) error = await shared;
  reportShare(error, saved, refused);
}

function reportShare(error, saved, refused = false) {
  const again = !refused && !!error && error.name === "NotAllowedError"; // the tap no longer counted
  const failed = !!error && !again && error.name !== "AbortError"; // AbortError: closed without sending
  const shared = !error && !refused;
  let text = refused
    ? tr("This browser cannot share project files: Download project saves the song's file instead.")
    : again
      ? tr("Tap Share project again to send it.")
      : failed
        ? tr("The project could not be shared. {error}", { error: error.message || error })
        : error
          ? ""
          : tr("Shared.");
  if (saved) text = shared ? tr("Saved and shared.") : tr("Saved. {text}", { text }).trim();
  if (text) reportSave(text, failed ? "error" : again ? "" : "ok", failed ? 0 : 6000);
  if (shared) countEvent("project-shared");
}

// Tapped before the song's file was read (just opened): read it, then try.
async function sendWhenReady() {
  app.sharing = true;
  scheduleUi();
  let made = null;
  let why = tr("its file could not be read. Open the song again.");
  try {
    await prepareShare();
    try {
      await recording.ready();
    } catch (error) {
      why = error.message;
      throw error;
    }
    made = projectNow();
  } catch (_) {}
  app.sharing = false;
  scheduleUi();
  if (!made) {
    reportSave(tr("The project could not be put together: {why}", { why }), "error", 0);
    return;
  }
  sendProject(made, true);
}

// A phone whose browser cannot share project files: the project downloaded.
async function downloadProject() {
  const cur = app.current;
  try {
    if (cur.source === "library" && library) {
      if (!(await saveSong({ quiet: true }))) return;
      const entry = library.get(cur.entryId);
      if (!entry) return;
      downloadBlob(new File([await library.file(entry)], entry.name, { type: "application/zip" }), entry.name);
      reportSave(tr("Saved and downloaded: {name}.", { name: entry.name }), "ok");
      countEvent("project-downloaded");
      return;
    }
    const file = await projectFile();
    downloadBlob(file, file.name);
    reportSave(tr("Downloaded: {name}.", { name: file.name }), "ok");
    countEvent("project-downloaded");
  } catch (error) {
    reportSave(tr("The project could not be downloaded. {error}", { error: (error && error.message) || error }), "error", 0);
  }
}

// A computer: Share project is for smartphones; here the project file saved
// is shared with the app wanted.
function explainSharing() {
  const song = player.song;
  let text;
  if (isAudioSong(song)) {
    text = tr(
      "Share project works on smartphones. On a computer, save the song with Save, at the top right (it becomes an EUTERIA project, .euteria), then share that file with the app you want: email, WhatsApp and so on."
    );
  } else {
    text = tr("Share project works on smartphones. On a computer, share the project file you saved ({name}) with the app you want: email, WhatsApp and so on.", { name: app.current.name });
    if (songDirty()) {
      text += ` ${recording.dirty || retitled() ? tr("Save first, at the top right: the changes are not in the file yet.") : tr("Save first, at the top right: the changes to the bars and chords are not in the file yet.")}`;
    }
  }
  reportSave(text, "", 15000);
}

// ----- the version, updating the app -----------------------------------------------------------
//
// The Update button looks for a new version (version.js, fetched again from
// the site) and switches to it at once: the service worker is renewed, then
// the page loads again. The edits and the settings of the open song are kept.

let lastCheck = 0;

async function latestVersion() {
  const response = await fetch("version.js", { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const m = /EUTERIA_VERSION\s*=\s*"([^"]+)"/.exec(await response.text());
  if (!m) throw new Error("no version in version.js");
  return m[1];
}

let shownLatest = null; // the newest version found, as the Update button says
function showUpdate(latest) {
  shownLatest = latest;
  const b = $("update");
  const newer = !!latest && latest !== VERSION;
  b.classList.toggle("available", newer);
  b.title = newer
    ? tr("Version {latest} is available: update now (this is {version})", { latest, version: VERSION })
    : tr("EUTERIA {version}: look for a new version and switch to it", { version: VERSION });
}

async function checkForUpdate() {
  if (!VERSION || Date.now() - lastCheck < UPDATE_CHECK_MS) return;
  lastCheck = Date.now();
  try {
    showUpdate(await latestVersion());
  } catch (_) {}
}

// The new service worker, once it has kept the new version (at most 15 s).
async function renewServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return;
    await reg.update();
    if (!reg.installing && !reg.waiting) return;
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 15000);
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true }
      );
    });
  } catch (_) {}
}

async function updateApp() {
  const button = $("update");
  if (button.disabled) return;
  button.disabled = true;
  try {
    let latest;
    try {
      latest = await latestVersion();
    } catch (_) {
      notice(tr("EUTERIA cannot look for a new version now: there is no connection."), "error", 5000);
      return;
    }
    lastCheck = Date.now();
    showUpdate(latest);
    if (latest === VERSION) {
      notice(tr("EUTERIA is up to date: version {version}.", { version: VERSION }), "ok", 4000);
      return;
    }
    if (!(await confirmLeave())) return;
    notice(tr("Updating EUTERIA to version {version}…", { version: latest }));
    rememberSettings();
    await renewServiceWorker();
    leaving = true;
    location.reload();
  } finally {
    button.disabled = false;
  }
}

// ----- the visit counter -------------------------------------------------------------------
//
// Five taps on the version number leave this device out of the visit
// counter (its owner's own use), or count it again (app/counter.js).

let versionTaps = 0;
let versionTapAt = 0;
function versionTapped() {
  const now = Date.now();
  versionTaps = now - versionTapAt < 1500 ? versionTaps + 1 : 1;
  versionTapAt = now;
  if (versionTaps < 5) return;
  versionTaps = 0;
  const on = toggleCounting();
  showCounting();
  notice(on ? tr("This device is counted again by the visit counter.") : tr("This device is no longer counted by the visit counter."), "ok", 5000);
}

function showCounting() {
  $("app-version").title = counted() ? "" : tr("This device is not counted by the visit counter");
}

// ----- updating the page -------------------------------------------------------------------

let uiQueued = false;
function scheduleUi() {
  if (uiQueued) return;
  uiQueued = true;
  requestAnimationFrame(() => {
    uiQueued = false;
    updateUi();
  });
}
player.onupdate = scheduleUi;

function updateUi() {
  const song = player.song;
  // The song grew (a take recorded past its end) or went back: the tracks
  // and the timeline are drawn again, the grid fitted to it.
  if (song && app.shownDuration !== undefined && app.shownDuration !== song.duration && app.view === "player") {
    renderPlayer(app.timeline.getView()); // and updateUi() again
    return;
  }
  const busy = !!player.busy;
  const ready = !!song && !busy;
  // While a take is recorded, nothing moves the song under it.
  const locked = player.recording;
  const takesBusy = recording.busy;
  for (const id of ["play", "stop", "back5", "fwd5", "seek"]) $(id).disabled = !ready || (locked && (id === "back5" || id === "fwd5" || id === "seek"));
  const play = $("play");
  const playIcon = player.playing ? "pause" : "play";
  setIcon(play, playIcon);
  play.classList.toggle("playing", player.playing);
  play.setAttribute("aria-label", player.playing ? tr("Pause") : tr("Play"));
  const duration = song ? song.duration : 0;
  if (!app.seeking) {
    $("time-now").textContent = fmtTime(app.scrub ?? player.position, true);
    $("seek").value = duration > 0 ? String(Math.round((player.position / duration) * 1000)) : "0";
  }
  $("time-total").textContent = fmtTime(duration);

  for (const row of app.rows) {
    const t = player.track(row.key);
    if (!t) continue;
    row.toggle.classList.toggle("on", t.on);
    row.toggle.setAttribute("aria-pressed", String(t.on));
    row.toggle.disabled = busy;
    const v = gainToSlider(t.gain);
    row.volume.set(v);
    row.volume.disable(busy);
    if (row.slider) {
      if (+row.slider.value !== v) row.slider.value = String(v);
      row.slider.disabled = busy;
    }
    if (row.sync) {
      row.sync.set(t.take.syncMs);
      row.sync.disable(busy || takesBusy);
      row.del.disabled = busy || takesBusy;
    }
    if (!phone) {
      app.timeline.setRowOn(row.key, t.on);
      if (t.take) app.timeline.setRowOffset(row.key, t.start / player.context.sampleRate);
    }
  }
  if (song) {
    app.timeline.setLoop(player.loop);
    app.timeline.setPosition(player.position, player.playing);
  }
  if (lyricsPanel) lyricsPanel.render();
  renderStage(); // the tracks or the lyrics (3.12.0)
  if (lyricsSheet) lyricsSheet.render(); // the bar playing lit, the word sung (3.10.0)
  renderChartLyrics();
  // The grid shown or hidden: the eye beside Bars and chords.
  const hasGrid = !!(song && app.grid.bars.length);
  // While the tempo is being found, the grid waits for it.
  $("grid-eye").disabled = detection.running;
  $("grid-view").hidden = !hasGrid;
  renderNotation();
  const eye = $("grid-eye");
  setIcon(eye, app.gridVisible ? "eye" : "eyeClosed");
  eye.setAttribute("aria-pressed", String(app.gridVisible));
  eye.title = app.gridVisible ? tr("The grid is shown: click to hide it") : tr("The grid is hidden: click to show it");
  const bigEye = $("bars-eye");
  setAttr(bigEye, "aria-pressed", String(app.gridVisible));
  setAttr(bigEye, "title", eye.title);
  bigEye.disabled = detection.running;
  // The same eye beside DO RE MI… (a computer, 2.17), and beside the time
  // scale while the bars and chords are hidden, their lanes with them.
  for (const [id, shown] of [
    ["lane-eye", hasGrid && app.gridVisible],
    ["ruler-eye", hasGrid && !app.gridVisible],
  ]) {
    const b = $(id);
    b.hidden = !shown;
    if (!shown) continue;
    const name = app.gridVisible ? "eye" : "eyeClosed";
    if (b.dataset.icon !== name) {
      setIcon(b, name);
      b.dataset.icon = name;
    }
    setAttr(b, "aria-pressed", String(app.gridVisible));
    setAttr(b, "title", eye.title);
    b.disabled = detection.running;
  }
  $("bars-view-group").hidden = !hasGrid;
  // Deselect beside Bars, while a stretch is chosen there with the loop off.
  $("deselect-range").hidden = !(song && app.timeline.range && !player.loop.on);
  // Under the timeline (the phone): nothing over the waveforms, and why first
  // (no bars yet, or hidden); how to use it. A computer has them in Shortcuts
  // and in the tabs (2.14).
  if (phone) {
    const state = !song ? "" : !hasGrid ? HINTS.noGrid() : !app.gridVisible ? HINTS.hidden() : "";
    const hint = state ? `${state} ${HINTS.view()}` : (editor.on && song ? HINTS.edit : HINTS.view)();
    if ($("tl-hint").textContent !== hint) $("tl-hint").textContent = hint;
  }
  editor.refresh();
  // Separating the instruments (a song without stems, on a computer); once the
  // song has its stems, the button stays, grey.
  const sep = $("separate");
  const separable = !phone && !!song && separation.applicable;
  const separated = !phone && !!song && player.anyStems;
  sep.hidden = !(separable || separated);
  if (separable) {
    sep.disabled = !separation.supported || separation.running || busy || takesBusy;
    sep.classList.toggle("running", separation.running);
    const label = separation.running ? tr("Separating…") : tr("Separate instruments");
    if (sep.textContent !== label) sep.textContent = label;
    const title = separation.supported ? tr("Separate the six instruments of this song and save them with it in an EUTERIA project (.euteria)") : separation.reason;
    if (sep.title !== title) sep.title = title;
  } else if (separated) {
    sep.disabled = true;
    sep.classList.remove("running");
    const label = tr("Separate instruments");
    if (sep.textContent !== label) sep.textContent = label;
    const title = tr("The instruments of this song are separated already.");
    if (sep.title !== title) sep.title = title;
  }
  if (song && !ownAudio()) {
    const note = tr("This project has no audio of its own: Rec records a take, with the metronome if you like, and the project gets longer as you play.");
    if ($("tracks-note").textContent !== note) $("tracks-note").textContent = note;
  } else if (song && !player.anyStems) {
    const note = phone
      ? tr("This song has no separate instruments: tempo, key and loop work on the whole song. To separate them, open it in EUTERIA on a computer, with Chrome or Edge.")
      : separation.supported
        ? tr("This song has no separate instruments yet: Separate instruments makes the six stems, and saves them with the song in an EUTERIA project (.euteria).")
        : `${tr("This song has no separate instruments: tempo, key and loop work on the whole song.")} ${separation.reason}`.trim();
    if ($("tracks-note").textContent !== note) $("tracks-note").textContent = note;
  }
  separation.refresh();
  $("all-stems").disabled = !ready;
  $("original-only").disabled = !ready;

  const f = app.fields;
  const tempo = Math.round(player.rate * 100);
  f.tempo.set(tempo);
  renderTempoFound();
  f.tempo.disable(!song || locked);
  if (f.tempoSlider) {
    if (+f.tempoSlider.value !== tempo) f.tempoSlider.value = String(tempo);
    f.tempoSlider.disabled = !song || locked;
  }
  f.key.set(player.semitones);
  f.key.disable(!song || locked);
  f.tuning.set(player.cents);
  f.tuning.disable(!song || locked);
  renderTuning(song, locked);
  // The metronome: as songDefaults() with every song that opens, the speed
  // trainer off; its tempo follows the grid again when the grid's tempo,
  // anchor or meter change; its clicks made again when the grid or the beats
  // found change.
  if (metroFor.song !== song && song) {
    // Off, the count-in Auto, the count-in only, no silent bars.
    songDefaults(metro);
    trainer.on = false;
    trainerPasses = 0;
  }
  const tempoKey = song ? gridTempoKey(app.grid) : "";
  if (tempoKey !== metroTempoKey) {
    metroTempoKey = tempoKey;
    metroFollow = true;
  }
  if (metroFor.song !== song || metroFor.grid !== app.grid || metroFor.analysis !== app.analysis) {
    metroFor = { song, grid: app.grid, analysis: app.analysis };
    pushMetronome(true);
  }
  renderMetronome();
  renderTrainer();
  // Detect tempo and Detect chords: on a computer that can find them, or with
  // what the song kept from an earlier detection. Not on the phone, which
  // plays the projects a computer prepared (app/detect.js).
  const findBpm = $("find-bpm");
  findBpm.hidden = phone || !song || !ownAudio() || !(detection.supported || hasBeats(app.analysis));
  findBpm.disabled = !song || locked || detection.running;
  const findChordsBtn = $("find-chords");
  findChordsBtn.hidden = phone || !song || !ownAudio() || !(detection.supported || (hasChords(app.analysis) && (app.grid.bars.length > 0 || hasBeats(app.analysis))));
  findChordsBtn.disabled = !song || locked || detection.running;
  // 3.4.0: from the playhead, once it is past the first bar.
  const here = !!song && detectFrom() !== null;
  const barHere = here ? barNumberAt(player.position) : 0;
  setText(findBpm, here ? tr("Detect tempo from here") : tr("Detect tempo"));
  setAttr(findBpm, "title", here ? tr("Find the tempo from bar {bar} on: the grid before it stays as it is", { bar: barHere }) : tr("Find the tempo of the song and make the grid of its bars"));
  setText(findChordsBtn, here ? tr("Detect chords from here") : tr("Detect chords"));
  setAttr(findChordsBtn, "title", here ? tr("Find the chords from bar {bar} on: the bars before it keep theirs", { bar: barHere }) : tr("Find the chords of the song and write them in the bars"));
  // The chords shown, and typed, moved by their shift (3.14.0; 3.5.0: by the
  // key with Transpose chords on, as written off).
  const chordShift = app.chordShift;
  app.timeline.setChordShift(chordShift);
  editor.setShift(chordShift, player.semitones, app.chordsKey);
  const keyChords = $("key-chords");
  if (keyChords.checked !== app.chordsKey) keyChords.checked = app.chordsKey;
  keyChords.disabled = !song;

  const lp = player.loop;
  const quick = $("loop-quick");
  quick.classList.toggle("on", lp.on);
  quick.setAttribute("aria-pressed", String(lp.on));
  quick.disabled = !song || locked;
  recording.refresh();

  // Export MP3 works with any song: the Original Track alone too, with its tempo, key or
  // volume changed (player.exportMp3 says so when it is not).
  $("export").disabled = !ready || takesBusy;
  $("export").textContent = player.busy === "exporting" ? tr("Exporting…") : tr("Export MP3");
  renderChart();
  const exportHint = EXPORT_HINT();
  if ($("export-hint").textContent !== exportHint) $("export-hint").textContent = exportHint;
  $("key-hint").hidden = !!song && !player.hasStems;

  // The clips: their tools in the tab Tracks, on a computer.
  const clipsOff = !ready || locked || !app.timeline.clipSel.length;
  $("clip-cut").disabled = clipsOff;
  $("clip-copy").disabled = clipsOff || app.copying;
  $("clip-delete").disabled = clipsOff;
  // Paste: what Copy took (in this song or another), named in its tip.
  const paste = $("clip-paste");
  paste.disabled = !ready || locked || takesBusy || app.saving || !app.clipboard;
  const pasteKeys = MAC ? "⌘V" : "Ctrl+V";
  setAttr(paste, "title", app.clipboard ? tr("Paste {what} at the playhead ({keys})", { what: clipboardName(), keys: pasteKeys }) : tr("Paste at the playhead ({keys}): copy clips first", { keys: pasteKeys }));

  // Undo and Redo: not while the song opens, is exported or saved, or a take
  // is recorded.
  const stepsOff = !song || busy || app.saving || takesBusy;
  $("undo").disabled = stepsOff || !steps.canUndo;
  $("redo").disabled = stepsOff || !steps.canRedo;

  // Save, at the top right, and Share project.
  const save = $("save-top");
  const saveText = app.saving ? tr("Saving…") : tr("Save");
  if (save.textContent !== saveText) save.textContent = saveText;
  save.disabled = !song || busy || app.saving || takesBusy;
  save.classList.toggle("dirty", songDirty());
  const saveTip = song ? saveTitle() : tr("Save");
  if (save.title !== saveTip) save.title = saveTip;
  const shareProj = $("share-song");
  const shareWay = shareMode();
  const inLibrary = !!app.current && app.current.source === "library";
  const shareText = app.sharing ? tr("Sharing…") : shareWay === "download" ? tr("Download project") : tr("Share project…");
  if (shareProj.textContent !== shareText) shareProj.textContent = shareText;
  shareProj.disabled = !song || busy || app.saving || app.sharing || takesBusy;
  $("save-as").disabled = !song || busy || app.saving || app.sharing || takesBusy;
  // The community (3.3): searched from Song analysis, published from here
  // (bars; 3.5.0: pressed without the performer or who transcribed it, it
  // asks for them, publishCommunity()).
  $("community-search").disabled = !song || busy;
  const publish = $("community-publish");
  publish.disabled = !song || busy || !app.grid.bars.length;
  const publishTip = !song
    ? ""
    : !app.grid.bars.length
      ? tr("This song has no bars yet: the analysis is made of them.")
      : tr("Publish the analysis of this song in the community: its bars, sections and chords, its lyrics and its details, never its audio. It needs the composer and who transcribed it (Song).");
  if (publish.title !== publishTip) publish.title = publishTip;
  // The arrows of the import (3.2): while what it pasted is as it left it.
  const shifting = pasteActive();
  $("paste-shift").hidden = !shifting;
  for (const id of ["shift-bar-back", "shift-beat-back", "shift-beat-on", "shift-bar-on"]) $(id).disabled = !shifting || busy;
  const projectHint =
    shareWay === "share"
      ? inLibrary
        ? tr("Saves the song and sends its file (.euteria), with its bars, chords and practice settings, by email, WhatsApp and so on.")
        : tr("Sends the song's file (.euteria) as it is now, with its bars, chords and practice settings, by email, WhatsApp and so on.")
      : shareWay === "download"
        ? tr("Saves the song and downloads its file (.euteria), with its bars, chords and practice settings: this browser cannot share it.")
        : tr("Share project works on smartphones. On a computer, share the project file you saved (Save, at the top right) with the app you want: email, WhatsApp and so on.");
  if ($("project-hint").textContent !== projectHint) $("project-hint").textContent = projectHint;
  const m = app.projectMessage && performance.now() < app.projectMessage.until ? app.projectMessage : null;
  const status = $("project-status");
  const dirtyText = !songDirty()
    ? ""
    : editor.dirty && tracksDirty()
      ? tr("Changes to the bars and chords, and to the tracks, not saved yet.")
      : editor.dirty
        ? tr("Changes to the bars and chords not saved yet.")
        : tracksDirty()
          ? tr("Changes to the tracks not saved yet.")
          : tr("Changes not saved yet."); // the name, the details, the lyrics (3.9.0)
  const statusText = m ? m.text : dirtyText;
  if (status.textContent !== statusText) status.textContent = statusText;
  const statusClass = `status ${m ? m.kind : dirtyText ? "dirty" : ""}`.trim();
  if (status.className !== statusClass) status.className = statusClass;

  // The song open, on the library screen.
  const showNow = (app.view === "library" || app.view === "welcome") && !!song;
  $("now").hidden = !showNow;
  if (showNow) {
    $("now-title").textContent = song.title;
    $("now-time").textContent = `${fmtTime(player.position)} / ${fmtTime(duration)}`;
    setIcon($("now-play"), playIcon);
    $("now-play").setAttribute("aria-label", player.playing ? tr("Pause") : tr("Play"));
    $("now-play").disabled = !ready;
  }
  renderRibbon();
}

// ----- the ribbon: the tabs of the song's tools ------------------------------------------
//
// Over the song's name (app/ribbon.js): Song analysis, Tempo and key,
// Metronome, Bars and chords, Lyrics (3.9.0; 3.13.0: before Tracks), Tracks,
// Recording, File export and sharing, Help. Each tab
// says what its panel is doing: the tempo and the key changed, the
// metronome on, a take being recorded, a detection, a separation, an
// alignment of the lyrics or an export running.

function renderRibbon() {
  if (!ribbon) return;
  const song = player.song;
  // Lyrics: a computer only (3.10.0; the phone reads the words in their card).
  if ($("lyrics-card").hidden !== phone) $("lyrics-card").hidden = phone;
  ribbon.sync();
  const badge = (tab, text, dot = "") => {
    const el = $(`tab-${tab}`).querySelector(".rtab-badge");
    const hide = !text && !dot;
    if (el.hidden !== hide) el.hidden = hide;
    if (el.textContent !== text) el.textContent = text;
    const name = `rtab-badge${dot ? ` dot ${dot}` : ""}`;
    if (el.className !== name) el.className = name;
  };
  const separating = !!separation && separation.running;
  const pct = separating && isFinite(separation.fraction) ? `${Math.round(separation.fraction * 100)}%` : "";
  badge("analysis", pct, !pct && (separating || (!!detection && detection.running)) ? "busy" : "");
  const changed = [];
  if (song && Math.abs(player.rate - 1) > 1e-6) changed.push(`${Math.round(player.rate * 100)}%`);
  if (song && player.semitones) changed.push(`${fmtSigned(player.semitones)}st`); // semitones
  if (song && player.cents) changed.push(`${fmtSigned(player.cents)}c`); // the fine tuning, cents (2.18)
  badge("tempo", changed.join(" · "));
  badge("metro", "", song && metro.on ? "on" : "");
  badge("record", "", player.recording ? "rec" : "");
  badge("export", "", player.busy === "exporting" ? "busy" : "");
  badge("lyrics", "", lyricsPanel && lyricsPanel.busy ? "busy" : "");
  // The bars and the chords hidden: a closed eye (a computer).
  if (!phone) badge("bars", "", song && app.grid.bars.length && !app.gridVisible ? "eye-off" : "");
  fitTabs();
  // On a computer the help texts of a group are its tooltip.
  if (!phone) {
    for (const g of document.querySelectorAll("#ribbon .rgroup")) {
      const tips = [...g.querySelectorAll(".rtip")].map((e) => e.textContent.trim()).filter(Boolean);
      setAttr(g, "title", tips.join("\n\n"));
    }
  }
}

// Keys (a computer): the keys of the player, in a small window under the button.
function showKeys(on) {
  $("keys-pop").hidden = !on;
  setAttr($("keys-btn"), "aria-expanded", String(on));
}

// The MP3 files exported (a computer): in a small window under their button.
function showExports(on) {
  if (phone) return;
  $("exports-pop").classList.toggle("open", on);
  setAttr($("exports-toggle"), "aria-expanded", String(on));
}

// ----- wiring ---------------------------------------------------------------------------------

function wire() {
  // Library (phone): an audio file or a project, copied into the app.
  for (const id of ["add-label", "add-project-label"]) $(id).addEventListener("click", () => player.unlock());
  for (const id of ["add-input", "add-project-input"]) {
    $(id).addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (file && isAnalysisFile(file)) importAnalysis(file); // into the song open (3.1)
      else if (file) addSong(file);
    });
  }
  if (library) confirmTap($("lib-clear"), () => tr("Tap again to delete every song"), deleteAll);
  confirmTap($("exports-clear"), () => (phone ? tr("Tap again to delete all") : tr("Click again to delete all")), () => deleteExports(songExports()));
  $("back").addEventListener("click", goHome);
  $("save-top").addEventListener("click", () => saveSong());
  $("share-song").addEventListener("click", shareProject);
  $("community-search").addEventListener("click", () => community.openSearch());
  $("community-publish").addEventListener("click", publishCommunity);
  // The arrows of the import (3.2): a bar (chords and sections) or a beat (the chords) earlier or later.
  $("shift-bar-back").addEventListener("click", () => shiftImport(-1, 0));
  $("shift-beat-back").addEventListener("click", () => shiftImport(0, -1));
  $("shift-beat-on").addEventListener("click", () => shiftImport(0, 1));
  $("shift-bar-on").addEventListener("click", () => shiftImport(1, 0));
  $("save-as").addEventListener("click", saveAsNew);
  $("new-project").addEventListener("click", newEmptyProject);
  $("new-project-phone").addEventListener("click", newEmptyProject);
  $("name-input").addEventListener("input", () => {
    $("name-ok").disabled = !$("name-input").value.trim();
  });
  $("now-open").addEventListener("click", () => showView("player"));
  $("now-play").addEventListener("click", () => {
    player.unlock();
    player.toggle();
  });

  // The band of the messages: ✕ closes an error; its button does what it offers.
  $("notice-close").addEventListener("click", () => notice(""));
  $("notice-action").addEventListener("click", () => {
    const action = noticeAction;
    notice("");
    if (action) action.run();
  });

  // Version
  $("update").addEventListener("click", updateApp);
  $("separate").addEventListener("click", () => separation.start());
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && checkForUpdate());

  // Files (computer)
  $("open-audio").addEventListener("click", () => pickFile("audio"));
  $("open-project").addEventListener("click", () => pickFile("project"));
  $("open-input").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (file && isAnalysisFile(file)) importAnalysis(file); // into the song open (3.1)
    else if (file && (await isAudioFile(file))) importAudio(file); // a project of it (3.2)
    else if (file && (await confirmLeave())) openSong(file, { source: "file" });
  });

  // The tools of the song (the ribbon); Keys; the MP3 files exported. A click
  // elsewhere closes the small windows, as Escape does.
  ribbon = new Ribbon({
    tabs: $("ribbon-tabs"),
    panels: $("ribbon"),
    remember: !phone,
    onchange: (tab) => {
      stageFollows(tab);
      scheduleUi();
    },
  });
  wireLyrics();
  $("keys-btn").addEventListener("click", () => showKeys($("keys-pop").hidden));
  $("exports-toggle").addEventListener("click", () => showExports(!$("exports-pop").classList.contains("open")));
  document.addEventListener(
    "pointerdown",
    (e) => {
      const at = (sel) => e.target instanceof Element && !!e.target.closest(sel);
      if (!$("keys-pop").hidden && !at("#keys-pop, #keys-btn")) showKeys(false);
      if ($("exports-pop").classList.contains("open") && !at(".exports-wrap")) showExports(false);
    },
    true
  );

  // The clips (a computer: the tab Tracks); Cut, Copy and Paste of the bars;
  // Shortcuts; how to correct the words.
  labelClipTools();
  labelBarTools();
  renderShortcuts();
  labelLyricsHow();
  window.addEventListener("resize", fitTabs);
  $("clip-cut").addEventListener("click", cutClips);
  $("clip-copy").addEventListener("click", copyClips);
  $("clip-paste").addEventListener("click", pasteClips);
  $("clip-delete").addEventListener("click", deleteClips);

  // Undo and Redo
  setIcon($("undo"), "undo");
  setIcon($("redo"), "redo");
  labelSteps();
  $("undo").addEventListener("click", () => stepBack(true));
  $("redo").addEventListener("click", () => stepBack(false));

  // Transport
  setIcon($("play"), "play");
  setIcon($("now-play"), "play");
  setIcon($("stop"), "stop");
  $("play").addEventListener("click", () => {
    player.unlock();
    player.toggle();
  });
  $("stop").addEventListener("click", () => {
    player.stop();
    revealPlayhead();
  });
  $("back5").addEventListener("click", () => {
    player.skip(-5);
    revealPlayhead();
  });
  $("fwd5").addEventListener("click", () => {
    player.skip(5);
    revealPlayhead();
  });
  const seek = $("seek");
  const seekTime = () => (player.song ? (+seek.value / 1000) * player.song.duration : 0);
  seek.addEventListener("input", () => {
    app.seeking = true;
    $("time-now").textContent = fmtTime(seekTime(), true);
  });
  seek.addEventListener("change", () => {
    app.seeking = false;
    player.seek(seekTime());
    revealPlayhead();
  });

  // Tracks, loop, export
  $("all-stems").addEventListener("click", () => player.allStems());
  $("original-only").addEventListener("click", () => player.originalOnly());
  $("loop-quick").addEventListener("click", toggleLoop);
  $("zoom-in").addEventListener("click", () => app.timeline.zoomBy(1.5));
  $("zoom-out").addEventListener("click", () => app.timeline.zoomBy(1 / 1.5));
  $("zoom-level").addEventListener("click", () => {
    app.timeline.setView({ zoom: 1, start: 0 });
    settingsChanged();
  });
  for (const b of document.querySelectorAll(".notation-btn")) b.addEventListener("click", toggleNotation);
  renderNotation();
  // Deselect (2.15): the bars selected (as Escape does), and the stretch
  // chosen on the bar numbers with the loop off.
  $("deselect-bars").addEventListener("click", () => editor.select(null));
  $("deselect-range").addEventListener("click", () => {
    app.timeline.clearRange();
    scheduleUi();
  });
  // The eye: the bars and the chords shown, and editable, or hidden (over the
  // timeline on the phone, in Bars and chords on a computer).
  const toggleGrid = () => {
    app.gridVisible = !app.gridVisible;
    app.timeline.setGridVisible(app.gridVisible);
    editor.setOn(app.gridVisible);
    sectionMenu.close();
    settingsChanged();
    scheduleUi();
  };
  $("grid-eye").addEventListener("click", toggleGrid);
  $("bars-eye").addEventListener("click", toggleGrid);
  // The eye beside DO RE MI… hides its own lane: the focus goes to the one
  // beside the time scale, and back.
  for (const [id, other] of [
    ["lane-eye", "ruler-eye"],
    ["ruler-eye", "lane-eye"],
  ])
    $(id).addEventListener("click", (e) => {
      toggleGrid();
      updateUi();
      if (!e.detail && !$(other).hidden) $(other).focus();
    });
  $("export").addEventListener("click", exportMp3);
  // The fine tuning (2.18): Tune, and 0 (no correction).
  $("tune-song").addEventListener("click", tuneSong);
  $("tune-zero").addEventListener("click", () => player.setCents(0));
  wireChart();
  $("download").addEventListener("click", downloadSelected);
  $("share").addEventListener("click", shareSelected);

  // A button clicked with the mouse gives the focus back, so that the Space
  // bar plays and pauses instead of pressing that button again.
  document.addEventListener("pointerup", (e) => {
    const target = e.target && e.target.closest ? e.target.closest("button") : null;
    if (target && e.pointerType === "mouse") setTimeout(() => target.blur(), 0);
  });
  document.addEventListener("keydown", onKey);

  wireDrop();
  wireLaunchQueue();
  wireLayoutSwitch();
}

function onKey(e) {
  if (e.defaultPrevented) return;
  if (e.key === "Escape" && (!$("keys-pop").hidden || $("exports-pop").classList.contains("open"))) {
    showKeys(false);
    showExports(false);
    return;
  }
  if (document.querySelector("dialog[open]")) return; // the keys belong to the window open over the song

  const target = e.target || {};
  const tag = target.tagName || "";
  const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(tag) || target.isContentEditable;
  const open = !!player.song && app.view === "player";
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === "s" || e.key === "S")) {
    // Ctrl+S, ⌘S: save the song (the field being typed in first).
    if (!open) return;
    e.preventDefault();
    if (typing && target.blur) target.blur();
    saveSong();
    return;
  }
  if (isStepKey(e)) {
    // Undo and redo; in a field text is typed in, the field's own.
    if (!open || textEntry(target)) return;
    e.preventDefault();
    stepBack((e.key === "z" || e.key === "Z") && !e.shiftKey);
    return;
  }
  if (typing || !open) return;
  if (lyricsSheet && lyricsSheet.key(e)) return; // the words selected, the beat clicked, in the lyrics (3.10.0; 3.12.0)
  if (editor.key(e)) return;
  // Ctrl+C, ⌘C: the clips selected copied (not the text selected on the
  // page); Ctrl+V, ⌘V: pasted at the playhead. The chords of the bars
  // selected go first (app/editor.js).
  const plain = (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey;
  if (!phone && plain && (e.key === "c" || e.key === "C") && app.timeline.clipSel.length && !String(window.getSelection() || "")) {
    e.preventDefault();
    if (!e.repeat) copyClips();
    return;
  }
  if (!phone && plain && (e.key === "v" || e.key === "V") && app.clipboard) {
    e.preventDefault();
    if (!e.repeat) pasteClips();
    return;
  }
  // Ctrl+A, ⌘A: every clip of every track selected (2.17), to move, trim,
  // fade, cut or delete them all.
  if (!phone && plain && (e.key === "a" || e.key === "A")) {
    e.preventDefault();
    if (!e.repeat) app.timeline.selectAllClips();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  // The clips (a computer): C cuts those selected at the playhead; X, Delete
  // or Backspace deletes them; Escape lets them go.
  if (!phone && (e.key === "c" || e.key === "C") && !e.repeat) {
    cutClips();
    return;
  }
  if (!phone && app.timeline.clipSel.length) {
    if ((e.key === "x" || e.key === "X" || e.key === "Delete" || e.key === "Backspace") && !e.repeat) {
      e.preventDefault();
      deleteClips();
      return;
    }
    if (e.key === "Escape") {
      app.timeline.setClipSelection([]);
      scheduleUi();
      return;
    }
  }
  if (e.code === "Space") {
    if (tag === "BUTTON") return; // the focused button takes it
    e.preventDefault();
    if (!e.repeat) {
      player.unlock();
      player.toggle();
    }
  } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    player.skip(e.key === "ArrowLeft" ? -5 : 5);
    revealPlayhead();
  } else if (e.key === "Home") {
    e.preventDefault();
    player.seek(player.loop.on ? player.loop.start : 0);
    revealPlayhead();
  } else if ((e.key === "s" || e.key === "S") && !e.repeat) {
    // 3.21.0: Stop, as ■ (back to the start, or to the loop's).
    player.stop();
    revealPlayhead();
  } else if ((e.key === "l" || e.key === "L") && !e.repeat) {
    toggleLoop();
  } else if ((e.key === "m" || e.key === "M") && !e.repeat) {
    toggleMetronome();
  } else if ((e.key === "r" || e.key === "R") && !e.repeat) {
    player.unlock();
    recording.toggle();
  } else if (e.key === "[") {
    setLoopStartHere();
  } else if (e.key === "]") {
    setLoopEndHere();
  } else if (/^[1-9]$/.test(e.key) && !e.repeat) {
    const t = player.shown[+e.key - 1];
    if (t) player.setTrackOn(t.key, !t.on);
  } else if (e.key === "+" || e.key === "=") {
    app.timeline.zoomBy(1.5);
  } else if (e.key === "-" || e.key === "_") {
    app.timeline.zoomBy(1 / 1.5);
  } else if (e.key === "0") {
    app.timeline.setView({ zoom: 1, start: 0 });
    settingsChanged();
  }
}

function wireLayoutSwitch() {
  const link = $("layout-switch");
  const other = phone ? "computer" : "phone";
  labelLayoutSwitch();
  link.addEventListener("click", async (e) => {
    e.preventDefault();
    if (!(await confirmLeave())) return;
    rememberSettings();
    leaving = true;
    try {
      if (other === (detectHandheld() ? "phone" : "computer")) localStorage.removeItem(LAYOUT_KEY);
      else localStorage.setItem(LAYOUT_KEY, other);
    } catch (_) {}
    const url = new URL(location.href);
    url.searchParams.delete("layout");
    location.href = url.href;
  });
}

function labelLayoutSwitch() {
  $("layout-switch").textContent = phone ? tr("Use the computer layout") : tr("Use the phone layout");
}

// ----- the language ----------------------------------------------------------------------------
//
// At the top right: "Language:" and its menu on a computer, a small "EN ▾"
// on the phone (the menu itself, invisible, laid over it). The language
// changes at once: the texts of index.html are translated where they are
// (src/i18n.js), and those the code writes are written again.

function wireLanguage() {
  const select = $("lang-select");
  for (const [code, name] of Object.entries(LANGUAGES)) {
    const option = new Option(name, code);
    option.setAttribute("translate", "no");
    select.append(option);
  }
  showLanguage();
  select.addEventListener("change", () => setLang(select.value));
  onLangChange(() => {
    showLanguage();
    relabel();
  });
}

function showLanguage() {
  $("lang-select").value = lang();
  $("lang-short").textContent = lang().toUpperCase();
}

// ----- the instructions --------------------------------------------------------------------------
//
// Instructions, at the top right, opens a window with how to use EUTERIA, in
// the language in use (both texts are in index.html). It scrolls when the
// text is longer than the window; ✕, Esc or a click beside it closes it.
// Closed with the mouse, the button gives the focus back, so that the Space
// bar plays and pauses instead of opening the window again.

function wireHelp() {
  const dialog = $("help-dialog");
  let button = $("help"); // the button that opened it: Instructions at the top right, or in the tab Help (2.14)
  let pointer = "";
  let downBeside = false; // pressed beside the window, not in its text (selecting it)
  for (const b of [$("help"), $("guide-open")]) {
    b.addEventListener("click", () => {
      button = b;
      if (!dialog.open) dialog.showModal();
    });
  }
  $("help-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("pointerdown", (e) => {
    pointer = e.pointerType;
    downBeside = e.target === dialog;
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog && downBeside) dialog.close(); // beside the window: its backdrop
  });
  dialog.addEventListener("keydown", () => (pointer = "key"));
  dialog.addEventListener("close", () => {
    if (pointer === "mouse") setTimeout(() => document.activeElement === button && button.blur(), 0);
    pointer = "";
  });
}

// ----- the name of the project ------------------------------------------------------
//
// The song's name at the top is the project's: a click (a tap) on it turns it
// into a field to rename it. Return or leaving the field keeps the new name,
// Escape the old one. A new name is a change to save, as the bars and chords
// are: Save writes it in the project and the file takes it as its name (in
// its folder with Chrome and Edge, renamed first: renameFile(); in the
// library; in a copy downloaded or shared), Don't save brings back the
// file's. A file whose name is not the project's takes it at any Save.

function showTitle() {
  const song = player.song;
  $("song-title").textContent = song ? song.title : "";
  $("song-title").disabled = !song;
}

function startRename() {
  const song = player.song;
  if (!song || app.saving) return;
  const input = $("song-title-input");
  input.value = song.title;
  $("song-title-h").hidden = true;
  input.hidden = false;
  input.focus();
  input.select();
}

// keep: the name typed becomes the project's (an empty one changes nothing).
function endRename(keep) {
  const input = $("song-title-input");
  if (input.hidden) return;
  input.hidden = true;
  $("song-title-h").hidden = false;
  const song = player.song;
  const name = input.value.trim().replace(/\s+/g, " ");
  if (!keep || !song || !name || name === song.title) return;
  song.title = name;
  showTitle();
  rememberSettings();
  scheduleUi();
  steps.note();
}

function wireTitle() {
  const input = $("song-title-input");
  $("song-title").addEventListener("click", startRename);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      endRename(e.key === "Enter");
    }
  });
  input.addEventListener("blur", () => endRename(true));
}

// Every text the code wrote, again in the language now in use.
function relabel() {
  if (!editor) return; // this browser cannot run EUTERIA: only its notice
  relabelControls();
  relabelMetronome();
  relabelTrainer();
  if (chartField) chartField.relabel(tr("Bars per line"));
  labelSteps();
  labelClipTools();
  labelBarTools();
  renderShortcuts();
  labelLyricsHow();
  labelLayoutSwitch();
  showCounting();
  showUpdate(shownLatest);
  app.timeline.relabel();
  editor.relabel();
  recording.relabel();
  if (lyricsPanel) lyricsPanel.relabel();
  if (lyricsSheet) lyricsSheet.relabel();
  renderLibrary();
  renderRecent();
  paintExportStatus();
  renderPlayer(player.song ? app.timeline.getView() : null);
}

// --appbar-h: the height of the bar at the top; --app-h: the window's;
// --tl-stick (2.22, a computer): where the lanes of the timeline stay in view,
// under the bar at the top and the transport (sticky both).
function trackAppBarHeight() {
  const bar = document.querySelector(".appbar");
  const transport = $("transport");
  const root = document.documentElement.style;
  const set = () => {
    const a = Math.round(bar.getBoundingClientRect().height);
    root.setProperty("--appbar-h", `${a}px`);
    if (!phone && transport) root.setProperty("--tl-stick", `${a + Math.round(transport.getBoundingClientRect().height)}px`);
  };
  const setApp = () => root.setProperty("--app-h", `${window.innerHeight}px`);
  const watch = new ResizeObserver(set);
  watch.observe(bar);
  if (transport) watch.observe(transport);
  window.addEventListener("resize", setApp);
  set();
  setApp();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  if (location.protocol !== "https:" && !local) return;
  const register = () => navigator.serviceWorker.register("sw.js").catch(() => {});
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register);
}

// ----- the layout of a computer (2.14) -------------------------------------------------------
//
// The chords of the bars selected, the bar, copy and paste and Clear chords
// go in the tab Bars and chords, the zoom beside the overview. The phone keeps
// them over the timeline, and has not the tabs Bars and chords, Tracks (the
// clips are edited on a computer) and Help (its ? at the top right); its
// tracks go in the card of the timeline, under it (2.22).
function placeForLayout() {
  if (phone) {
    for (const id of ["bars-card", "clips-card", "guide-card"]) $(id).hidden = true;
    // The tracks in the card of the timeline, under it (2.22).
    document.querySelector(".timeline-card").append(document.querySelector(".tracks-card"));
    return;
  }
  $("bars-chords-slot").append($("chord-slots"));
  $("bars-bar-slot").append(document.querySelector("#chord-edit .bar-nav"));
  $("bars-copy-slot").append($("chord-cut"), $("chord-copy"), $("chord-paste"));
  $("bars-note-slot").append($("note-box"));
  const clear = $("clear-chords");
  clear.classList.remove("small", "ghost");
  clear.classList.add("rbig");
  $("bars-clear-slot").append(clear);
  $("tl-zoom-slot").append(document.querySelector(".zoom-group"));
}

// Chords or a section selected in the timeline (a computer): the tab Bars
// and chords opens, to write them. The timeline stays where it was under the
// mouse: the page scrolls by as much as the tab pushed it down.
function showBarTools() {
  if (phone || !ribbon || ribbon.current === "bars") return;
  const host = app.timeline.main;
  const before = host.getBoundingClientRect().top;
  ribbon.open("bars", false);
  const shift = host.getBoundingClientRect().top - before;
  if (shift) window.scrollBy(0, shift);
}

// The tabs at their full names, or at their short ones when those do not fit
// in the window (a computer); in the panel open, the groups that the width
// sends to a new row start it as the first one does (no line at their left).
function fitTabs() {
  const tabs = $("ribbon-tabs");
  if (phone || !tabs.offsetParent) return;
  tabs.classList.remove("compact");
  if (tabs.scrollWidth > tabs.clientWidth + 1) tabs.classList.add("compact");
  const panel = document.querySelector("#ribbon .rpanel.open");
  if (!panel) return;
  let top = null;
  for (const g of panel.querySelectorAll(".rgroups > .rgroup")) {
    if (!g.offsetParent) continue;
    const at = g.offsetTop;
    g.classList.toggle("row-start", top !== null && at > top + 4);
    top = at;
  }
}

async function init() {
  placeForLayout();
  translatePage(); // the texts of index.html in the language in use, before the code changes any
  wireLanguage();
  wireHelp();
  wireTitle();
  if (!Player.supported()) {
    $("unsupported").hidden = false;
    return;
  }
  $("app-version").textContent = VERSION ? `v${VERSION}` : "";
  $("app-version").addEventListener("click", versionTapped);
  showCounting();
  // The visit counter switched by the address (index.html): said once.
  try {
    const switched = sessionStorage.getItem("euteria.counting-switched");
    if (switched) {
      sessionStorage.removeItem("euteria.counting-switched");
      notice(switched === "off" ? tr("This device is no longer counted by the visit counter.") : tr("This device is counted again by the visit counter."), "ok", 6000);
    }
  } catch (_) {}
  dropOldRecent(); // the list of the songs opened of 3.3.1 and before (src/recent.js)
  showUpdate(null);
  buildControls();
  wire();
  trackAppBarHeight();
  showView(homeView());
  registerServiceWorker();
  if (library) {
    try {
      const gone = await library.verify();
      for (const e of gone) if (e.settingsKey && !library.entries.some((x) => x.settingsKey === e.settingsKey)) forgetSettings(e.settingsKey);
      const n = gone.length;
      if (n) notice(trn(n, "{n} song was no longer in the storage of the browser and left the library.", "{n} songs were no longer in the storage of the browser and left the library."), "error");
    } catch (_) {}
    app.persisted = await isPersisted();
    renderLibrary();
  }
  updateUi();
  separation.init();
  detection.init();
  setTimeout(checkForUpdate, 3000);
}

// Hooks for the automated tests.
window.euteria = {
  player,
  app,
  library,
  get editor() {
    return editor;
  },
  get separation() {
    return separation;
  },
  get detection() {
    return detection;
  },
  get recording() {
    return recording;
  },
  get community() {
    return community;
  },
  get ribbon() {
    return ribbon;
  },
  get lyricsPanel() {
    return lyricsPanel;
  },
  get lyricsSheet() {
    return lyricsSheet;
  },
  steps,
  metro,
  trainer,
  openSong,
  renderRecent,
  saveMode,
};

init();
