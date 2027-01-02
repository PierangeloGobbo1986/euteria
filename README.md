# EUTERIA Web

**EUTERIA**: **E**nhanced **U**niversal **T**ool for **E**xploring **R**ecordings,
**I**mprovisations & **A**rrangements. Created by Pierangelo Gobbo.

Practise with the separated parts of a song, in the browser: switch instruments on
and off, change tempo and key in real time, loop a passage, follow the bar grid and
the chords, record yourself over the song, and export the parts you need as MP3.

**Status: in development.** Phase 0 (feasibility tests on real devices) and Phase 1
(listening mode: the player with the library and the MP3 export, the timeline, editing
and saving the grid and the chords) are done and tested on smartphone and computer.
Phase 2 (the separation of the instruments in the app, on a computer) and the recording
of takes over a song (version 0.5 and later) are online and being tested. The version
went from 0.12 to **2.0** in November 2026: with the separation, the takes, the tempo and
chord detection, the metronome and the empty projects, the web app is EUTERIA's second
version; the 0.x numbers below are those of its development releases. **3.0** (November
2026) opens the way to a repository shared by the community: the details of the song and of
its recording first (3.0), then the analysis of a song (its bars, sections and chords)
exported and imported on its own, lined up with the listener's own copy, then the
community itself. **3.8.0** (December 2026): the chord chart with repeats only inside a
section, where they save a line, its lines as MuseScore 4 keeps them, and the words of the
song under it (*Lyrics*). **3.9.0** (December 2026): the *Lyrics* tab: the words of the song
pasted, placed on the recording by Whisper in the browser, corrected by hand, lit as the song
plays (on the smartphone too), saved with the song, shared in the community and written in the
chart. **3.10.0** (December 2026): the *Lyrics* card under the tracks, the words on the bars
under the chords as the chart writes them, the bar playing lit; corrected there by dragging
the words to the beats where they are sung (those passed over pushed on); the first word of a
line placed where the voice comes in again after a pause; the smartphone reads them in the card.
**3.10.1** (December 2026): a word is written on the beat nearest to it, one sung on the "and"
on the next beat (an anticipation), measured on Rivers of Babylon corrected by hand; the words
placed by hand in 3.10.0 stay on their beats; the chart's *Lyrics* ticked for each song with
words. **3.11.0** (December 2026): the bars of the *Lyrics* card as wide as their words, as
many on a line as fit; a button by its title to read the song as *Text and chords* instead, the
words in lines with the chords over them and a bar line where each bar starts, as in a song
book. **3.12.0** (December 2026): each word written on the beat it starts in (on the "and" too;
a word just before a beat, on it), the songs synced before on the beats they showed; *Sync
lyrics* in place of *Align* and *Realign*, every word placed again from the start; all the
words alike (none blue); in the card, the words missing written on a beat (a double-click
there), words copied, cut and pasted in their rhythm; the lyrics a tab of the timeline's card,
beside *Tracks*; *Text and chords (PDF)* in *File export and sharing*, to print them or save
them as PDF. **3.12.1** (December 2026): *Sync lyrics* more precise, measured on three songs
corrected by hand after 3.12.0: one or two words of a line left on the other side of a long
silence go back with the rest of their line, the first where the voice comes in again; a word
as Whisper heard it, with no attack of the voice near, a little later (0.15 s), where the voice
most often starts it. **3.13.0** (December 2026): *Sync lyrics* adds the lines the song sings
that the text lacks (a line sung again, a chorus written once; until 3.14.0 also words found
nowhere in the text), says which and at which bar, and *Undo* takes them away; in *Text and chords* every line
starts with the bar line of its first word's bar (its pickup after it), the bars without words
staying at the end of the line before; the tools' tab *Lyrics* between *Bars and chords* and
*Tracks*. **3.13.1** (December 2026): in *Text and chords* a line ends with a bar line where its
bar ends (not when the next line starts in that bar). **3.14.0** (December 2026): *Transpose
chords* moves the chords with the key while ticked; unticked, the key moves the audio alone and
the chords stay where they are (raised a tone with it ticked, then unticked and the key back to
0: the audio as recorded, the chords still a tone up), kept with the song; the chart, the
analysis shared and the community get the chords as shown; *Sync lyrics* no longer writes as
lines the words Whisper heard that the text has nowhere (too often wrong), only lines of the
text sung again. **3.21.0** (January 2027): in *Text and chords* each bar's number over the bar
line it starts with, as in *Bars* (gold while it plays), in the PDF too; the key S stops the song
and goes back to the start, as ■. **3.20.1** (December 2026): bar 0 has its beats as the last of the bar, as the
metronome counts them (one beat in 4/4 is beat 4; 3.20.0 counted them from its first), the
beats the song does not have empty and grey, taking no chord and no word; words sung there (a
singer coming in before bar 1) are on their beat, and keep bar 0 in the chart for MuseScore,
written whole with rests on the beats the song does not have, its chords and words on their
beats. **3.20.0** (December 2026): a song that starts in the middle of a bar has the
beats before its first bar line as bar 0, shorter than the others, the other numbers as before:
chords are written in it as in any bar, and the chart for MuseScore writes it as a whole bar in
the song's meter, its chords from beat 1, or leaves it out when it has none; *Cut* beside *Copy*
and *Paste* (Ctrl+X, Ctrl+C, Ctrl+V, ⌘ on a Mac), the three now with the sections and the notes
wholly in the bars selected, to move bars forward or back. **3.19.2** (December 2026): in the chart for MuseScore, a thin double bar line at
the end of each section also when the next opens with a repeat (at the end of the line before
it), none after the pickup. **3.19.1** (December 2026): in the chart for MuseScore, with *Optimize*, sections
with the same bars go to a new line at the same points (a verse with one verse of words under it
as the verses before it with two, written once). **3.19.0** (December 2026): in the chart for MuseScore, with *Repeats*, the cell of a
section is 4 bars at least (an interlude going round two bars: four bars, *x2*), or 2 where the
repeat of the 4 with the words under it does not fit on a line; the repeat has lines of its
own, one bar left after it ends its line, more bars go on the next; an intro of one bar goes in
front of the cell, of two bars or more on a line of its own. **3.18.1** (December 2026): the details in *File export and sharing* are
saved as they are and open so: the title as typed (the song's name too, typed in place of
another title), a field emptied stays empty; the tags of the audio file fill them only until
the song is first saved. **3.18.0** (December 2026): in the chart for MuseScore, with *Repeats*, each
section is written by its cell, the shortest run of bars (2 at least) it repeats from its start
(a song going round two bars: the two bars, *x7*, the words of each time one under the other),
up to 12 times; a section whose repeat fits on one line keeps that line; the times played
without words leave no empty line of words. **3.17.1** (December 2026): on a computer with a song open the band of the
messages is the lower part of the transport card and pushes the page down, no longer covering
the top of the card below (its tabs and buttons). **3.17.0** (December 2026): in the *Lyrics* card a click on a beat marks only
the part clicked, its chord or its words' line (beside the words of a beat, those words
selected), and the bar playing is no longer lit whole but shown in gold; the loop is shown
there as *Tracks* shows it; ⌘V on a Mac (Chrome) no longer pastes the words twice. **3.16.0**
(December 2026): in the chart for MuseScore, with *Repeats*,
sections of one kind alike one after the other (*Verse 1* and *Verse 2* with the same chords)
are written once between repeat signs, *Verse 1-2* over them and the words of each verse one
under the other, where that saves lines. **3.15.0** (December 2026): one way of writing the chords, the one MuseScore
prints from the chart (letters, no brackets: A7(#5) is written A7#5, Dm7(b5) Dm7b5, CΔ7 Cmaj7),
applied when a chord is typed, pasted, detected, opened or taken in, and shown in the guide
(*How to write chords*); the chart writes every chord so that MuseScore prints it as the app
shows it (before, A7#5 printed A+7, Cm(maj9) lost its 9th, Cdim(maj7) its seventh), checked
with MuseScore on 168 spellings; in the *Lyrics* card a double-click on a chord, or over a
beat, writes the chord there; the guide reviewed. 3.7.0 stays in the branch `v3.7.0`, to go
back to if need be; version 2 is no longer kept (December 2026).

- The app: https://pierangelogobbo1986.github.io/euteria/
- Lyrics test page (not linked from the app): https://pierangelogobbo1986.github.io/euteria/lab/

## Using the app

The app chooses its layout from the device; the link at the bottom of the page switches
to the other one. In both, the home screen is the **Library**; in a song, *Library* and,
under it, *Save* (gold) sit at the top right.

**Language**: English or Italian. The app starts in the device's language (Italian on a
device set to Italian, English otherwise); the menu at the top right, at the left of
*Update* in the Library and of *Library* in a song, switches it at once and the browser
keeps the choice. On a computer it reads *Language:* with its menu, on the phone a small
*EN ▾* (or *IT ▾*). In Italian too, *Take*, *Stem*, *Sync*, *Loop* and *Zoom* keep their
English names, and so does the tagline.

**Instructions**: the button at the top right of the Library, between the language menu
and *Update*; in a song, on a computer, the big button of the tab *Help* (2.14); on the
phone a small *?* under the language, on both screens. It opens a window with how to use
EUTERIA, in the language in use, rewritten in 2.19.1: how EUTERIA is laid out, then the features one by one. Its text scrolls under its title; ✕, Esc or a click beside it closes it. While it is
open, the keys of the player do nothing and the page under it stays still.

- **Phone layout** (phones and tablets): the songs live in a **library inside the app**.
  *Import audio file* and *Open EUTERIA project* copy an audio file or a `.euteria`
  project from the Files app, a download or a chat into the app's private storage and
  open it; an audio file goes in as a project (3.2), named after it. The library lists every song with its length, number of tracks and size,
  shows the space they take and the space still available, and deletes songs one at a
  time (✕, then *Delete*) or all together (*Delete all*, tapped twice). The same file is
  never copied twice, and a file that is neither a project nor readable audio is refused
  before it takes any space. Volumes, tempo, key and the playhead are numbers with − and
  + buttons: a tap on the number brings up the keypad, holding a button repeats it. In a
  song, its name (with its tracks and length on the same line, *Undo* and *Redo* at its
  right), play, stop, −5 s, +5 s,
  the loop, Record and the position join the bar at the top, with *Library* and *Save*:
  one banner that stays in view as the page scrolls. At its foot are the tabs of the song's
  tools (2.12), as icons with a short name: *Analysis*, *Tempo*, *Metronome*, *Record* and
  *Export*, in one row (3.10.0: the lyrics are read in the card, since 3.12.0 in its tab
  *Lyrics*; the tools' tab *Lyrics* is on the computer only). A tap brings up the panel of a
  tab from the bottom of the screen, under the
  banner; its ✕, or its tab again, takes it down, and so does another song opened. Under
  the banner comes the card of the timeline and the tracks, for a song with lyrics with the
  tabs *Tracks* and *Lyrics* over it (3.12.0, below; 3.10.0 to 3.11.0: a *Lyrics* card under
  it). Deleting a song frees the space of the app's copy; the file it was added from
  (in Files, in a chat) is not touched, as a web app cannot reach it.
- **Computer layout**: songs are opened from any folder, so the folder where you keep the
  songs you are studying stays the only copy. The Library has a box (2.14) that says a file
  may be dropped on it (or anywhere on the window), with the three ways to open one in it:
  *Import audio file* (the types it opens under its name), *Open EUTERIA project* and *New
  empty project*. In Chrome and Edge the Library lists the songs
  opened before, to open them again with one click (the browser asks once for
  permission). The transport stays in view as the page scrolls, the song's name at its
  top (its tracks and length on the same line, *Undo* and *Redo* at the right end of it; a
  click on the name renames the project, see Saving). Over the name are the tabs of the
  song's tools (2.12), as the ribbon of a word processor: *Song analysis*, *Tempo and
  key*, *Metronome*, *Bars and chords*, *Tracks*, *Lyrics* (3.9.0), *Recording*, *File export
  and sharing* and *Help* (2.14; in this order since 2.20). A click opens the panel of a tab
  under the transport, a click again closes it; one at a time, and the one open stays open
  from one visit to the next (in that browser). Each panel is one band, as high as the
  others: its groups side by side with their names over them, the numbers small, with ▲▼
  (they are typed, or changed with the arrow keys), the main actions as big buttons with an
  icon, the help texts as the tooltips of their groups; the MP3 files exported open in a
  small window under their button. In a narrow window the tabs show their short names
  and the groups go on more rows, a row starting as the first one does. The tabs say what
  their panels are doing: the tempo, the key and its fine tuning changed (*80% · +2st · −23c*,
  in semitones and cents), bars
  and chords hidden (a closed eye), the metronome on, a take being recorded, a detection, a
  separation (its percentage), an alignment of the lyrics or an export running. *Shortcuts*, at the right of the tabs
  (2.14, *Keys* before), shows in a small window the keys and what the mouse does in the
  timeline, in two lists (Escape, or a click elsewhere, closes it); how to edit the chords
  and the clips is beside their tools, in their tabs, and nothing is said twice. At the top
  right, *Language*, *Library* and *Save* are in one row. Under the transport comes the card
  of the timeline, with the overview, the bars, the chords and the tracks as rows (no line
  of help under them any more, 2.14); the column of the tracks starts with the zoom, beside
  the overview, then *All stems* and *Original only*, beside the bars and the time scale.
  Scrolling down the tracks, the lanes over them (the notes, the sections, the chords, the
  bar numbers and the time scale) and their names stay in view under the transport, as the
  transport does under the bar at the top (2.22), and work there as in their place.
  The page is up to 1360 pixels wide (1280 before 2.14). Volumes and tempo also have
  sliders. Keys: Space play or pause, S stop (3.21.0: as ■, back to the start, or to the
  loop's), ← → 5 seconds, Home back to the start, L loop on or
  off, M metronome on or off, [ and ] loop start and end at the current position, R record
  a take (again: stop), 1 to 9 switch a track on or off, + and − zoom, 0 the whole song,
  Ctrl+S (⌘S on a Mac) save, Ctrl+Z undo, Ctrl+Shift+Z or Ctrl+Y redo (⌘Z and ⇧⌘Z on a
  Mac), Escape lets go of what is selected, F2 on a track's name renames it; for the clips,
  Ctrl+A select all of them (2.17), C cut at the playhead, X delete, Ctrl+C copy, Ctrl+V
  paste (⌘A, ⌘C and ⌘V on a Mac).

**Messages** (a song opening, the progress of a detection, of a separation or of a
download, a save, an error) open in a band under the bar at the top: with a song open,
under the transport, on the phone as on a computer, so they stay in view wherever the page
is scrolled. The band has a bar for the progress of the work it tells; it closes by itself
when the work ends or after a few seconds, an error when its ✕ is tapped. On the phone, and
on a computer without a song open, it lies over the page, which does not move. On a
computer with a song open (3.17.1) it is the lower part of the transport card, across the
whole card down to its bottom edge (an error's colour filling it): the card grows and the
page under it goes down while the band is open, then back up, also with the page scrolled
and the transport held at the top, so that it covers nothing (before, it hung under the
card over the page and covered the top of the card below, its tabs and buttons). There the
browser's scroll anchoring is off (`overflow-anchor`), which kept the page in place under
the transport as it grew: a tab's panel opening goes the same way.

**Undo and Redo** (2.9.0), at the right end of the line of the song's name (in the
transport on a computer, in the banner at the top on the phone), and on a computer Ctrl+Z
(⌘Z) and Ctrl+Shift+Z or Ctrl+Y (⇧⌘Z), go back and forth through what changed in the song
since it was opened: the bars, the chords, the sections and the bar numbers (*Detect
tempo* and *Detect chords* included), the name of the project, the takes (recorded,
deleted, their *Sync*, *Align*), the stems and the Original Track deleted, the tracks (on
or off, volume, order), tempo, key, loop,
the metronome and the speed training. Not what is only looked at or played: the zoom, the
part in view, the eye of the bars and chords, the notation of the chords, the playhead,
play and pause. A drag (a slider, the loop, a track moved by its grip) is one step, from
where it started to where it ended, and so are − or + pressed again and again on the same
value; the speed the speed training sets is not a step, and an undo leaves it. A message
says what was undone or redone. In a field where something is being typed (a chord, a
number, the name) Ctrl+Z is the field's own; in a chord field with nothing typed in it,
the song's, so that chords typed one after the other are undone from where the cursor
is. Undo and Redo wait while a take is recorded, and while the song is opened, exported
or saved. The steps (up to 200) last while the song stays open: opening another one, or
*Don't save* when leaving it, starts again. A take, a stem or the Original Track deleted
stays in memory meanwhile, so that *Undo* brings it back as it was, even after a *Save*
took it out of the file (a take is then encoded again, a stem or the Original Track keeps
the MP3 its file had; it goes back in at the next *Save*); a take being recorded that
needs that memory takes it back, and the oldest steps go with it.

In both layouts: tracks on and off (*All stems*, *Original only*; 3.6.0: both turn the takes
off, to be turned on again one by one), volumes up to 200%
(+20 dB, − and + by 5%, as the tempo), tempo 50-200%, key ±12 semitones (drums
excluded) and its fine tuning ±50 cents (2.18, below), a loop with its start and end. Every track card has a grip (⠿) at its left:
dragging it puts the track elsewhere, the Original Track and the takes as the stems, and
on a computer the row of the track in the timeline follows (on the grip, the arrow keys
↑ ↓ move the track too; the keys 1 to 9 follow the order). The order is kept with the
song and written in the project by *Save*.

**The fine tuning** (2.18). A song may have been recorded a little above or below A at
440 Hz (an old record, a band tuned by ear, a tape that ran a little fast), and an
instrument tuned to 440 then sounds out of tune with it by some tens of cents. *Tuning*,
right of *Key* in *Tempo and key* (under it on the phone), works as a tuner: its needle
shows where the song sounds now against A at 440 Hz, in the middle (and green) when in
tune, ♭ to the left and ♯ to the right, half a semitone (50 cents) at the ends. The song's
own tuning is measured the first time the panel is open with it (a second or so, the song
playing on; see *How the tuning is measured*), and the line beside *Tune* says it (*Song:
+23 cents (A 445.9 Hz)*, *about* when the song gives little to go by, or that it could not
be measured). ◀ and ▶ move the song a cent at a time, faster and faster when held; the
field beside them takes a number (50 either way at most); *Tune* puts the needle in the
middle, the song at 440 Hz (the correction is the song's tuning turned round: −23 cents);
*0* takes the correction away. The correction moves every instrument but the drums, as
the key does, and adds to it (*+2st · −23c*); the needle does not move with the key, which
goes by whole semitones. It is one step to undo (a press held on ◀ or ▶ is one step), it is
kept with the song in the browser and saved in the project, the MP3 exported has it, and a
take recorded with it is brought back to the song's own tuning, as one recorded in another
key. A project with no audio of its own has nothing to measure: the correction still
works, by ear.

**The names of the tracks** (2.15). A click on a track's name switches it on or off; a
double-click (a double tap on the phone, F2 on a computer) turns the name into a field, in
its place, to give the track a name of its own (a stem, the Original Track or a take alike;
the two clicks leave the track as it was). Return or a click elsewhere keeps the name typed,
Escape leaves it as it was, and an empty field gives the track its own name back. A new
name is a change to save, as the project's name is: one step to undo, kept in the browser
until it is saved, then written in the project (`practice.track_names`, by track) and shown
wherever the track is named (its tips, Undo's messages, the takes pasted from it).

**Deleting stems and the Original Track** (2.13). To tidy a project and make its file
smaller, every stem and the Original Track have a red ✕ as the takes do (beside the name on
a computer, between the grip and the name on the phone), as long as another of them stays:
the last one has none. ✕ takes the track out of the song at once and says that *Save*
takes it out of the file too; *Undo* brings it back, even after that *Save*. With the
Original Track on alone, deleting it switches the stems on, so the song keeps playing;
without it *Original only* goes. *Save* (and *Save as new project*, and *Share project*)
writes the project without its audio, so a stem the song does not need no longer takes
room; *Don't save* when leaving the song brings back what was deleted. On the phone, which
draws the waveform of the Original Track only, the first stem is drawn in its place.

The tab *File export and sharing* has *Share
project*, for smartphones: with one tap it sends the song's file, with its bars, chords
and practice settings, with the share sheet (email, WhatsApp, Files, AirDrop), and saves
the song in the library, so the library and the file sent are the same project. Chrome
and Edge cannot share project files (they share only images, audio, video, PDF and
text): there a smartphone downloads the project instead. On a computer *Share project*
says that it works on smartphones: there the project file saved with *Save* is shared
with the app wanted, by attaching it to an email or a message. The tab has the MP3
export of the stems and the takes that are on, too (with no stem on, the Original Track
goes with the takes, or alone if its tempo, key or volume was changed: as it is, it would
be the file you already have, and the app says so), downloaded or shared where the browser can share files (Safari,
and Chrome and Edge on some systems). The list under *Export MP3* shows the MP3 files of
the song open: they stay in the app only until it closes, are not saved in the project
and take no space on the device, and they go when their song is deleted from the
library. Each has a red ✕ that deletes it, and *Delete all* above the list deletes them
all (after a second tap). A song made from an audio file has a single track: tempo, key
and loop work on the whole song, and *Export MP3* gives it at the tempo and in the key
chosen.

**An audio file imported is a project at once** (3.2.0). An audio file never opens as it
is: *Import audio file* (and a file dropped, one of the songs opened before, the installed
app's *Open with*) makes a project of it straight away, its audio copied in as the
Original Track, so that renaming, moving or deleting the audio file afterwards changes
nothing (before 3.2 the song kept reading the file, and a file renamed while it was open
stopped the separation). On a computer whose browser saves where the user chooses (Chrome,
Edge), a window says so (*New project from …*) and its *Save…* opens the save dialog, in
the audio file's folder when the browser knows it, with the file's name: the project is
written there and opens, a project like any other (*Save* writes it in place, *Separate
instruments* adds the stems to it); *Cancel*, or the save dialog closed, imports nothing.
The audio is read whole before the save dialog opens, as that dialog empties the file
chosen: the audio file itself chosen gets its audio back, and the message says to choose
another name. A browser that cannot save where the user chooses (Safari, Firefox) opens
the project unsaved, and *Save* downloads it. On the phone the project goes straight into
the library, named after the file; the same file added again opens the project it became,
and an audio file added before 3.2 becomes a project in its place the next time it opens.
What the browser kept of an audio file opened as it was (its bars, chords, sections,
notes, tempo, key, loop: before 3.2) comes into its project, as changes still to save.

**The details of the song** (3.0.0) open the same tab, in the group *Song*, in rows of three
(3.5.0): *Title* (the song's name until another is typed; emptied, the song's name again),
*Album*, *Year*; *Composer* (*Autore* in Italian), *Performer*, *Transcribed by*; and
(3.7.0) *Directions* (*Indicazioni*), one field over the third row (a line of its own on a
phone): what whoever plays needs to know (a capo, a tuning), one line of 60 characters at
most, written where MuseScore puts the lyricist, over the first line of the score at the
left (longer, it would run into the composer on the right). Title and Composer are the
details of the chord chart (2.16, before 3.0 beside *Export for MuseScore*), *Transcribed
by* its subtitle (*Transcribed by: name*, in the language of the app); Performer, Album and
Year say which recording the song is. *Arranger*, *Lyricist* and *Copyright* (2.16 to 3.6)
are no longer shown: kept in the projects that have them, they are no longer written in the
chart. The Directions go with the analysis to the community (the notes on the bars never
do), and an analysis imported brings them to a song that has none. The *Subtitle* of before
3.5.0 is no longer shown: kept in the project, it is still the chart's subtitle when no one
is named in *Transcribed by*. *Publish to the community* asks for the composer and for who
transcribed the song (3.6.0; the performer before; a message, the cursor in the empty field)
before its window opens, the title being always there (the song's name). The composer and
the performer go together (3.6.0): one given (typed, read from the tags, brought by an
analysis), the other still empty takes the same, as is most often so; either is changed
after as one likes (a standard: its composer is not its performer). In a window too narrow
for the four groups of the tab in one row, the fields get narrower. On the phone the title
has a line of its own, the others go two by two in that order, each named over it (3.7.0:
Transcribed by and Directions a line each). As a song opens, what its audio file says of
itself fills the fields still empty (`src/tags.js`): the artist (or the album's artist), the
album, the year (four digits, from a date too), the composer (3.6.0: ID3 `TCOM`, MP4 `©wrt`,
Vorbis `COMPOSER`), and the title when it is not the song's name (a file named *01 Back to
Black.mp3* tagged *Back to Black*). It reads the ID3 tags of MP3 and AAC (2.2, 2.3 and 2.4;
ID3v1 at the end of an MP3 when there is nothing else; in WAV and AIFF, their ID3 chunk),
the iTunes atoms of MP4 and M4A (wherever the file has them, at its end too), the Vorbis
comments of FLAC, Ogg Vorbis and Opus, the INFO list of WAV and the NAME and AUTH chunks of
AIFF; only the tags are read, the audio between them skipped. A project reads the tags of
its Original Track's file. What the tags give is the song's own, not a change to save; it
goes into the project at the next *Save*. Only until the details are first saved (3.18.1): a
project saved with them opens with them as they were saved, the empty ones empty, nothing
filled in from the tags, the composer and the performer not paired. Before, the tags filled
again at each opening a field saved empty, and the song's name typed as the title (saved as
none of its own) gave way to the title of the tags; now the song's name typed in place of
another title is kept as typed, and where the field shows it already it stays none of its own.

**The analysis on its own** (3.1.0; imported onto the song's own bars since 3.2.0). From
3.1 to 3.5, *Share analysis…*, in the group *Project* of the same tab, made a small file
(`.euteria-analysis`, JSON, some kilobytes) with the bars, the sections and the chords of
the song and its details, without any audio and without the notes, to send to whoever had
the same recording. 3.6.0 took the button away: the community passes analyses on (*Publish
to the community*, *Search the community*), made of the same. A file of before, with the
song open, dropped on the page (on the phone, *Open EUTERIA project* in the library, the song
then shown again; on a computer whose browser has no file dialog of its own, Safari or
Firefox, *Open EUTERIA project* too), it goes into the song open (`src/shared.js`). Until
3.4 a button of its own, *Analysis from a file…*, in the group *Import* of *Song analysis*,
did the same: it is gone, the community being where analyses are found. 3.5.0 listed these
files in the dialog of *Open EUTERIA project* too, which Chrome and Edge refuse: their
dialog takes extensions of letters, digits, + and . only (16 characters at most), and for
`.euteria-analysis` they refused the whole dialog, the projects too; 3.5.1 took it out
again, and a test opens the real dialogs of Chromium. Its chords
and sections are pasted onto the song's own bars: the tempo, the meter, the bars and the
notes of the song stay, as its own tempo detection (or the hand) made them on its own copy
of the recording, so that silence before the music, another master or another rip change
nothing. They go in the order the analysis has them, one bar after the other, from the bar
of the song nearest in time to the first bar the analysis marks (with a chord, or where a
section starts). A song without bars takes the analysis' bars (built again from its tempo
and first beat). A song whose bars are at twice, half or another tempo than the
analysis', or in another meter, is told so (with ×2 and ÷2 in *Tempo and key* the bars are
put right, then the analysis imported again). Then four arrows come up in the group *Import*
(two by two on a computer, as high as its buttons; four in a row on the phone):
‹ and › move the chords pasted a beat earlier or later (a slot of the bar: a beat in 4/4
and 3/4, half a bar in 6/8), « and » the chords and the sections a bar; always from where
the import put them, so that going back and forth loses nothing at the edges. They stay
while what the import pasted is as it left it: another change to the chords or the
sections, an undo, another song, and they go. The import and the moves of its arrows are
one step: *Undo* takes them away together, *Redo* brings them back as moved
(`app/history.js` `extend()`). The details of the song that it does not have yet come with
the analysis. Until 3.2 a fingerprint of the recording went with the file, and the bars of
the analysis were moved onto the listener's copy by lining up the two fingerprints: the
song's own bars do that better, whatever the copy, and a file of 3.1 still imports (its
fingerprint left unread).

*Export for MuseScore* (2.8), in the same tab, writes the bars and chords as a chord chart
in MusicXML, in the key of now, with a new line at each section. Each chord goes as the app
shows it (3.15.0): its kind (major, minor-seventh, dominant…), the text of the kind (the chord
itself: "7", "m7b5", "maj7", "m(maj7)", "sus4", "aug", "6") and its notes altered, added or
left out as degrees, as MuseScore writes them (the 5th altered, the others added): MuseScore
prints the text of the kind and then the degrees, so A7#5 (dominant "7", the 5th raised)
prints A7#5, Dm7b5 (half-diminished "m7b5") Dm7b5, C69 (major-sixth "6", the 9th added) C69.
A chord MuseScore would print otherwise from a kind (Cm(maj9), Cdim(maj7), C7alt, Cmaj7sus4)
or one not read goes as the kind *other* with its text, which MuseScore prints as it is.
Before 3.15.0 each kind had a text of its own, which MuseScore printed instead of the chord as
typed: A7#5 printed A+7 (augmented-seventh "+7"), Dm7(b5) Dm7b5, C6/9 C69, Cm(maj9) Cm(maj7)
(the 9th lost) and Cdim(maj7) Cdim. Checked with MuseScore (`mscore3`, which reads chord
symbols as MuseScore 4 does): the chart of 168 spellings, each printed as the app shows it. Made compact (3.6.0,
`chartPlan()` in `src/musicxml.js`): it starts at the first bar with a chord (or the first
section, when that comes before: an intro of drums alone, named) and ends at the last one
(or the last section); the one bar with chords right before the first section, that section
starting after it, is a pickup, written from its first chord on (a beat when the band comes
in on the 4th, three on the 2nd), a measure outside the count (`implicit`); the measures are
numbered from 1. Bar 0, the lead bar (3.20.0, below under *Bar numbers*), is never the pickup:
with chords or words (3.20.1: words too, a singer coming in before bar 1) it is written as a
whole bar in the song's meter, a measure of its own numbered 1: rests on the beats the song does
not have, a slash on each of the others with its chords and words (its beats the last of the
bar: one beat in 4/4 is beat 4; 3.20.0 wrote its chords from beat 1); without either it is left
out, compact or not, a section starting on it starting on the bar after it. The charts of before
are the same while bar 0 has no chords and no words (every chart of the eleven projects checked,
at 3 to 6 bars per line, with and without *Optimize*, *Repeats* and the words).

*Repeats* (on until turned off, beside *Bars per line*, kept in the browser; 3.8.0,
`foldOptions()`): inside a section, so that the chart reads straight through, and only where
they save a line. The cell of a section (3.18.0): the shortest run of bars, 4 at least
(`CELL_LEAST`; 3.19.0, 2 in 3.18.0), the section repeats from its start, the same chords on the same beats each
time (and the same meter and tempo), is written once between repeat signs, how many times it
is played over its end (`times`: *x3* up to *x12*, `MAX_TIMES`; when the shortest would be
played more often, a longer one, twice as long and played half as many times, as 2 bars x16
become 4 bars x8); the bars left at the end of the section, fewer than the cell, are written
after the repeat. A run of one bar alike (a chord held bar after bar) is no cell. So a song
going round two bars (*Stronger Than Me*: Gm A7b13, Dm7) is written by four (3.19.0: Gm A7b13,
Dm7, Gm A7b13, Dm7, *x3*), the two bars left after it on the next line; the cell of two
(`SMALL_CELL`; 3.18.0, the only one) only where the repeat of the four, the words under it (a
line a time sung), is wider than a line: there the verses of that song, three or four verses of
words under them, stay two bars, *x7*, on one line, the words of each time one under the
other. A cell of more than four bars (five, eight) where the chords repeat so. Before 3.18.0 a block of 4 bars
or more, 2 to 4 times, the rest half a block at most: that song was written in blocks of
four, its last two bars after the repeat, and with the words of four verses under them the
four bars were wider than a line and cut 3 + 1. Played twice, a cell of 4 bars or more has
first and second endings when only the last bar or two of the second time differ (the rest
after them half the cell at most, as before). The words of a repeat sung with other words
each time are one line a time sung, numbered with its time (3.18.0: the times played without
words take no line, so that the first two times played and the third sung give "3." on the
first line; MuseScore left their lines empty under the staff). The end of a section held on one chord for 4 bars
or more is written half, played twice (4 bars of A7 as 2 bars x2). Each section is written in
the way that takes the fewest lines (cut as below), and as it is when no way takes fewer: a
section that does not repeat stays as it is, and a repeat that saves no line is not written.
Never in a section without chords. Sections alike one after the other (3.16.0,
`joinableSections()`): 2 to 4 sections of one kind (*Verse 1*, *Verse 2*; or of one name of
one's own, or one jazz letter), each right after the one before, with chords, the same bars
(chords on the same beats, meter, tempo), are written once between repeat signs as one
section, *Verse 1-2* (*A1-2*, *Verse 1-3*) over them and the words of each one under the other
(numbered, one line when sung the same); two whose last bar or two differ, with first and
second endings. Only where the chart then takes fewer lines than with each section written in
its own way (a section folded inside stays so when that takes as many; two short sections
sharing a line stay apart). Sections of two kinds (a verse and a chorus alike), or with bars
between them, never; nor sections at two tempos. Before 3.16.0 never across sections (two
verses the same were both written out). Until 3.7 the repeats folded sections and runs of sections played again, and
runs of bars inside a section down to a bar alone: a compact chart, but one to read like a
treasure map, with no room for the words.

*Optimize* (on too): each section on lines of its own, its measures spread over the fewest
lines of up to one more than *Bars per line*, 4 measures a line at least where they fit (else
3, 2…), the shortest line as long as can be, then as even as can be (with 4: 10 as 5 + 5, 12
as 4 + 4 + 4, 6 as 3 + 3, 7 as 4 + 3); a section shorter than 4 measures ends the line before
it when it fits there (an outro of one bar after the last chorus), or else is cut with the
section before it (the first section, with the one after it); the pickup on the first line.
A section whose repeat fits on one line (3.18.0: its cell between repeat signs and the bars
after it) keeps that line to itself, with room for the words under it: no short section goes
on it, nor it on another's (an intro of two bars before it on a line of its own); a longer
one is cut and shares its lines as before. 3.19.0 (`cutCell()`): the repeat of a cell at the
start of a section has lines of its own; one bar after it ends its last line where it fits
(the line two measures more than *Bars per line* at most), two bars or more go on the next
line (a verse going round four bars with two bars after it: the two on a line of their own,
also where they would have fitted after the repeat); an intro of one bar before a section
that opens with a repeat goes in front of its first line where it fits, an intro of two bars
or more has a line of its own, and is not cut with the repeat (before, an intro of two bars
before *Verse 1-2* shared its line, the verse then cut in lines of five). 3.19.1: sections with the
same music, the same bars measure by measure (chords on the same beats, meter, tempo: the
`sig` of each measure of the plan), go to a new line at the same points, the cut that fits all
of them: *Verse 3* of *Will You Still Love Me Tomorrow*, one verse of words under it, in four
lines of four as *Verse 1-2* above it, two verses of words under each bar (before, with *Bars
per line* at 5, in three lines, 6 + 5 + 5). The section right after a pickup, which has it on
its first line, is cut by itself.

The bar lines: a thin double bar line at the end of each section, before the next (3.19.2:
also before one that opens with a repeat, at the end of the line before it, the repeat sign at
the start of the next line, as in pop and jazz charts, where it marks a new section; in the
middle of a line, an intro of one bar in front of the repeat, the repeat sign alone: the two
cannot stand at one point); none at the end of a repeat, whose sign (thin and thick, with the
dots) closes the section, nor after the pickup, which is no section (before 3.19.2 it had one);
the final bar line, thin and thick, at the end of the song.
Without *Optimize*, *Bars per line* measures a line and a new line at each section, as before.

The lines (3.8.0, `src/chartfit.js`): MuseScore starts a new line by itself when a line is
wider than the page, and the measure it moves stands alone on its line, stretched across the
page. So the chart measures each line as MuseScore 4 lays it out in its default style (a staff
space of 1.75 mm, A4 with margins of 15 mm: a line of 180 mm, 102.9 spaces): a quarter note
3.5 spaces, a dotted quarter 4.4 (1.5 times as much for each doubling of the length), 1.84
for each bar line, the clef and the key signature at the start of each line (the indent and
the time signature too on the first); the words of a note centred under it in Edwin 10 pt
(the widths of its letters taken from the font), a note moved right until its words clear
those of the notes before by 0.25 spaces, the move shared among the notes between; the chord
symbols centred over their notes, 0.5 spaces apart (as MuseScore 4.7 spaces them,
`horizontalspacing.cpp`). A line is kept a space short of the page, for what this misses, and
a line too wide is cut where it fits. Checked on three charts printed with MuseScore 4 (66
lines): it foresaw every line MuseScore kept whole and every one it broke. Six bars of 4/4
take 101.3 spaces without words, so a few words break them, and the first line, with its
indent and time signature, holds five at most. Until 3.7 the lines were cut by counting
measures alone: with *Bars per line* at 5 and *Optimize*, a first line of six, or a line of
six with words, and with 8, lines of eight, which MuseScore broke.

The slashes are Bs on the middle line, flat in a key with flats (3.6.0: no natural sign on
them in F, B♭…). Checked by the tests against music21 (the repeats played out give the chart
written in full), MuseScore 3, which opens and prints them, and the model of MuseScore 4's
lines above. A grid in parts (3.4.0) is written with its changes: the time signature where
the meter changes, the tempo where a part starts at another tempo (3.7.0:
one 8% or more from the tempo written last, `TEMPO_STEP`, so that the small swings of a live
recording, a few percent from part to part, leave the tempo of the start alone, and a real
change is written; the drift is measured from the tempo written, so that a slow one is
written once it has come to 8%; bars played at two tempos so told apart are never one block
of a repeat, so that no real change is folded away), a bar shorter than its meter with as
many beats as it has (2/4 for two beats of a 4/4), a bar longer, a stop, in its meter with a
fermata on its last beat. The chart takes the details of the chart where MuseScore reads
them for the frame at the top of the score: the title (`work-title`), the subtitle
(`work-number`, which MuseScore shows as the subtitle when no movement number is given), the
composer (`creator`), and (3.7.0) the Directions as the lyricist
(`creator type="lyricist"`), which MuseScore puts at the left of that frame, over the first
line, as a printed lead sheet has *Capo 6*. The arranger and the copyright (`rights`) of
before 3.7 are written by chartXml() only when given, which the app no longer does. No
layout or style is given, so MuseScore keeps its own; the details of the recording are not
written in it. Each detail typed is a change to save and one step to undo, kept in the
browser until it is saved in the project (`music.chart_credits`, `music.recording`).

The words of the song (3.8.0; since 3.9.0 the song's lyrics, below:
`src/lyrics.js` `chartWords()`, `beatOf()`; since 3.12.0 each word on the beat it starts in,
the "and" too, two on one beat together, one that starts a little before a beat on it (`LEAD`,
0.08 s, at most a third of the beat: sung a hair early); 3.10.1 to 3.11.0: on the beat nearest
to it, from half a beat before a beat, so a word sung on the "and" went on the next beat, as a
lead sheet writes an anticipation; 3.8.0 to 3.10.0: from a fifth of a beat before it):
`chartXml({ lyrics })`, a map of bar to beat to the words starting there, writes each word
under the slash of its beat (`<lyric>`). A section folded has the words of each time one line
under the other, *1.* and *2.* before the first word of each, as a songbook writes its verses
(a verse of 8 bars played four times: its 8 bars, four lines of words under them), or one
line when it is sung the same each time (a chorus); the words of a second ending go on the
second line. The words count in the width of the lines (above). *Lyrics* (3.8.0, under
*Optimize* and *Repeats*): the words of the song in the chart; it can be ticked once the song
has lyrics placed on its bars, and since 3.10.1 it is ticked then, when such a song is opened
or its words are placed, and stays as chosen for that song (before, off until ticked, kept in
the browser). The lyrics test page writes them in its chart too, with the options set in the
app. Without words, or with none sung, the chart is the same.

*Text and chords (PDF)* (3.12.0, in the group *Chord chart*: on a computer under *Export for
MuseScore*, the two half as high, so that the card stays in one row at 1280 px with the fields of
*Song* 64 px wide at least; on the smartphone after the options of the chart; `printLyrics()` in
`app/app.js`, `printSheet()` in `app/lyrics-sheet.js`) prints the lyrics as
*Text and chords* shows them in the card (below), built again apart in `#print-sheet`, under the
title of the chart, its composer and performer (once when the same), the Directions and
*Transcribed by: name*: alone on white pages (`@media print` in `app/app.css`: black on white,
the chords bold over the words, the bar lines grey with the bars' numbers over them (3.21.0), a row never split over two pages, the titles
of the sections kept with their first rows). It opens the browser's print window, where *Save
as PDF* saves them (the page's title the song's and its performer's meanwhile: the PDF's name).
On for a song with lyrics; without bars or times, their lines.

**The lyrics** (3.9.0; 3.10.0: shown in a card, `app/lyrics-sheet.js`, under the tracks until
3.11.0, since 3.12.0 the tab *Lyrics* of the timeline's card; their tools in the tab *Lyrics*,
between *Bars and chords* and *Tracks* (3.13.0; before, after *Tracks*), on a computer only,
`app/lyrics-panel.js`; `src/lyrics.js`).
In the tab, *Edit text* opens in the card a box for the words of the song, pasted from
anywhere: a line per line sung, a blank line between verses (the box is open while the song
has none); *Done* keeps them, and so does leaving the box. *Sync lyrics* (3.12.0; before:
*Align*) places each word on the recording, every word from the start: Whisper (OpenAI, MIT
licence) runs in the browser with Transformers.js 3.8.1 (from jsDelivr), on the graphics card
with WebGPU (Chrome, Edge) or else on the processor, and
listens to the *Vocals* track (a song not separated has none: *Sync lyrics* says to separate
it first). The model chosen beside it, *Whisper small* (about 590 MB with WebGPU, 250 MB on the
processor) or *Whisper large-v3 turbo* (about 1.5 GB, WebGPU only: it hears better), is
downloaded from Hugging Face the first time and kept by the browser; nothing of the song leaves
the computer. The language is found from the words (Italian or English, by their short words),
or chosen in the menu beside it (English, Italian, Spanish, French, German, Portuguese). How
the words are placed (two passes: Whisper hears the voice, then reads the words over it; each
word then on the attack of the voice it starts with) is told under *Lyrics test page*, below:
the app and the page do it with the same code (`alignLyrics()`). Since 3.10.0 the first word
of a line goes where the voice comes in again after a pause (`src/lyrics-align.js`
`voiceEntries()`, `lineEntries()`: at least a quarter of a second at least 15 dB under the
note that comes, somewhere 25 dB under it, the entry at the start of its rise), when Whisper
put it earlier, in the note held at the end of the line before: the last such entry before the
second word of its line (a line of one word: the first one a third of a second after the word
before). Since 3.12.1 a line split by a silence of 2 s or more, one or two of its words on one
side and the rest on the other, has those few moved to the rest (`splitLines()`: in Winter Winds
"And my", heard at the end of the verse before an interlude, the rest of their line after it),
and a word left where Whisper heard it, no attack of the voice near, goes 0.15 s later
(`afterHeard()`); both told under *Lyrics test page*. Since 3.13.0 the lines the song sings
that the text lacks are added to it before the words are placed (lyrics found online often
write a line sung again, or a chorus, once; the score of a specific recording needs them all):
a line sung again where most of its words are heard, first the lines just before or after
where it goes, else lines from elsewhere in the text (`missingLines()`, told under *Lyrics test
page*). Words heard that the text has nowhere are not written (3.14.0; 3.13.0 wrote five or
more in a row as Whisper heard them, too often wrong: a line missing is quicker to type than
wrong ones to take away). The text keeps the priority (nothing is ever taken away); the message
after the sync says the lines added and the bar of each ("Added 4 lines the song sings and the
text lacked: “…” ×2 (bar 72), …"), and *Undo* takes them away with the times. It takes a minute or two for a song; the tab shows a dot meanwhile, the panel what
Whisper is doing, and *Stop* stops it (the card is read-only meanwhile); done, the card shows
the lyrics.

**The lyrics in the card** (3.10.0 to 3.11.0: the *Lyrics* card, under the tracks; 3.12.0: a tab
of the timeline's card, `renderStage()` in `app/app.js`). The tabs *Tracks* and *Lyrics* are over
the card on a computer while the song has lyrics or the tools' tab *Lyrics* is open, on the
smartphone for a song with lyrics: *Tracks* shows the timeline and the tracks (the mixer too on
the smartphone), *Lyrics* the words in their place, the transport staying at the top. The card
keeps the tab chosen (in the browser, `euteria-stage`); it goes to *Lyrics* when the tools' tab
*Lyrics* is opened, *Edit text* opens the box or *Sync lyrics* is done, and to *Tracks* when the
tab *Tracks* or *Bars and chords* is. The song as the chord chart writes it
(`beatOf()`, `chartWords()`: what the card shows is what the score for MuseScore gets): its
sections, each starting a row under its name (in the colour of the timeline), their bars side by
side, a bar line between them. Since 3.11.0 each bar is as wide as its words (each beat at least
38 px, 32 on the smartphone, wider where its chord or its words need it), as many on a line as
fit, the lines filled but the last (3.10.0 to 3.10.1: bars at least 280 px wide, a whole number
of them, so that the bar lines stayed in line as in a chart, and words far apart). A bar wider
than the card wraps its words. In each bar its number, the note that starts on it, and its
beats (the slots a chord may start on: four in 4/4, two in 6/8), a dotted line between them:
the chord that starts on a beat over it (in the key and the names shown), the words written on
it under it (the beat each starts in, a word just before a beat on it: above). As the song plays its number is
gold (3.17.0; before, the bar lit whole), a gold line runs across its beats and the word sung is
gold; the card scrolls inside itself (as
high as the window under the transport) to keep the bar playing in view, but not for three
seconds after it is scrolled by hand. A song without bars, or lyrics without times yet, shows
the lines of the words.

*Text and chords* (3.11.0; beside *Bars* over the words, before 3.12.0 by the card's title)
shows the song instead as a song book or a chord site writes it (*Bars* back; the choice kept in the browser,
`euteria-lyrics-view`; on the smartphone too; off while the card shows only the lines). A row
per line sung (`textRows()` in `app/lyrics-sheet.js`), its words on the left, on the same beats
as in the bars, each chord over the beat it starts on: over the word sung there, or over a space
where no word starts. In a line a chord is shown where it changes, the first in the row even
the same as before, and those of a bar without its words; a bar line where each bar starts,
the bar's number over it (3.21.0, as in *Bars*: `data-num` on the bar line, shown by
`.lt-bl[data-num]::before` in `app/app.css` in a thin band over the chords, gold while the bar
plays; in the PDF 7 pt grey), also on the bar line a line starts with in a bar shared with the
line before.
A line runs from the bar line of the bar of its first word (3.13.0: always; the pickup after
it, the chord of the bar over the space before it: "| C And | C the road runs | G on and on") to
the end of the bar of its last word, closed by a bar line (3.13.1: "| G on and on |"), or to
the next line, when it starts in that bar (no bar line: the bar goes on in the next row). A bar
shared by two lines (the end of one, the pickup of the next) is in both rows, each with its
own words: the second row starts with its bar line again and the chord playing over its first
word ("| C Oh the | G morning comes"). Before 3.13.0 a line started from its first word when
the chord ran on into its bar, without the bar line: the pickup first ("Down by the water |
Babylon"), and a pickup in a bar of its own left that bar's line out. The bars without words
between two lines: one or two, in
the section of the line before, at the end of its row; more, rows of their chords ("| G | G | D
| D |"), one for each section; so too the bars before the first line (not those before the
first chord or word) and after the last (up to the last chord). The sections' titles over their
first rows (a line's section: that of its first bar line after the pickup); a blank line in the
text (a new verse) leaves more space. As the song plays the word sung is gold and its bar
shown, the card keeping its row in view (3.17.0: its bar line gold; before, the bar lit whole).
A click on a word selects it and takes the song to the start of its bar, a click on a chord or
a bar line to that beat; Shift-click, Alt+← →, double-click, copy, cut and paste and Backspace
as in the bars; dragging only in the bars, where the beats are seen.

Corrections by hand, in the card, on a computer. A click on a word selects it (outlined) and
takes the song to the start of its bar (playing, it plays on from there); a click on a beat
takes the song to that beat and marks it (outlined, 3.12.0: where words are written and pasted;
3.17.0: only the part of it clicked, its chord or its words' line, not the whole beat; a click
beside the words of a beat selects those words, as a click on a word). The bar playing (3.17.0)
is no longer lit whole, which looked like a bar selected and like the loop: in *Bars* its number
is gold, with the line running across its beats and the word sung; in *Text and chords* its bar
line.

The loop (3.17.0, `showLoop()`), only shown in the card (it is set in *Tracks*), as *Tracks*
shows it: the beats in it on the loop's colour, a band over them, an edge where it starts and
where it ends. In *Bars* each beat as far as the loop runs in it (the edge at its point in the
beat); in *Text and chords* the bars in it whole and, of a bar it starts or ends in, the beats
shown there in it (a chord, words), its edges on the first and the last of them (on a bar line
there: the bar line). Drawn again when the loop is switched on or off or moved; not printed;
on the smartphone too. A song looping without the loop in sight (the end of a passage played
again and again) is plain to see there.
Dragged in *Bars* (a ghost of the word follows the pointer, the beat under it lit, the card
scrolling at its top and bottom edges), a word goes to the beat it is dropped on
(`shiftWords()`): where the *Vocals* track starts a sound in that beat (its attacks and where it
comes in again; since 3.12.0 anywhere in it, up to a little before the next beat; 3.10.1 to
3.11.0: before its half, the part after it written then on the next beat), else at the start of
the beat; with the words already on that beat (after them, moving later; before them, moving
earlier); the words it passes over are pushed on, each a beat after the one before it where it
was so (on the same beat where it shared it), as far as needed, never past the first or the
last beat of the song (the move cut short there). Shift-click selects the words from the one
selected to the one clicked: dragging one of them moves them all, as they are. Alt+← → (⌥ on a
Mac) move the words selected a beat; a double-click writes a word again in its place (Return
keeps it, Esc leaves it; more words split it, all on its time; none takes it away); Backspace
(or Delete) takes the words selected away; Esc, or a click elsewhere, lets them go.

The chords (3.15.0, `writeChordAt()`): a double-click on a chord, or over a beat where none is
shown (in *Text and chords* over a word, or an empty bar), opens a field in its place with the
chord of that beat as shown (in the key of now); Return writes it as the fields of *Bars and
chords* do (`editor.writeBeat()`: the one way EUTERIA writes chords, kept in the song's own key;
several spread over the beats after it in the bar; none takes the chord of the beat away), Tab
writes it and opens the field of the next beat with a place for a chord (in *Bars* every beat;
in *Text and chords* those drawn; Shift+Tab back), Esc leaves it, a click elsewhere writes it;
one step to undo. A chord shown at the start of a line as the one playing there is written on
that beat. On a computer; the smartphone's card reads only.

The words missing (3.12.0, `writeWords()`): a double-click on the words' line where there is no
word (an empty beat in *Bars*, under its chord; a space in *Text and chords*, or, 3.15.0, the
line kept under the chords of a row of chords, on a computer and not printed; before 3.15.0 a
chord too) opens a box there; Return, or a
click elsewhere, writes its words on that beat (the first where the *Vocals* track starts a
sound in it, as a word dropped there; the others after it, on the same beat), selected: into
the line of the words around them when both are in one line, else the nearer line within a bar
(the one before when as near), else a line of their own (so too from a row of chords of the
text: a line between the two); Esc leaves the box. Copy and paste (3.12.0, `copyWords()`,
`pasteWords()`): Ctrl+C (⌘C on a Mac) copies the words selected, their text for any other app
and, for the app, their rhythm (the beat of each from the first, how far into it, their lines);
Ctrl+X cuts them (taken away as by Backspace); Ctrl+V pastes them on the beat clicked, or on the
beat of the word selected, before it: in their rhythm, into the line there as the words written
(a whole line copied as a line of its own), the words after them pushed on as by a drag, those
sharing a beat still sharing it, those copied without a time pasted without one. Text copied
elsewhere goes a word per beat from there, its lines as lines. The words pasted are selected.
The keys and the page's own copy, cut and paste event (the system's clipboard): the event comes
with the keys on Windows and Linux, a moment after them in Chrome on a Mac (through its Edit
menu), not at all in Safari; the card waits for it a moment (150 ms) and then does it itself,
and an event coming later still for keys it acted on is not acted on again (3.17.0: before, the
card acted at once and Chrome's event after it pasted the words a second time).

All the words are alike (3.10.0 to 3.11.0: those moved, and those pushed, were placed by hand,
in blue, `hand`, and *Realign* aligned the others again around them). *Sync lyrics* places them
all again, from the start; Whisper does not listen to the whole song again when it already did
in this session (the same Vocals track, language and model). Words without a time yet are
dashed, on the beat of the word before them. *Edit text* again: the words still there keep their
times (the longest sequence of words the two texts share), a word changed takes the time of the
one it replaces, one added between two others a time just after the one before it, lines added
before the first or after the last none yet (dashed: to place by hand, or with *Sync lyrics*).
Each change (the words, a sync, a word moved, written, pasted or taken away, the language) is
one step to undo, a change to save, kept in the browser until it is saved in the project
(`music.lyrics`). On the smartphone the card is read-only: a tap on a word takes the song to the
start of its bar.
The lyrics go with the analysis of the song to the community (below), into the chart (*Lyrics*,
above) and into *Text and chords (PDF)* (above).

**The timeline** shows, from the top: the notes (2.21), the sections, the chords, the bar
numbers under them (each number in line with its chord), the time scale, then the
waveform with the bar grid over it, the loop and the playhead; on a computer the lanes are
named beside them. On the phone the time scale is under the waveform (2.22), 40 pixels
high, for a finger to drag it, and the tracks follow in the same card (before 2.22, a card
of their own, and a line of help under the timeline: the gestures are in the Instructions
now). The lanes and the tracks are two panes of the timeline (2.22), each with its two
canvases: on a computer the lanes stay in view (sticky) while the page scrolls down the
tracks. Over it, in one row on a computer (in a few on the phone), are the tools of the
chords and then *Zoom* (see *Editing the grid and the chords*). The loop and the playhead
are drawn over the waveforms only, so that the bars and their chords stay free to be
clicked. On a computer every
track has its own row, with its switch and volume beside it (a track that is off is
drawn dimmed); on the phone the row is the Original Track. Mouse and finger work alike
on the waveforms: a tap or a click places the playhead (the yellow line), dragging from
inside the loop moves the loop and keeps its length, dragging from anywhere else drags
the playhead, to place it exactly. A tap or a click on the time scale places the
playhead too; a tap or a click on a chord, or on a beat of the chord lane, selects its
bar, to write its chords (with a mouse, the cursor goes in the field of its first beat;
a click again on the bar, in the field of the beat clicked: 2.20).
Dragging the time scale scrolls (with
momentum on a touch screen). A drag that selects bars (on the chords or the sections), takes
a stretch of the bar numbers, or moves clips or the loop, scrolls the view when it reaches an
edge of the timeline or goes past it, faster the further it goes, and goes on there (2.15:
before, a long stretch had to be chosen zoomed out);
pinching, ctrl+wheel (a trackpad pinch) or the buttons of *Zoom* (at the right of the
timeline's toolbar) go from the whole song (100%) to about 100 pixels per second, and a
tap on the percentage goes back to the whole song.
The overview, the grey strip above the bars, shows the whole song, the part in
view and the loop: dragging the frame of the view or of the loop moves it (the loop by
the finest step the overview's scale allows: the bar, mostly), a tap elsewhere brings the
view there.

**The clips of the tracks** (2.10.0, on a computer). Every track, stems, Original Track
and takes alike, is played as its clips: at first one, the track whole. The strip at the
top of its row has a block for each clip, over the part of the waveform it plays. A click
on a block selects that clip (shift-click, or Ctrl-click, ⌘-click on a Mac, 2.17: more of
them, on any track, a click again on one of them leaving it out; **Ctrl+A**, ⌘A: every
clip of every track, 2.17; *Escape* lets them go; clips and bars selected for their chords
never go together). Whatever is done to one of the clips selected is done to all of them
together: moved, trimmed and faded (2.17 for these two), cut, deleted, copied. **C**, or *Cut* in the
tab *Tracks* (2.14: the tools of the clips there, each with its key under its name, and
how to use them beside them), cuts the clips selected at the playhead: place it with a
click in the waveform, which keeps the clip selected, then C; the part after the playhead
stays selected, to cut it again further on. **X**, *Delete* or *Backspace*, or *Delete*
in *Tracks*, deletes them: the track is silent there. Dragging a block moves the clips
selected together, by the eighth note as the loop's edges (Alt: freely), kept where they
were against the beats (a take played a little behind the beat stays as far behind it);
never before the song, and past its end the song grows. Clips may overlap (2.15; before,
a clip moved over others covered them): where they do, both play, added together, as two
tracks would, and the one moved last is on top. A click where they overlap takes the one on
top, a click again on it the one under it, and so on round; shortening one (its edges) is
the way to keep them apart. Dragging the
edges of a block shortens or lengthens the clip, to the eighth note, as far as the
track's audio goes; where an edge lies inside another clip, the edge is taken first. With
several clips selected (2.17), the same edge of each of them moves as much as the one
dragged, each as far as its own audio goes; the edge of a clip not selected trims that
clip alone, and selects it alone. The knobs under the strip, at the corners of the clip selected or of
the one under the mouse, fade it in and out: the curve and the part it lowers are drawn
over the waveform; with several selected (2.17), each of them gets the same fade, as long
as the one dragged. Every change is a step to undo (the clips of several tracks changed at
once are one step); the audio itself is never touched (a
take or a stem cut keeps its whole audio in the project, and the parts left out come back
with their edges). An edge that cuts the sound fades over 4 milliseconds, so that it does
not click; two clips that go on from one another, as a cut leaves them, play on without a
break. The song plays, exports (MP3: a cut Original Track alone is exported too) and is
saved with its clips, a separation gives the stems the cuts of the Original Track, and the
phone plays them and shows them in its waveform, without the strip, as it does not edit
them.

**Clips from one track to another** (2.23.0, on a computer). Dragged up or down, the clips
selected on one track go to the track the pointer is let go on, where they played in the
song (the eighth-note step and Alt as for any move): the best passages of several takes
gathered in one, pieces of the drums in a take. A clip keeps the audio it came with (the
track it was cut from: moved back there, it is that track's own audio again) and plays as
the track it is in now plays, when it is on and at its volume, but through the bus of its
audio, so a piece of the drums moved to a take is still not transposed. Its waveform is
that audio's, and its edges go as far as that audio goes. The Original Track neither gives
nor takes clips (the stems play in its place), and clips selected on several tracks move
only in time. The move is one step to undo, the clips of both tracks in it; the selection
follows the clips. A track deleted (✕) while clips moved from it play in other tracks stays
in the song as their source only, and a message says so: shown nowhere, silent, its audio
saved with the project; it leaves the song once none of them plays it any more (those
clips deleted, or their tracks), and an undo brings it back. The MP3 export and Copy play
the clips with the audio they came with.

**Copy and paste** (2.11.0, on a computer): tracks, or parts of them, from one song to
another, or within the same song. **Ctrl+C** (⌘C on a Mac), or the copy button of
*Clips*, copies the clips selected, on one track or several, as they sound: their fades
and the 4-millisecond edges are in the audio copied, and what lies between two clips of a
track is silence (and where they overlap, their sum). The copy stays in the page while other songs are opened (not after the
page is reloaded) and replaces the one before. **Ctrl+V** (⌘V), or the paste button
(its tip says what it pastes), puts it at the playhead of the song open, as takes: one
for each track copied, the first at the playhead and the others where they were against
it, named after the track and the song it comes from (*Bass (Autumn Leaves)*), with its
volume. A take pasted is a take like one recorded (its own MP3, saved in the project;
Sync, ✕, Undo; its clips are cut, moved and faded as any other), selected at once, to be
moved; pasted from the drums, it goes with them and is not transposed. It takes room
among the takes of the song, as a recording does. The audio is copied from the audio
thread a few seconds at a time, so the song goes on playing; the tempo and the key are
not changed (the takes play at the song's own, as recorded ones).

**The loop** (2.5): the bar numbers choose a stretch of the song for it. A tap or a click
on a number takes that bar; dragging along the numbers takes a stretch by the eighth note
(half a beat in 3/4 and 4/4, a beat in 6/8; with the song zoomed out so far that the
eighths are too close together, by the beat or by the bar: zooming in brings the eighths
back); shift-click takes in more bars. The stretch is marked in the lane of the numbers,
and *Loop*, in the transport (the key L on a computer), loops it; with the loop on, a new
stretch is the loop at once. Bars selected (a section, or bars of the chord lane) chosen
after the stretch are looped instead (2.20: a section selected, then *Loop*). *Loop* with no
stretch chosen, or one out of view, starts the
loop at the bar being played (or in the middle of the view if the playhead is elsewhere),
16 seconds long, at most half of what is in view, in whole bars; a loop already placed and
in view stays where it is. The edges of the loop are dragged, and the loop moved from
inside it, by the same step as the stretch along the numbers (2.6.1: the eighth note when
zoomed in enough, else the beat or the bar; before, they snapped to the nearest bar or
beat; Alt or Option moves them freely): with a finger by their handles on the edge of the
time scale by the waveform (its foot on a computer, its top on the phone), with a mouse also
anywhere along them; on a computer [ and ] put the start or
the end of the loop at the playhead. While the song plays, the view follows the playhead,
except for a few seconds after it was moved by hand.
The eye (*Show*, in the tab *Bars and chords* on a computer; on the phone over the
timeline, beside *Bars and chords*) shows or hides the sections, the grid lines and the
chords (open: shown and editable, closed: hidden, a closed eye on the tab; the choice is
kept with the song, in this browser, and saved in the project). On a computer the same eye
is also at hand in the timeline (2.17): a small square button before the one of the
notation (*DO RE MI…* or *C D E…*, beside *Chords* in the column of the tracks); with the
bars and chords hidden their lanes go, and the eye waits
beside the time scale, before *All stems*, to show them again (the focus of the keyboard
goes with it). On the phone, until 2.22, when nothing was over the waveforms, the line
under the timeline said why first (no bars yet, or hidden). Bar numbers start from the number saved by
EUTERIA (Python). Each chord is written where its beat is (2.7: a short mark under one that
starts inside its bar), and a name too long for its room uses the following empty bars.

**Editing the grid and the chords.** The editor of EUTERIA (Python) is in two places: the
grid in the *Song analysis* tab (*Tempo and grid*, beside *Detect tempo*, 2.14), the chords
in the tab *Bars and chords* on a computer (2.14; chords or a section clicked in the
timeline open it, the timeline staying where it was under the mouse) and over the timeline
on the phone.
Both are always at hand, with the chords selectable in the timeline as long as the eye is
open:

- **The grid** (the row under the buttons that find): *BPM* (20-400, by half beats per
  minute; *×2* and *÷2* double or halve it; at another speed, a grey line says the tempo
  played, for example *96 BPM at this speed* at 80% of a song at 120), the meter (4/4,
  3/4, 6/8; a song without bars keeps the meter alone, for the metronome and for the grid
  to come) and the first beat, where a bar starts: *Set first beat* puts it at the
  playhead, on the beat the tempo detection found nearest to it if one is within a third
  of a beat (else exactly where the playhead is), and the field beside it moves it by
  hundredths of a second. It corrects a detection that missed the first beat: the bars
  and the chords stay with the music and the whole grid, and the count-in, follow the new
  first beat. Each change rebuilds the grid from the first beat, both ways, as EUTERIA
  (Python) does. Chords and bar numbers stay with their bars measured from it, so a bar
  that appears or vanishes at the start of the song shifts nothing. A song without a
  grid starts at 180 BPM as in EUTERIA (Python), once the first beat is set; *Detect
  tempo* makes the grid from the tempo found (below). In a grid in parts (3.4.0, below)
  the fields are those of the part at the playhead, and a line under them says which
  (*Part 2 of 3 of the grid, from bar 17*): its BPM, meter and first bar line are changed
  there, the other parts stay where they are (the chords, sections and notes of each part
  stay with its bars, counted from its first one). *Set first beat* in a later part moves
  its bars so that one starts at the playhead, its first one by less than half a bar.
- **Bars fixed by hand** (3.5.0, a computer: the group *Fix bars* of *Bars and chords*,
  between *View* and *Chords of the bar*: *Merge* and *Split*, ‹ and › under them, so that
  the tab stays one row down to 1280 px). They act on the stretch chosen last in the bar
  numbers (a click takes a bar, dragging a stretch by the beat or the eighth) or on the bars
  selected in the chord lane, whichever came last. *Merge* makes the bars selected one (a
  stop cut by the detection into a bar and a short one becomes one long bar); *Split* starts
  a bar where the stretch starts, and where it ends inside a bar (the stretch a bar of its
  own), and splits a bar selected whole in two at the beat nearest its middle; ‹ and › move
  the start of the bar selected (its first one) a beat earlier or later, the bar before it
  getting longer or shorter (a 2/4 bar moved along with a click or two). Bar lines go only
  on beats; the music does not move, only where the bars fall, so the beats, the metronome
  and the loop stay where they were. The chords go to the bar and beat they fall on, the
  sections and the notes over the bars they covered; a long bar keeps the chord boxes of
  its meter, on its first beats. Each change is said, one step to undo, and a change to
  save (`music.bar_fixes`). The fixes stay over the bars the parts make whenever the grid
  is rebuilt; those in a part whose tempo, meter or first beat is changed go with its bars
  (said), those after the playhead of *Detect tempo from here* too, and *Detect tempo* over
  the whole song starts afresh. A bar longer than its meter clicks as a stop (its first beat,
  then silence), a shorter one its beats; MusicXML writes them as the grid in parts does.
- **The chords** (2.7: beat by beat): a bar has a field for each beat a chord may start on,
  four in 4/4, three in 3/4, two in 6/8 (beats 1 and 4), side by side over the timeline,
  each with the number of its beat while empty. A tap or a click on a bar in the chord lane
  selects it with its first beat (2.20); a tap or a click again on the bar selected takes the
  beat it is on (lit in the bar and under its field; on a chord's name, that chord's beat,
  even where the name runs over the next beats), and on a smartphone opens the keyboard
  there (the first tap only selects). With a beat chosen so (or a field clicked, or Tab and
  ← → among the fields), Ctrl+C or ⌘C copies its chord alone, and Ctrl+V or ⌘V puts a chord
  copied alone on the beat of the field, in every bar selected; after a first click they
  copy and paste the bars, as before (*Copy* and *Paste* always do). 3.15.0: a chord typed
  is written the one way EUTERIA writes chords (below) when its field is left (Tab, Return,
  a click elsewhere), the field showing it so. Dragging
  along the chords (or shift-click) selects several bars (the bar numbers are for the
  loop). No bar is selected when a song opens, so the keys stay the transport's (← → five
  seconds) until a bar is chosen; ‹ and › start from the bar at the playhead, and Escape
  lets the selection go, as does *Deselect* on a computer (2.15: beside the name of the
  sections, in their orange, while bars are selected; beside *Bars*, in its light blue,
  another lets go of the stretch chosen on the bar numbers while the loop is off). A chord typed in a field goes on that beat of every bar selected
  (an emptied field removes the chord of its beat; where the bars selected differ, the
  field shows …). Chords typed one after the other in one field are spread over the rest
  of the bar, as a chart reads them: two typed in the field of beat 1 go on beats 1 and
  3, three on 1, 3 and 4, more than the beats left share the last ones. Return (*next*
  on the phone keyboard) goes on to beat 1 of the following bar, so a song is entered
  bar after bar without leaving the keyboard; on a computer Tab goes on to the next beat
  (from the last one, to the next bar; Shift+Tab back), and ← → at an end of the text
  to the field beside. *Copy* and *Paste* copy the chords of the bars selected, beat by
  beat: pasted into several bars they repeat to fill them, pasted into one bar they all
  go in from there. The sections wholly in the bars copied go with them (2.15: a section
  selected is copied with its name): pasted, they take the place of the sections in the
  bars pasted into, repeated with the chords, and are numbered again (*Verse 1* pasted
  after it becomes *Verse 2*); one step to undo. Part of a section copies its chords only.
  3.20.0: the notes wholly in the bars copied go with them too, so that a note goes where
  its chords go: pasted, they take the place of the notes wholly in the bars pasted into,
  repeated in the same way. *Cut* (Ctrl+X, ⌘X) copies the bars selected and takes away
  what it copied (their chords, the sections and the notes wholly in them), one step to
  undo; with *Paste* it moves bars forward or back (Verse 2 cut and pasted a bar later:
  its chords, its name and its notes a bar on). The words stay where they are sung: they
  are kept by time, not by bar. With a beat chosen, Ctrl+X or ⌘X cuts its chord alone.
  On a computer, Return with bars selected opens *Bars and chords* at their field. On a computer: a click puts the cursor in the field of the beat
  clicked, a key from A to G starts a chord on the beat lit, ← → move the selection
  (Shift: extend it), Delete clears it, Ctrl+X, Ctrl+C and Ctrl+V (⌘ on a Mac) cut, copy
  and paste.
  With another meter the chords move to its beats, by where they fall in the bar (from
  4/4 to 6/8, beat 3 goes on beat 4 of 6/8; two landing on the same beat share it). A
  project saved before 2.7 has one text a bar (*C G*): it opens with its chords spread
  over the bar, the same way.
- **The tools of the chords**: on a computer the tab *Bars and chords* (2.14): *View* (the
  eye), *Chords of the bar* (the fields of the beats), *Bar* (‹ n ›), *Edit* (*Cut*, *Copy* and
  *Paste*, *Clear chords*: it removes every chord and keeps the grid, *Undo* brings them
  back; a grid not wanted is hidden with the eye) and *Note* (2.21, where *How to* was:
  its lines are in *Shortcuts* now, under *Chords*, *Sections* and *Notes*); on the phone
  (over the timeline, 2.5) the eye and *Zoom*, then the fields of the
  beats in a row of their own, then the field *Note*, then the bar with *Cut*, *Copy* and *Paste*,
  then the notation and *Clear chords*. What they do (chords cut, copied, pasted, cleared, bars renumbered) is said in
  the band of the messages. A button beside *Chords*, in the column of the timeline (on the
  phone, beside *Clear chords*), switches every
  chord between letters and the Italian names, written in capitals so that the m of a minor
  chord stands out (*REm7*, *SOL7*): it says the notation it changes to (*DO RE MI…* while
  the chords are in letters, *C D E…* in Italian); the choice is kept in this browser, and
  the fields take either, the Italian names in any case (*DO7*, *Do7*, *do7*).
- **Detect chords** (the third button of *Song analysis*): the chords found (below) written in every
  bar, on the beat where each starts (2.7; before, one chord a bar or two on its halves):
  a change on beat 3 of 4/4 (beat 4 of 6/8) needs little evidence, on the other beats
  clearly more, so a chord heard for a moment does not change the bar; a bar without a
  clear chord stays empty. Pressed again, it
  writes them again as they were found, in place of the chords changed or typed since:
  the song keeps what was found, so this is at once, on the phone too, and after a
  change of tempo or first beat the chords go in the new bars. With the playhead past the
  first bar (3.4.0) it reads *Detect chords from here* and writes them from the bar of the
  playhead on, the bars before keeping theirs (those typed by hand too): the grid put right
  from a point on, the chords found go in its bars from there. They are suggestions to check
  by ear: the model often writes a triad where a seventh is played (G for G7, Dm for
  Dm7), and the names are spelled in the key of the song.
- **The chords follow the key**: with the song transposed (*Key*) and *Transpose chords*
  ticked (under *Key*; ticked when a song opens the first time), the timeline, the fields of
  the beats, *Text and chords* and the chart for MuseScore show the chords moved with it, and
  a line under the fields says so. Unticked (3.5.0), the key moves the audio alone and the
  chords stay where they are (3.14.0; before, they went back to as written): as written, for
  playing with a capo, or where the key took them. So the key raised by 2 with it ticked,
  then unticked and brought back to 0, leaves the audio as recorded and the chords a tone up,
  the line under the fields saying by how much each is moved. Ticked again, nothing moves; the
  next change of key moves the chords from where they are. Kept with the song (in this
  browser; in the project `practice.transpose_chords: false` when unticked and, 3.14.0,
  `practice.chord_shift`, the semitones the chords are moved by, when not the key's with it
  ticked or 0 with it unticked), each change one step to undo (the key with the chords it
  moved). A chord typed is kept in the song's own key, so the project saved is the same in any
  key. The analysis shared (*Share analysis*, the community) has the chords as shown (3.14.0),
  and one taken in is shown as it was shared, kept moved back.
- **How the chords are written** (3.15.0, `src/chordspell.js`): one way for each chord, the
  one MuseScore prints from the chart, so that the chart prints what the app shows. In
  letters, without brackets, the notes altered or added after the chord from the lowest: C,
  Cm, Cdim, Caug, Csus4, Csus2, C5, C6, Cm6, C69, C7, Cmaj7, Cm7, Cm7b5, Cdim7, Cm(maj7),
  C7#5, Cmaj7#5, C9, Cmaj9, Cm9, C11, Cm11, C13, Cm13, C7sus4, C9sus4, C7b9, C7#9, C7b5,
  C7#11, C7b13, C7b9b13, C13#11, Cmaj7#11, Cm9b5, Cadd9, Cmadd9, C7add13, C7no3, C7alt;
  brackets only where MuseScore writes them (Cm(maj7), Cm(maj9), Cdim(maj7), and the notes
  altered of a triad: C(b5), Cm(#5)). A chord is read whichever way it is typed (m, mi, min or
  - for a minor; maj, M, Δ or ^ for a major seventh; dim, o or °; aug or +; ø; the notes in
  brackets, with commas, + and - for # and b; add9, (9) or /9; 7(9) is a ninth, 9(13) a
  thirteenth, 7(13) a seventh with the 13th added) into its parts (`readSuffix()`: the
  third, the seventh and how far the chord goes, the sixth, sus, the 5th, 9th, 11th and 13th
  altered, the notes added and left out, alt) and written again from them (`spellParts()`);
  written so it stays so. The root and the bass stay as typed (in letters or in the Italian
  names; ♭ and ♯ typed, the suffix's too). What cannot be read (two ninths, C7b9#9; a word
  of one's own) stays as typed. Written so: a chord typed in the fields of *Bars and chords*
  or in the *Lyrics* card (`chordView().store()`), those of a project or an analysis read
  (`src/grid.js readChords()`: a song saved before shows them so, the same chords), and every
  chord shown (`chordView().show()`); the chords detected are written so already. The
  guide's *How to write chords* has the table of what to type and what it becomes (its
  entries checked by the tests). Only chord names move: a
  root (C to B, or DO to SI), its sharp or flat, what follows it as it is (m7, maj7,
  7(b9), sus4, ø, 6/9…) and a bass after "/"; other words (N.C., %, x2, Coda, Solo) stay
  as they are. The new names are spelled from the key of the song, estimated from its
  chords: the notes of the key, then the others as b2, b3, b5, b6 and b7 (Bb7, not A#7,
  in G), raised for diminished and half-diminished chords (C#°7, F#ø7 in C), and a bass
  as a note of its chord (D7/F#). With the key at 0 the chords are shown as typed.
- **Bar numbers**: *Bar* shows the number of the bar selected; typing another number
  renumbers every bar from it (the bar number offset of EUTERIA (Python)), for a pickup
  bar or a song that starts in the middle.
- **Bar 0, the lead bar** (3.20.0, `leadBeats()` in `src/grid.js`): a song whose first beat
  comes before its first bar line (it starts in the middle of a bar, or with a pickup) has
  those beats as a bar of their own, bar 0, shorter than its meter; the first whole bar is
  still 1. Before 3.20.0 those beats were in no bar, and no chord could go there. It is
  shown and edited as any bar (the lanes of the timeline, *Bars and chords*, the card's
  *Lyrics*). Its beats are the last of the bar (3.20.1, `leadFrom()`; 3.20.0 had its slots
  from its first beat): in 4/4 one beat is beat 4, three are 2, 3 and 4, each slot on its beat
  counted back from the bar's end; the slots of the beats the song does not have are empty, at
  its start: their fields in *Bars and chords* are off with bar 0 alone selected (the cursor on
  its first beat), their cells in the card's *Lyrics* grey, taking no word and no chord, and a
  chord written there (with other bars, or pasted) goes to its first beat when that has none
  (`foldLead()`); its chords as 3.20.0 wrote them, read, go to their beats (`liftLead()`). The
  metronome counts its beats as the last of a bar, the accent on bar 1, as before. The chart
  for MuseScore writes it as a whole bar when it has chords or words, and leaves it out when it
  has neither (applause before a live song). A grid built from its anchor makes
  it (`buildGrid()`); a project saved before 3.20.0 opens with it (`readGrid()`), what is
  kept by bar (chords, sections, notes) a bar on and the numbers as they were, and so do the
  edits kept in the browser by an older version (`applyGridEdits()`: those without `lead`),
  and an analysis shared before (`pasteShared()` in `src/shared.js`: its lyrics, by bar, a
  bar on with its chords). It is the lead bar when it starts on the first beat of the song,
  off the bar lines of the first part (its anchor, tempo and meter), and bar 1 on one: a
  bar 0 merged with bar 1 by hand is a long bar instead, and a project saved by 3.20.0 has
  it in its bars, which an older version shows as a short bar 0.
- **The sections** (2.2): the form of the song, in a lane of its own at the top, over the
  chords (*Sections*, beside it on a computer), each section a coloured block along its bars with
  its name. The names are *Intro*, *Verse*, *Pre-chorus*, *Chorus*, *Bridge*, *Solo*,
  *Interlude* and *Outro* (in Italian *Intro*, *Strofa*, *Pre-ritornello*, *Ritornello*,
  *Bridge*, *Assolo*, *Interludio*, *Finale*), the letters *A* to *D* of a jazz form, or one
  typed (*Other…*, up to 24 characters); a name that comes back is numbered in order (*Verse
  1*, *Verse 2*; *A1*, *A2*, *B*, *A3*). The lane selects as the bars do, a section at a time:
  a click or a tap on a section selects all its bars, on a bar without one that bar; dragging
  along the lane, or shift-click, takes in more. A click or a tap on the bars selected opens
  the menu of the names (under the click on a computer; a panel at the bottom of the screen on
  the phone, the page moving up so that the bars selected stay in view over it), with *Remove
  section* when they hold one. Bars selected on their chords are named the same way, by a
  click on them in the lane of the sections: so a section can be given to part
  of another one, which keeps the rest of its bars. With the loop on, a section clicked or
  tapped is looped, from the first beat of its first bar to the end of its last one;
  shift-click takes in more sections, and a click on a section among several selected loops
  that one alone (the menu opens once the loop is on the bars selected). A stretch chosen on
  the bar numbers is the loop at once too (shift-click there takes in more bars), and
  shift-click on the time scale moves the edge of the loop on its side to the nearest beat
  (inside the loop, the nearer edge comes in). The loop's handles are dragged as before. The sections stay with their bars when the grid is rebuilt
  (BPM, ×2, ÷2, meter, first beat, a new tempo found), as the chords do, and are saved in the
  project as `music.sections` (`first_bar`, `last_bar`, and `kind` or `label`), which EUTERIA
  (Python) leaves alone.
- **The notes** (2.21): a text over a bar or a run of bars (*play it loud, with
  distortion*), in a lane of its own at the very top, over the sections (*Notes*, beside it
  on a computer), with a line where each bar starts, always. Each note is a block along its
  bars with its text, cut to fit; notes may overlap (one for a section, one for a bar of it,
  never two on the same bars), and the lane then grows a row, the longer note over the
  shorter. A click on a bar in the lane selects it and puts the cursor in the field *Note*
  (the tab *Bars and chords*; on the phone, under the chord fields, where the first tap
  selects and a tap again opens the keyboard); dragging along the lane, or shift-click,
  selects more bars; a click on a note takes its bars. A section selected (in its lane: that
  click leaves the keys free, Space still plays) and then a click on its bars in the lane of
  the notes gives the note of the whole section; a click again there, the note of one bar.
  The field shows and takes the note of the bars selected, those exactly, and says which;
  Return keeps it, Escape gives back the one before, an empty note is taken away (one step
  to undo, said in the band of the messages). The notes stay with their bars when the grid
  is rebuilt, are saved in the project as `music.notes` (`first_bar`, `last_bar`, `text`,
  up to 2000 characters), and stay in EUTERIA: *Cut*, *Copy* and *Paste* take those wholly
  in the bars selected with their chords (3.20.0; before, they left them), and the chord
  chart for MuseScore has none. On a computer the mouse resting a moment on the lanes shows
  what they say, whole, in a box beside it: the notes of the bar (each with its bars), its
  chords with their beats (*Bar 12: Dm7 (1), G7 (3)*), the name of its section with its
  bars; useful when the song is zoomed out and the lanes cut them short.

Every edit is kept in the browser at once, so nothing is lost if the page closes; until
it is saved, a dot on *Save* says so (on the phone, the line under the grid in *Song analysis* too). Leaving the song for the
Library or another song then asks, as EUTERIA (Python) does: *Save*, *Don't save* (the
song goes back to what its file has) or *Cancel*. A song opens with the name its file
gives it (an audio file, its file name); a click or a tap on the name at the top turns it
into a field to rename the project (Return or leaving the field keeps the new name,
Escape the old one). A new name is a change to save, as the bars and chords are, and
on *Save* the file takes it too (2.5.2): in its folder in Chrome and Edge (the browser
moves the file to the new name; not onto a file EUTERIA may write there, and if the
browser cannot move it or refuses, the file keeps its name and the message says so), in
the library on the phone, and in a copy downloaded or shared. Chrome, as it is now,
renames a file only for a page that may write the file's folder (the feature
`FileSystemAccessRenameRequiresParentWritePermission`, on by default; earlier Chrome
asked only for a click just before), and EUTERIA holds the file alone: the rename is
mostly refused (`NotAllowedError`). *Save* then opens the save dialog in the file's
folder, with the new name filled in (2.6.2): confirmed, the project is written there
whole and read back, then the old file is removed (a rename in two steps; the same
project, its settings and its place in the songs opened kept); cancelled, or the same file
chosen, the project is saved in its file as before, the message says the file keeps its
name, and the dialog is not opened again for that name until the page is. Should the
dialog not open in the click of *Save* (Chrome opens it only right after a click, and a
permission asked for first may use that up), the project is saved in its file and the
message offers *Rename…* (2.6.3), whose own click opens the dialog and does the same;
were the dialog refused again, the message says why. Where Chrome
allows it, the file is simply renamed first, right after the click, then written
(2.6.1). Both the rename and the dialog want the click to be recent (Chrome allows them
only within about five seconds of it): since 3.3.2 *Save* gives the list of the songs
opened 0.8 s to say whether a file of the new name may be written by EUTERIA, and which
entry is this file's, then renames; if the list has not answered, it opens the save
dialog at once (before, it waited on the list, and a list that did not answer let the
click run out: nothing was renamed, and *Save* seemed not to work). *Saving…* shows from
the click on, and a *Save* asked while one runs (a second click, Ctrl+S, *Save* in the
question of *Library*) waits for it instead of starting another; *Library* during a
*Save* waits for it too. A file whose name is not the project's (renamed before 2.5.2, or by hand) takes
it at any *Save*, even with nothing else changed.
**Save** (top right, Ctrl+S or ⌘S) writes the name, the grid, the chords and the
practice settings (tempo, key, loop, volumes, tracks
on, the order of the tracks) in the song's `manifest.json`, in the fields EUTERIA
(Python) uses, and the takes recorded (see below) in the project:

- phone: the song in the library is updated;
- computer, Chrome and Edge: the file itself is updated (the browser asks once for
  permission to write it);
- computer, Safari and Firefox, which cannot write files: *Save a copy* downloads the
  song with the changes;
- an audio file becomes an EUTERIA project (`.euteria`) holding it, with its grid and
  chords, named as the song (renamed or not): in the library on the phone, where you
  choose in Chrome and Edge, downloaded elsewhere; so does a new empty project the
  first time it is saved on a computer.

**Save as new project…** (the card *File export and sharing*, beside *Share project*)
asks a name (the song's, with *(copy)* after it, to start with) and saves the song as it
is now, with its tracks, takes, bars, chords and settings, in a new project with a new
identity: a second song in the library on the phone, a new file where you choose in
Chrome and Edge on a computer (downloaded in the other browsers). The song goes on as
the new project; the one saved before stays as it was saved, its changes not saved
having gone with the copy.

**New empty project** (in the Library) asks a name (*New project*, *New project 2*… to
start with) and opens a project with no audio of its own, to record into: a grid at 120
BPM in 4/4 for the metronome, the loop and the chords, 16 bars long until a take goes
past them. On the phone it is in the library at once; on a computer *Save* asks where
to put it. *Detect tempo*, *Detect chords* and the separation have nothing to analyse
there; the metronome, the takes, the bars and chords, the loop and the MP3 export work
as in any song. Its manifest has no audio members, only `audio.length_seconds`.

Every song reopens as it was left (tracks, volumes, tempo, key and fine tuning, loop, position, zoom,
the part in view, the grid shown or hidden, the edits not saved yet): the settings are
kept in the browser. A project opened for the first time starts from the practice
settings saved in it: tempo, transposition (if the project was left transposed), the fine
tuning, loop, volumes and the tracks that are on.

On a smartphone or a tablet it is best to add EUTERIA to the Home Screen (in Safari:
Share, then *Add to Home Screen*; in Chrome: the menu, then *Add to Home screen* or
*Install app*) and use it from there: Safari may delete the data of websites that have
not been opened for a while, never that of Home Screen apps. The Home Screen app has a
library of its own, separate from the browser's. Once loaded, the app also works without
a connection (a service worker keeps a copy of it); in Chrome and Edge it can be
installed as an app, which then opens `.euteria` files directly. The Home Screen app
keeps the status bar above the page, opaque (no `black-translucent` style): iOS 26 draws
a dark fade over the top of an app that runs under the status bar. An app added to the
Home Screen before version 0.4.5 keeps the old style, as the system reads it only when
the app is added: its Library then says to delete it from the Home Screen and add it
again. Its library is deleted with it, so first save the projects changed on the phone
(*Share project*, then *Save to Files*).

**Recording takes** (every device and browser). *Record*, the red dot beside *Loop*,
records what you play over the song: if the song is paused it starts it from the
playhead. *Record* again, as *Stop*, ends the take and the song and goes back to the
start (of the loop, if it is on); *Pause* ends both where they are. A take may go on
past the end of the song (an audio file, a project, an empty project): playback goes
on, the song and its grid grow ahead of the playhead, and once the take is added the
song is as long as its longest take (deleting the take shortens it again). While a take is
recorded its waveform grows in the timeline, in red: on a computer in a row at the
bottom (*Recording…* beside it), on the phone in a lane under the waveform. It is drawn
as large as it can be, so a quiet input shows as clearly as a loud one; a flat line
means nothing is coming in. The input is chosen in the tab **Recording** (the panel
*Recording input* on the phone): the menu lists the microphone of the
phone or the computer and the audio interfaces connected, such as a guitar processor on
USB-C. The browser names them only once the page may use the microphone, so the first
time ↻ asks for that permission, then lists them; the list follows what is plugged in
and out, the choice is kept. The meter beside the menu (under it on the phone) shows the
level of the input in dB, as in recording programs, for a few seconds after an input is
chosen and while recording: green, then yellow from −12 dB, red from −3 dB (too loud:
the take may distort; 0 dB is the loudest a take can be), and a line that holds the
highest peak for a moment. The sound is recorded as it is (no echo
cancellation, noise suppression or automatic gain, made for calls) and is not played
back through the app while recording: you hear yourself from the instrument, the amp or
the processor, which has no delay.

**The level of a take.** A song is mastered: loud and even, its average close to its
peaks. A take comes in as played, its peaks far above its average, and from an input
that leaves room to spare (an audio interface peaks around −18 dB, a phone's microphone
lower still): beside the song it would be much too quiet, and raising its volume would
push its peaks over full scale. So once recorded, a take is raised to sit about 6 dB
under the song (as a guitar in a band), measured as programme loudness is (ITU-R
BS.1770: the take, and what played while it was recorded); its few highest peaks are
held under −1 dB by a limiter that lowers them instead of cutting them. A take already
loud enough stays as it is, and with no track of the song playing it is brought to
−20 LUFS. The message after the take says by how much it was raised; its volume stays
at 100%, free to change (`src/level.js`).

Every take is a track at the bottom of the tracks (a row of its own in the timeline on a
computer, drawn in red; its grip moves it elsewhere), with its switch, its volume, a red
✕ that deletes it at once (*Undo* brings it back; on the phone it sits between the grip
and the name) and **Sync**. The take is lined up with the
song from what the engine was playing while each sample came in, minus the delay of the
devices that the browser reports (the sound on its way to the ears, the input on its way
to the page). What it does not report, as the delay of Bluetooth headphones or speakers
(a few hundred milliseconds), or the buffers of a guitar processor on USB (about 100 ms
with a Tone Master Pro), is corrected with *Sync*: it moves the take earlier (−) or
later (+), in milliseconds, and the next takes from the same input get the same *Sync*,
so it is set once per setup. Wired headphones, or the outputs of an audio interface,
keep the delay small and known.

**Align** (2.6.0) finds that *Sync* by itself. A take holds only what was played, not the
song, so it cannot be lined up as the stems are, by comparing it with the mix; it is
lined up with the bars instead. Once a take is recorded in a song with bars, the attacks
of its notes are found (the energy of the signal's slope rising by about 7 dB within
8 ms) and set against the beats of the grid: a part played in time puts most of them at
the same distance from a beat, or from an eighth note between two beats, straight or
swung, and that distance is the delay. It is looked for between 100 ms early and 300 ms
late, within one beat, so that a whole beat cannot be mistaken for it. When the take is
20 ms or more out, the message after it says by how much, with **Align**: one tap puts the
take (with the loop on, all its passes) in time and keeps that *Sync* for the next takes
from the same input, which then come in on time. The answer is given only when one
distance clearly wins: a solo full of syncopations, or eighth notes as strong on the beat
as off it, may give none, and the take is then lined up by hand as before; a take is lined
up with the grid, so a grid off the music puts the take off it too (`src/take-sync.js`).
Tested on synthetic takes (quarter notes, straight and swung eighths, comping, from 96 to
240 BPM, from 40 ms early to 220 ms late, a distorted sound) and on the test songs moved
by known amounts: found within 2 ms, or no answer.

With the loop on, each pass is a take, and the recording goes on until it is stopped
(2.20; before, the song stopped after the third pass): the last three whole passes are
kept, and the message says how many were recorded. A pass cut short (the first, when
*Record* is pressed inside the loop; the last, by *Stop*) is kept only if no pass is whole;
the audio of the passes that can no longer be kept is let go as the recording goes on. While recording, jumps, tempo, key and the loop wait,
as they would move the song under the take; volumes and tracks on stay free. A take can
be recorded with the song slower or transposed: it is then brought back to the song's
own tempo and key, so that it follows tempo and key afterwards as the stems do, and
stays with them (with the light colouring of a stretched sound). Takes recorded, deleted
or moved are changes to the song, as the bars and chords: *Save* writes them in the
project, *Share project* sends them, and leaving the song asks first. A phone keeps
about 15 minutes of takes per song in memory, a computer much more, the takes deleted
that *Undo* can bring back included (a take being recorded takes their room first); when
there is no more room the take ends and the app says so.

On an iPhone the audio session plays and records while the input is open, and plays only
once it is closed (some seconds after the last take). Chrome and the other browsers of
the iPhone use Safari's engine, so they behave as Safari. With Bluetooth headphones, iOS
may switch them to their call mode while the microphone is open: wired headphones or an
audio interface sound better. EUTERIA (Python) does not show the takes.

**Separating the instruments** (computer, Chrome or Edge). A song without stems (an
audio file, or a project holding only the Original Track) shows *Separate instruments*
first in the *Song analysis* tab; once the song has its stems the button stays there,
grey, and says the instruments are separated already. Where the project goes is settled
first, so that a separation left to run on its own is saved when it ends (2.19.2): a song
that is already a project saved in a folder gets its stems in that same file, written once
the separation is over (EUTERIA asks once for the permission to write it); an audio file,
or a project of the library, asks where to save the EUTERIA project (`.euteria`) it is
going to make. Meanwhile the song's file is read whole: Chrome empties the file chosen in
the save dialog as soon as the choice is confirmed, and the name suggested is the
project's own, so a project renamed and saved, then separated, could be emptied before it
was read ("The requested file could not be read") and then removed. Now the file chosen,
if it is the song's own, gets the stems, or what it had back if the separation does not
end; a separation that fails in place leaves the file as it was. The first time, it
downloads the separation model
(336 MB, or 669 MB for graphics cards without 16-bit floats), which then stays in the
browser. A bar in the *Song analysis* panel shows the progress, the speed and the time left
(the band of the messages, under the transport, shows them too, and the tab its percentage);
*Stop* ends it and saves nothing. The stems are written as MP3 at 320 kbps, with the
Original Track (kept as it is if it is an MP3 or AAC file, else written as MP3 too), the
grid, the chords, the practice settings and the takes recorded over the song, and the
project opens in the player with every stem on. A stem that comes out empty, because its
instrument is not in the song (louder than −40 dB, 1% of full scale, for half a second at
most in all, in windows of 50 ms: the faint leftovers of the other instruments), is left
out, and the message at the end names it; an instrument that plays, even softly or for a
moment, stays (`src/silence.js`). The song keeps playing while it is
separated; another song opens once the separation is over. A 4-minute song makes a
project of about 70 MB, light enough to send over WhatsApp and to keep on a phone. On a
phone, and in browsers that cannot separate, a note under the tracks says what is
needed.

**The version** of the app is shown next to its name. **Update** (at the top right of
the Library) looks for a new version and, if there is one, switches to it at once; the
settings of the open song are kept, and changes not saved are asked about first. A gold
dot on *Update* says that a newer version is online. When online, the app always loads
its newest files anyway: the service worker asks the site whether each file changed, and
uses the copy it keeps only without a connection.

## Modes

Two modes, chosen from what the device can do:

- **Full mode** (computer with Chrome or Edge and WebGPU): separate songs into six
  stems (vocals, drums, bass, guitar, piano, other) inside the browser, plus everything
  in listening mode.
- **Listening mode** (phones, tablets, Safari, Firefox): open a project, choose the
  stems, set volumes, change tempo and key, loop, bar grid, chords, record takes, MP3
  export and sharing. A note under the tracks of a song without stems says how to
  separate it. Since 2.6.0 a phone or a tablet plays the projects a computer prepared:
  the bars, chords and sections are seen and edited there, but not detected (see
  below).

**Tempo and chord detection** (computers, on request, as the separation). A computer with
Chrome or Edge and a graphics card WebGPU can use finds the beats with the full model of
Beat This! on it; another browser, or a computer whose graphics card WebGPU cannot use
(asked when a detection starts), with its small model on the CPU (about 10 MB to download
the first time instead of 191, the same steps, a few seconds more; a first downbeat found
wrong is more likely there, and is put right with *Set first beat*). The chords are found
by the same model everywhere. A phone or a tablet has no *Detect tempo* nor *Detect
chords* (2.6.0; from 2.3.0 to 2.5.2 it ran the small model): Safari on iPhone cannot
give ONNX Runtime the WebAssembly memory it asks for (`RangeError: Out of memory`, then
`no available backend found`), so the project is prepared on a computer and played
there with its grid, chords and sections, which can still be edited by hand.
**Detect tempo**, in the *Song analysis* tab (2.14: its three parts are *Stem separation*,
with *Separate instruments*, on a computer, *Tempo and grid*, with *Detect tempo* beside the
grid it makes, and *Chords*, with *Detect chords*, in the order they are used), finds the beats and the
downbeats of the song with Beat This! (see *How the tempo detection works*) and makes
the grid from them: the tempo, the meter (4/4 or 3/4; two beats a bar become a 6/8) and
the first beat, the first downbeat. Under the buttons come the tempo of the grid and its
meter; a meter found wrong is changed there, and a first beat found wrong is put right with
*Set first beat*.

**The grid in parts** (3.4.0). A recording whose tempo or meter changes (a live one: the
band speeds up or slows down, stops a little longer, plays half a bar more or a beat less;
an interlude in 3/4 in a song in 4/4) gets a grid in parts, each with its own tempo, meter
and first bar line, found from the beats and downbeats (see *How the tempo detection
works*); a song whose beats are steady stays one part, as before. Where a part starts off
the bar lines of the one before, the bar before it is irregular: what is left of a bar
goes to the bar before when it is less than half a bar (a stop held longer: a long bar),
else it is a bar of its own (two beats of a 4/4: a short bar); a long bar whose rest has no
beat in it (a stop) takes it whole. A gold line in the bar numbers marks where a part
starts, with its tempo (and meter, when it changes) beside the number when there is room.
The message says how many times the tempo or the meter changes. **From the playhead**:
with the playhead past the first bar the buttons read *Detect tempo from here* and
*Detect chords from here*, their tips name the bar. *Detect tempo from here* keeps the grid
before the playhead as it is (its bars, numbers, chords, sections and notes) and makes it
again from the playhead on: a bar starts there, on the beat found nearest within a third
of a beat, the tempo and meter are those of the music after it, and the changes further on
are found again; what was kept by bar after the playhead goes to the new bar nearest in
time. It is the help where the detection went wrong: in a passage where the model hears the
downbeats every two beats, the playhead on the right downbeat makes it right from there.
The two buttons stay separate: the tempo first, then the chords from the same point.
Both are at once with a song analysed already (the beats and the chords found are kept), and
*Undo* brings back what they replaced. **Detect chords** finds the chords with BTC (see *How the chord recognition works*) and writes
them in the bars, finding the tempo first for a song without a grid. The song plays
meanwhile; the band of the messages, under the transport, tells the progress with a bar, the grid and the chords wait for the end, and a separation started meanwhile waits too. The new grid replaces
the one the song had (bars numbered from 1, chords kept with their bars) and is shown.
The tempo found is said, with a warning when it varies in the song, and how many bars
got a chord. The song is analysed as it was recorded, whatever the tempo set to play
it: the grid is right at 100% and follows any tempo; at another tempo a grey line beside the
BPM says the tempo played (`96 BPM at this speed` at 80%). What was found is kept in this browser and written in the
project by *Save* and by the separation, so a song is analysed once: pressed again,
the buttons bring back the grid or the chords as they were found, at once (what they
replace comes back with *Undo*). The changes they make are changes to
save. Only in a browser without workers or WebAssembly does a song never analysed have no
buttons: its grid is the one it brings, or one made by hand.

**The metronome** (a tab of its own, after *Tempo and key*, every device, and a round
button with a metronome in the transport, between *Loop* and *Rec*, M on a computer) is
only the click: the tempo and the bars of the song stay those of *Song analysis*. It clicks on the beats of the grid, each on the beat found in the
song when there is one near it (*Detect tempo*), so it stays with a recording whose tempo
moves, a live one above all, as one steady tempo would not; it follows the tempo set,
the loop and every jump. In a grid in parts (3.4.0) each bar clicks with the beats of its
own meter (as set for that meter); a bar longer than its meter, a stop, clicks its first
beat and is silent until the next bar; a bar shorter clicks the beats it has. Its tempo
field and the buttons per beat are those of the part at the playhead. Its first group, *Click*, has *On*/*Off*, its tempo in BPM, a
button per beat of the bar and the *Volume* up to 200% (a slider on a computer, and the
value, as for the tracks; 100% is as loud as the click was up to 0.10); the buttons per beat,
for the meter of the grid: a click makes a beat an accent (a higher click), then
silent, then a beat again, for example the first beat accented, or only 2 and 4. The
tempo field says the song's tempo; changed, the click goes steadily at its own tempo,
from the first bar, and *Follow the song* brings it back (a new tempo of the grid does
too). A song without bars clicks at the metronome's own tempo from its start, with the
meter in *Song analysis*. The second group has the *Count-in* (*Off*, *Auto*, 1 or 2 bars;
*Auto* by default, 2.20: two bars when the song comes in more than a quarter of a beat
before the downbeat the count-in ends on, a pickup or a start inside a bar, else one) of
clicks before the song starts, before playback and before a take, with the
beats as set, heard only with the metronome *On* (the same for the key M and the round
button), and *Plays*, *Count-in only* (the default, 2.7.1: the metronome counts the bars
in, then goes quiet) or *Whole song*. *Silent bars* is a group of its own in the tab,
a mode of the metronome as *Speed training* under it is (2.5.1), for the whole song only
(dimmed with the count-in only): its switch *On*/*Off* (2.5; *Off* with every song, the rest
of its row dimmed), then *Clicks for* N *bars, then mute for* M *bars* (*bar* for 1),
*Random 💀*, and *What to mute* over its menu: *Mute metronome and tracks* (the default: the
band drops out, to keep the time alone), *Mute metronome only* or *Mute tracks only* (the
click goes on; 2.14, the names before were without *Mute*).
*Random* makes the muted bars come unannounced, as many on the whole, the first N bars
always on; while it is on, a line under the row says so with the numbers set. The bars
are counted from where the song starts (those of the count-in are not). The count-in is on
the bars of the grid (2.5): it ends on a downbeat, and the song comes in where it is in
that bar. From before the sound of the song, the silence before it is skipped and the
count-in ends on the downbeat of the bar the sound begins in: a song that starts with a
pickup (a note on beat 4, or an upbeat) has it sound with the last beats of the count-in,
and bar 1 comes in on the next downbeat. From the playhead later in the song, or from the
start of a loop, it ends on the downbeat of the bar that starts there, or else of the next
one, going on over the song up to it (from beat 3, beats 1 and 2 alone, then the song with
3 and 4). A moment of silence (0.4 s) comes before its first click (2.5.1), so that the
click is heard even when the way out to the ears wakes up a little late (Bluetooth
earphones, a phone): otherwise the first click could be lost, and the count-in would seem to
end on the song's first downbeat. The volume, the metronome's own tempo, the beats (per meter) and *What to mute* are
kept in this browser, the same for every song. The rest is not: every song opens with the
metronome *Off*, the count-in *Auto* (2.20; before, 1 bar), *Count-in only* (2.7.1; *Whole song* from 2.5 to 2.7)
and the silent bars *Off* (when switched
on: *Clicks for* 4 *bars, then mute for* 2, *Random* off), whatever was set before (2.1.2: a
*Random* left on from an earlier session no longer silences bars unannounced). (The settings kept before 2.0
go back to *Mute metronome and tracks*, the new default.)

**Speed training**, the last group of the metronome's tab, under its own title: *On*/*Off*
(as the metronome's) and the *Passes per step* on the first row; *From*, *Up to* and *Step*
on the second. Switching it on sets the speed to the one it starts from (*From*, 70% to
start with, changed while it is on it sets the speed again), without a step to undo.
Then, with the loop on, the speed changes by its *Step* (5%) every so many passes of the
loop, *Up to* the speed set (100%), and says when it gets there: a hard passage comes up
to tempo, or a little over it, a little at a time, with no need to slow the whole song
first (2.19). A line under it says how it works, and another one asks for the loop while it
is off. Its settings are kept in this browser; it is off whenever a song opens. On the
computer its fields have no arrows (the keys and the number do), so that the tab keeps its
one band at 1280 px.

There is no server and no account: the audio stays on each device, and projects
travel as files (for example over WhatsApp).

## Project files

- **`.euteria`**: light project for EUTERIA Web, written by EUTERIA (Python) with
  *Export for Webapp version*. A zip (members stored, not compressed) holding
  `manifest.json`, `audio/original.mp3` and `audio/stems/<stem>.mp3` (MP3, 320 kbps
  CBR, no ID3 tags). The manifest is the one of `.musicproj` with `format_version` 4,
  `variant: "web"` and `audio.tracks`, which gives for every audio member its codec,
  bitrate, sample rate, channels, exact length in samples (`frames`), and the MP3
  encoder delay and padding read from the LAME/Info tag. Transposed tracks are left
  out: EUTERIA Web transposes live. Since EUTERIA 4.3 every track is at 48 kHz (the
  stems' rate; the Original Track is resampled when needed) and as long as the
  Original Track, so that every browser decodes them all alike. Files from 4.2 keep
  the Original Track at its own rate; they still open, and the web app lines the
  Original Track up with the stems (see below).
- **`.musicproj`**: full project written by EUTERIA (Python), same layout with 16-bit
  WAV audio.
- **Takes** recorded in EUTERIA Web go in the same zip as `audio/takes/<id>.mp3` (320
  kbps stereo, or 160 kbps mono for a mono input), listed in `manifest.audio.takes` with
  their title, the moment of the song where they begin (`start`, seconds), `sync_ms`,
  the input, the date, and the tempo and key they were recorded at (the key with the fine
  tuning, in hundredths of a semitone, 2.18); `audio.tracks` gives
  their exact length, delay and padding as for the stems, and `practice` their volume
  and switch (keys `take-<id>`). A take pasted (2.11) has no input and gives the song
  it was copied from (`pasted_from`), and `bus: "drums"` when it comes from the drums
  (it plays with them, not transposed). EUTERIA (Python) ignores them.
- **The tempo detection**: `music.beat_tracking` keeps what it found: the times of the
  beats and of the downbeats (seconds, to the millisecond), the tempo, meter and anchor
  of the grid made from them, how far the beats stray from one tempo (`drift_ms`), the
  model, where it ran (`backend`: the graphics card, or the processor when the card
  could not), how long it took (`seconds`) and the version of EUTERIA Web. *Detect BPM*
  makes the grid from it again.
- **The grid in parts** (3.4.0): `music.grid_parts`, written only when the grid has more
  than one part, lists the parts after the first (whose tempo, meter and anchor are
  `bpm`, `time_signature` and `first_beat`, as always): `start` (seconds, its first bar
  line), `bpm`, `time_signature`, and `hold: true` when the bar before it is the rest of a
  stop. `beats` and `bars` are written in full as always, so a reader that knows nothing
  of parts (EUTERIA Web before 3.4.0, EUTERIA Python) shows the same bars; the chords of a
  bar are the slots of its own part's meter.
- **The chords found**: `music.chord_recognition` keeps the chords BTC found, as
  `segments`: `[start, end, label, p]` (seconds, BTC's label as `A:min7`, `C` or `N`
  for no chord, the mean probability of that chord over the segment), with the model,
  where it ran, how long it took and the version of EUTERIA Web. *Detect chords* puts
  them again in the bars of the grid of now.
- **The chords of the bars**: `music.chords` keys each bar with chords by its index
  (`"0"` is the first bar of the grid) and gives its slots (2.7): a text for each beat a
  chord may start on, four in 4/4, three in 3/4, two in 6/8, `""` where none starts, for
  example `"6": ["Dm7", "", "G7", ""]`. Before 2.7 a bar had one text (`"Dm7 G7"`); such
  a project opens with its chords spread over the bar (two on beats 1 and 3) and is saved
  with slots. 3.15.0: the chords read are written the one way EUTERIA writes them
  (`readChords()`: `"Dm7(b5)"` read as `"Dm7b5"`), and are saved so.
- **The clips** (2.10): `audio.clips` keys every track cut in EUTERIA Web (`"original"`,
  a stem, `"take-<id>"`) to its clips, in the order they were placed (2.15: they may
  overlap, the last one on top; before, they never did and were in the order they play):
  `from` and `to` (the part
  of the track's own audio, seconds), `at` (where `from` plays, seconds from the track's
  start: a take's Sync moves its clips with it; 2.23: it may be negative, a clip moved to a
  take placed before the take begins), `fade_in` and `fade_out` (seconds), and `src` for a
  clip moved from another track (2.23): the key of the track whose audio it plays, `from`
  and `to` being in that audio. A track whole is not listed; an empty list is a track that
  plays nothing. The audio members stay as they are.
- **Tracks kept as sources** (2.23): `practice.track_sources_only` lists the tracks
  deleted whose audio clips of other tracks still play. Their audio members and entries
  stay in the project; they open hidden, off, with no clips of their own.
- **Stems and the Original Track deleted** (2.13): a stem deleted with ✕, or left out by
  the separation as empty, is `null` in `audio.stems`; the Original Track deleted leaves
  `audio.original_member` `null`. Their audio members, their entries in `audio.tracks`
  and their volume and switch in `practice` go with them. A project without the Original
  Track opens with its stems on, unless `practice.track_enabled` says otherwise.
- **The order of the tracks**: `practice.stem_order` keeps the order of the six stems,
  as EUTERIA (Python) reads it; `practice.track_order`, written by EUTERIA Web, lists
  every track in its order, the Original Track and the takes too. A project without
  `track_order` opens with the Original Track first, the stems in the order of
  `stem_order`, then the takes.
- **The names given to the tracks** (2.15): `practice.track_names`, written by EUTERIA
  Web, maps a track's key to the name given to it (one line, up to 40 characters); a
  track not listed shows its own name.
- **The details of the chord chart** (2.16): `music.chart_credits`, written by EUTERIA Web,
  holds those given of `title` (one of its own; 3.18.1: the project's name too when typed in
  place of another title), `subtitle` (no
  longer shown since 3.5.0, kept), `composer`, `arranger`, `lyricist`, `copyright` (no
  longer shown since 3.7.0, kept), (3.5.0) `transcriber` (one line each, up to 120
  characters) and (3.7.0) `instructions`, the Directions (up to 60); without it the chart is
  titled with the project's name. 3.18.1: always written by a save, `{}` when none is given,
  so that the details open as they were saved, nothing filled in from the tags.
- **Bars fixed by hand** (3.5.0): `music.bar_fixes`, written only when there are some,
  lists the bar lines added (`bar_line: true`) or taken away (`false`) by hand at a
  `time` (seconds), over the bars the tempo, the meter and the parts make; `bars` holds
  them already, so a reader that knows nothing of them has the same bars.
- **The recording** (3.0): `music.recording`, written by EUTERIA Web, holds those given of
  `performer`, `album` and `year` (one line each); without it nor `music.chart_credits` (the
  details never saved, 3.18.1), the tags of the Original Track's file give them, if it has any.

**The community** (3.3.0, `src/community.js`, `app/community-flow.js`). *Search the
community…*, in the group *Import* of *Song analysis*, and *Publish to the community…*, in the
group *Project* of *File export and sharing*, open one window with four views. Nothing of the
community is asked for before the window opens (no search when a song opens): then the SDK of
Firebase is loaded from Google's site (13.3.0: Firebase Authentication and the Lite SDK of Cloud
Firestore, some 400 KB, cross-origin modules that `sw.js` leaves alone). *Search*: the title and
the performer of the song (*Song*, in *File export and sharing*; the title alone without one)
searched at once, the words free to change. Each record holds the words of its title, performer
and (3.6.0) composer (lower case, no accents, no
brackets, no featured artist, no track number, no little words: `wordsOf()`), and a search reads
those holding the longest word typed (at most 50), then keeps those holding them all, the same
title and performer first, then those of about the same length as the song (within 3 s), then
the most liked, then the newest. Each analysis shows its song and recording, its length beside
the song's, as on the record or an arrangement, who transcribed it (3.6.0; before, the public
name of who published it) and when,
its likes and what its author says of it; *Import* pastes it onto the song's bars (its arrows
too), ♡ likes it, *Report* (another's) sends a reason and a word. Nobody deletes an analysis from
the app since 3.5.0, its author either: only the console of Firebase does, so that no account
can empty the community. *Publish*: off without bars; pressed without the composer or who
transcribed the song (*Song*), it asks for them (*Transcribed by* empty takes first the name
last typed there in this browser: one's own, as a rule, not one brought by an analysis); the
song, what it holds (bars, sections, chords), as on the record or *My own arrangement*, a
description, and who transcribed it, the name shown beside the analysis (3.6.0: the public
name chosen apart, the account's Google name to start with, is gone); what goes online is the
analysis (never audio, never the notes) with the details of the song. The same song (the same
title and performer, the composers not different) published again by its author, of the same
kind, updates it (*Update*, with the date it was published; `sameSong()`). *Sign in*: with Google (its window opens straight
from the click, the SDK being loaded as the view opens), or an email and a password: a new
account gets a link to check its address (*I opened the link* reads the account again), needed
to publish; *Forgot the password?* sends a link to choose a new one. Searching and importing need
no account. *Account*: who is signed in, *Sign out*, *Delete the account* (3.5.0: what it
published stays in the community, with who transcribed it; Firebase deletes only an account signed
in a few minutes before, otherwise the window says to sign in again first). Errors are said in words (no connection, the free quota of the day
used up, a refusal of the rules, a wrong password, Google's window blocked).

The data, in Cloud Firestore: `analyses/{id}` `{v, title, performer (3.6.0: may be empty,
with the composer given), composer (3.6.0), album, year, words, titleKey, duration, bpm,
meter, kind ("record" or "arrangement"), note, analysis (the `.euteria-analysis` as JSON
text: 3.9.0, with the lyrics of the song when it has some, so that the rules did not change;
the results say *With lyrics* beside those that have them), owner, ownerName (3.6.0: who
transcribed it), created, updated, likes}`,
`analyses/{id}/likes/{uid}`, `reports/{id}` `{analysis, by, reason, at}` and `users/{uid}`
`{name, lastPublish}`. The rules (`firestore.rules`, pasted in the console of Firebase): anyone
reads the analyses; only someone signed in with an address checked (a Google account always is)
writes, and only their own; every field checked (sizes, kinds); a new analysis at most a minute
after the previous one (the user's `lastPublish`, written in the same batch); a like at most per
person, its count moved by one with the like itself; reports written by whoever is signed in and
read only in the console, where the owner of the project deletes what must go; an analysis is
deleted only there (3.5.0: `allow delete: if false`). The web settings
of Firebase in `src/community.js` are public by design: the rules guard the data. The free plan
(Spark) is enough: 50,000 reads and 20,000 writes a day. The tests stand a fake driver in for
Firebase, whose servers they cannot reach, and load the real SDK from its npm copy to check that
the Firebase driver starts.

**The analysis file** (3.1, `.euteria-analysis`) is JSON: `format` (`"euteria-analysis"`),
`version` (1), `app`, `created`, `details` (those given of the details of the song, the
title always), `duration` (seconds), `music` (as `manifest.music` has them: `bpm`,
`time_signature`, `first_beat`, `beats`, `bars`, `bar_number_offset`, `chords`,
`sections`, and since 3.4.0 `grid_parts` for a grid in parts; never `notes`), and since
3.9.0 `lyrics` when the song has some: `{version (2 since 3.12.0: one of version 1, shared
by 3.9.0 to 3.11.0, is pasted with its words on the beats they were shown on then, as a project
of then, `keepBeats()`), text, language, bars}`, where each word
starts in the bars of its grid (the bar's index and how far into it, 12.5 the middle of the
13th; under 0 before the first bar; `times`, in seconds, for a song without bars), so that
another recording, with its own times, takes them on its own bars: imported, they are pasted
from the same bar as the chords (`pasteShared()` says how far its bars moved), in place of the
song's own (*Undo* brings those back), and the arrows of the import move them with the chords,
a bar or a beat of the chords at a time, while nothing else changed them. The version stays 1:
an older EUTERIA reads the rest and leaves them. A grid in
parts imported into a song without bars comes with its parts. A file of 3.1 also has a `fingerprint` of the recording,
left unread since 3.2. A file of a newer version is refused, with the advice to update
the app.
- **The lyrics** (3.9.0): `music.lyrics` `{version (2 since 3.12.0; 1 before), text (as
  pasted), times (where each word of the text starts, seconds to the millisecond, null where
  none: there once a word has one), language (when chosen)}`; the words are those of the text,
  a line per line, split at the spaces, in order (a word of punctuation alone takes the time of
  the word after it). Times of another number than the words are dropped. Version 1 has the
  times for the beats of then (a word written on the beat nearest to it, one on the "and" on
  the next beat), and 3.10.0 to 3.11.0 also wrote `hand` (the words placed by hand, by their
  index; 3.9.0 wrote `fixed`, the lines pinned, read as their words): 3.12.0 opens such a song
  with each word on the beat it was shown on (`keepBeats()`; not a change to save, the file as
  it was until it is saved again): first the words placed by hand from the half of a beat to its
  last fifth, written by 3.10.0 on that beat and by 3.10.1 on the next, just before the half
  (as 3.10.1 did, `keepHandBeats()`); then each word written on the next beat, sung in the
  second half of a beat (the "and"), at the start of that beat; `hand` and `fixed` no longer
  kept, nor written.
- **The fine tuning** (2.18): `practice.transpose_cents`, written by EUTERIA Web when the
  song is moved by some cents (−50 to 50, on top of the key of `transpose_semitones`);
  without it, none. The song's own tuning, measured, is not saved: it is measured again.
- **The chords moved** (3.14.0): `practice.chord_shift`, the semitones (−12 to 12) the chords
  are shown, typed and exported moved by, written when not those of before 3.14.0 (the key's
  with `transpose_chords` true or absent, 0 with it false): the chords left a tone up after the
  key went back to 0 with *Transpose chords* off. The chords in `music.chords` stay in the
  song's own key. Without it, as before.

## Lyrics test page (`lab/`)

The app does not link to it. It tried on real songs, before the lyrics came into the app
(3.9.0, the *Lyrics* tab, above), how well the lyrics pasted can be placed on the recording,
and it still shows what each pass found, which the app does not. On a computer, in Chrome or
Edge. It aligns the words as the app does (`src/lyrics.js` `alignLyrics()`).

1. **Song**: an EUTERIA project, its Vocals track by default (any other track, or an audio
   file, without bars).
2. **Lyrics**: pasted, a line per line sung (blank lines between stanzas are not needed:
   the parts come from the project's structure).
3. **Alignment**: Whisper (OpenAI, MIT licence) in the browser, with Transformers.js 3.8.1
   (from jsDelivr): small (`onnx-community/whisper-small_timestamped`, about 590 MB with
   WebGPU, 250 MB on the processor) or large-v3 turbo
   (`onnx-community/whisper-large-v3-turbo_timestamped`, about 1.5 GB with 16-bit floats,
   760 MB without; WebGPU only), downloaded from Hugging Face the first time and kept by the
   browser. The language from the lyrics (Italian or English, by their short words), or
   chosen.
   - Pass 1: the voice at 16 kHz in windows of 30 s at most, cut where it is quietest, each
     from 0.3 s before the voice sings, those without singing left out (its level in frames
     of 50 ms, against its own quiet and loud). A window starting with seconds of music
     alone pulled the times of its first words early (by a beat, in a test). Whisper says the words it hears and where each starts (the cross-attention of
     its decoder's alignment heads and dynamic time warping, as Transformers.js gives word
     times, the attention cut at the window's real length). The words pasted are lined up
     with the words heard (Needleman-Wunsch, the ends free; words compared without case,
     accents or punctuation, by edit distance): a word matched and trusted (alike, and of
     three letters or more or next to another match) takes the time it was heard, the others
     are spread over the singing between, by their letters; a word heard where the voice is
     silent is left out. A word that starts the other counts as alike ("you" and "you're");
     a word heard otherwise in its place, between two words matched, is a hint, its time
     kept when it falls in order between the words matched around it (a word heard
     otherwise anywhere else is no hint: among seven lines of one word, it could be any of
     them).
   - The lines missing (3.13.0, `missingLines()` in `src/lyrics-align.js`): before the words
     are placed, the text is compared with the words heard, and the lines the song sings
     that it lacks are added, one at a time, each the copy that raises most the score of that
     lining up (computed for every place a copy could go from the lining up before and after
     that place, done once): by 6 at least and by 1 for each word copied (about half its
     words heard there; a word matched gains about 2.5). First the line or lines, up to four,
     just before or just after where it goes, sung again (a line the text already repeats:
     one more after them, the likeliest; then the lines before, then those after); else up to
     eight lines from elsewhere in the text (a chorus written once), 3 more needed, where 3
     or more words heard between two lines are not matched. Words heard that match no line
     are left out (3.14.0; 3.13.0 wrote five or more in a row as lines of their own, as
     Whisper heard them, and too often wrongly). Not when words are kept where they are
     (`fixed`). Measured on the lab reports of three songs corrected by hand: on Bloody Mother
     Fucking Asshole (a line of the bridge sung four times, written twice; the last line sung
     three times, written once) it adds just the four lines missing, the text then word for
     word that of the corrected chart (315 words), and the words of the bridge no longer 3 to 8
     beats off; on Rivers of Babylon and Back to Black, whose texts are whole, nothing. With
     parts taken out of their texts (Rivers' second verse, half a chorus of Back to Black, the
     second chorus of Bloody) it puts them back; two short lines of Bloody's bridge taken out,
     found nowhere else in its text, are left to type (3.14.0; 3.13.0 wrote the words heard),
     as where Whisper hears nothing (the seven one-word lines of Back to Black's bridge). The
     report says the lines added (`added`: their index, `near` or `far`; 3.13.0 also `heard`).
   - Pass 2: Whisper reads the lyrics themselves over the voice (the words given to its
     decoder, a window at a time, from the times of pass 1) and says where each starts.
     Whole lines in each window, a comma after the last word of each line (the pause between
     lines, as Whisper writes one when it hears it), the word before the window read first
     (its time not kept), so that the first word is not pulled to the window's start.
   - The times kept (the result): a word heard where it was heard (pass 1 places the start of a
     line on its beat, where pass 2 often put it early); one not heard where pass 2 read it,
     when that falls between the words heard around it, else where pass 1 put it; a word not
     heard that falls where the voice is silent moved to where it sings again (2 s at most,
     never past the next word); the first word of a line, not heard, far from the second
     (heard), brought just before it (a note held at the end of the line before takes it
     early), unless both passes put it in the same place; a line with a silence of 2 s or more
     between two of its words (the voice not singing), one or two words on one side and more on
     the other, those few moved to the other side (3.12.1, `splitLines()`): after the silence
     the first where the voice comes in again (where it sings again, without an entry), the
     others evenly up to the next word; before it evenly from the last word to where the voice
     stops; not when one of them is placed by hand. In Winter Winds 3.12.0 left "And my" at the
     end of the verse before the interlude, 24 and 21 beats before where they are sung. Then
     each word on the attack of the voice it starts with: the attacks are where the spectrum of
     the Vocals track rises (spectral flux, 100 Hz to 6 kHz, frames of 32 ms every 10 ms,
     against its own level around), where the voice sings and does not get softer (the end of a
     note spreads the spectrum too); the words and the attacks are matched together (dynamic
     programming: each attack one word's, in order), each word to an attack from 0.1 s before
     its time to 0.45 s after it, the likelier the nearer to 0.15 s after it, or left there.
     Whisper puts sung words early, often by 0.1 to 0.35 s (in the closing before a consonant,
     at the end of the note before): measured on the Vocals tracks of two songs (an acoustic
     one, a soul one), the words so moved land on the eighth notes of the grid far more than
     Whisper's times (the concentration of their phase in the beat from 0.11 to 0.65, and from
     0.09 to 0.20 for the soul one, sung more freely), and the last words of the lines of the
     acoustic one on the downbeat they are sung on, where Whisper put them a beat before. A
     word heard by pass 1 that no attack took (none near it, a note sung legato) is put 0.15 s
     later (3.12.1, `afterHeard()`, the peak of the bell above; never closer than 0.03 s to the
     next word): on Back to Black and Rivers of Babylon corrected by hand after *Sync lyrics*
     of 3.12.0 (their lab reports replayed on their Vocals tracks), such words in the last part
     of a beat belonged to the next beat far more often than not: 177 words of 217 on the beat
     of the corrected chart instead of 168 for Back to Black, 99 of 113 either way for Rivers
     of Babylon. Not the words read by pass 2, whose times lean no way (on those songs the rule
     made none of them right and one wrong). The voice's pitch (pYIN) did not tell the words a
     beat off from the others, nor did the start of their vowel.
4. **Listen and judge**: the lyrics in a box as wide as the page, under the titles of the
   sections of the project they are sung in (by most of their words), the line sung lit and
   kept in the middle as the song plays (the Vocals or any other track), its word
   underlined; a click on a line plays from just before it; each line marked right or
   wrong; the result, pass 2 or pass 1 shown. A word is on the beat nearest to it (3.10.1;
   before, a word up to a fifth of a beat before a beat was on it). The lines added (3.13.0)
   are put in the lyrics' box too, and said. **Download the report**: a JSON file (version 4;
   3 before 3.13.0) with, for every word, the time kept and where it comes from (heard, a
   hint, read, spread; moved to a line's second word, to where the voice sings, to the rest of
   its line past a silence, to where the voice comes in, to an attack, later as Whisper hears
   early), both passes and their bar and beat; each line's section; the lines added; the
   words heard; the windows, the attacks found, the chart's options, the marks and the counts
   (no audio). **Download the chart with the lyrics**: the chord chart as the app exports it for
   MuseScore, with the options set in the app in the same browser (bars per line, Optimize,
   Repeats), and each word under the beat it starts on (`src/musicxml.js`, below).

Code: `src/lyrics-align.js` (pure functions: the lyrics, the lining up, the lines missing, the
singing, the windows, the times kept, the attacks of the voice, the section of each line),
`src/whisper-engine.js` (Transformers.js), both in `lab/` until 3.9.0; `src/lyrics.js` (the
two passes and the times kept, `alignLyrics()`; the times kept were, from 3.10.0 to 3.11.0,
those of the words placed by hand, for the app's *Realign*),
`lab/lyrics-lab.js` (the page). Checked with a stand-in for Whisper (a project of tone bursts
where invented words are sung): the real model runs only in the browser.

The Phase 0 test page that was at this address (the checks of a device, the sync tests, the
speed of the separation) was removed in December 2026; it stays in the history of the
repository.

## How the audio engine works

All tracks are held as 16-bit PCM in one AudioWorklet (`src/engine-processor.js`,
`src/engine-core.js`). The tracks that are on are mixed sample by sample into two
buses, the pitched instruments with the full mix, and the drums, and each bus runs
through one [Signalsmith Stretch](https://signalsmith-audio.co.uk/code/stretch/)
instance. Tempo and key change live, the tracks cannot drift apart, and the drums keep
their pitch, as in EUTERIA (Python). Volumes above 100% use the same soft limiter as
EUTERIA (Python). A track cut in clips (`src/clips.js`) is mixed part by part, each from
where it is placed, with its fades (a raised cosine), and with 4 ms at each edge that cuts
the sound (a part moved from another track, 2.23, reads that track's audio and goes
through that audio's bus); a part that goes on from the one before, as a cut leaves it, has no fade
(checked offline, rendered with the engine: silence where a part is left out, a fade half
way at half the level, no dip at a cut). Copy (2.11) asks the audio thread for the
audio of the clips (a copy, about ten seconds a message, the track playing on) and makes
of them one piece as the engine plays them (`bake()` in `src/clips.js`). During playback the sum goes through a limiter: where it would go over
−0.9 dB the gain drops at once, just enough, and comes back over 120 ms, so the peaks of
a song and a take played together are lowered rather than cut. While the metronome clicks
over the song the gain is held instead: on a loud song every click goes over the limit,
and a gain coming back at once made the whole song dip with each click and swell between
them (2.1.1 fixes it: about 3 dB of pumping at 100%, measured on what the engine plays).
A gain lowered for a click now stays down for two bars (or as many as the silent bars and
one more, 16 s at most), each peak within 2 dB of the limit holding it again (a click
lands on the song's waveform a little differently each time), and then comes back over
1.5 s: the song stays at one level, a few dB lower while the clicks are loud, within 0.01 dB
in the test. The count-in goes through the limiter too, and every start begins afresh.

The metronome is mixed after the stretchers, at its own pitch: the engine has the
song times of its clicks (`src/metronome.js`: the beats of the grid, moved onto the
beats found, two bars more before the first) and sounds each as the song moment it
belongs to comes out of the stretchers, from the same position as the playhead and the
takes, so it is in step with the audio at any tempo (checked offline, rendered with the
engine: within 0.1 ms at 100%, a few milliseconds at other tempos) and follows the loop
and every jump. Without a grid, or at a tempo of its own, the clicks are steady, from
the anchor of the grid or the start of the song, and go on past its end. A count-in is
output time before the song starts: the clicks of the bars before the downbeat it ends on
(`Player._countStart()`: the first downbeat of the clicks from half a beat before where the
song comes in), with the beats as set, the song silent up to the start point, then the song
on time with them, the clicks still to come going on over it up to that downbeat (with the
metronome off too, checked offline: a pickup on beat 4 with the fourth click, within 4 ms),
after 0.4 s of silence (the clicks of the grid before the count-in's first beat left out);
a take recorded with it begins where playback starts. The start point of a count-in that
begins before the song's sound is moved to 50 ms before it (`Player.firstSound()`: the first
three consecutive 5 ms envelope buckets above 4% of the 99th percentile of the tracks, takes
left out), and the count-in ends on the downbeat of the bar the sound is in, which the clicks
of the grid, two bars of them before the song, lead into. A silent bar that takes the tracks fades them out over
6 ms, ending 10 ms before its bar line (the engine knows the bar coming), so that its
first beat is silent too, and back in the same way, so that the first beat after it is
whole. The engine counts the passes of the loop, for the speed trainer. While a take is
recorded it plays on past the end of the song (silence, and the clicks), and it measures
the level of what plays before the clicks are added, so that the take's level follows
the song, not the metronome; the song lasts as long as its longest track, takes
included, or the length an empty project was given.

**The fine tuning** (2.18) is not left to Signalsmith's transposition, which moves each
partial by a step worked out from the peak of the spectrum around it: for steps of a few
cents that is a few cents wrong, and differently for each partial (measured: a tone of
220 Hz moved by −23 cents came out −15, −23 and −21 cents in its first three partials, a
tune once in tune no longer quite in tune with itself). The pitched bus is read through a
resampler instead (`_vs…` in `src/engine-core.js`: a windowed sinc of 24 taps, Kaiser,
tabulated at 256 fractions of a sample), a little faster or slower along the playback path,
so that every partial moves by exactly as much, and its stretcher makes up the time; the
whole semitones stay with the stretcher. Each block the pitched bus takes as many song
samples as the drums, so the two keep together. Signalsmith also takes the frame before as
the one an interval earlier when the input moved by an interval give or take a sample
(`reanalysePrev`): with a time ratio that near 1 the pitch follows the time, as on tape,
and a correction of a cent or two at 100% was lost. Within 3 samples an interval of 1 the
song moves at the resampler's own step, as a tape does, a hair off the tempo asked (0.2% at
most: 1 cent down at 100% plays at 99.94%), and the pitched stretcher keeps time exactly as
it is. Checked offline, rendered with the engine: every partial within 0.05 cents of the
cents asked, at 50% to 150% and near a ratio of 1; the clicks of the two buses within a
millisecond of each other, round the loop too; a tone as loud, the highs of noise kept; a
change of the cents while it plays without a jump. Without a fine tuning the pitched bus
is read as before.

The stretchers run at Signalsmith's default quality (120 ms blocks every 30 ms) with
the work of each block spread over the audio callbacks: done all at once, it
overflowed single callbacks on phones and playback crackled. The song is streamed
into them a few samples per callback; they are primed again only when playback starts
or jumps, and a loop is a sample-exact splice (loop end followed by loop start), so it
never drifts.

The same engine code runs in a Web Worker (`src/render-worker.js`) for the MP3 export,
which is encoded with LAME compiled to WebAssembly. The export renders the song twice:
the first pass finds the peak, the second lowers the whole song under -1 dBFS if
needed and encodes it, as EUTERIA (Python) does, so memory stays flat whatever the
length. The PCM of the tracks is lent to the worker during an export (moved, not
copied), so an export does not double the memory in use.

**Recording** (`src/recorder.js`, `app/recording.js`): the input (a
`MediaStreamAudioSourceNode` of the microphone or interface chosen, opened with
`getUserMedia()`) goes into the engine's AudioWorklet, which keeps each block of input
with the moment of the song it sends out in the same block (`emission()`, the same
mapping as the playhead, the stretcher's delay included). The input travels to the page
as 16-bit PCM in chunks of 8192 samples, drawn as they arrive; meanwhile the worklet
measures every 100 ms the K-weighted loudness of the input and of its own output, which
`src/level.js` turns into the take's gain at the end. Lined up on the song from that moment minus
the delay of the devices (the context's `baseLatency` and `outputLatency`, and the
track's `latency` where the browser gives it), the take is split into loop passes and
trimmed to where playback started with it (what the stretcher sends out before is its
priming). With the loop on, the worklet itself stops playback at the end of the last
pass, to the block, then keeps the input a little longer, the sound still on its way. A
take recorded at another tempo or key goes through the engine once more in
`src/render-worker.js`, at the inverse rate and transposed back. A stereo input whose
channels are equal is kept mono. Each take is encoded to MP3 at once in a worker, with
its CRC-32, so that *Share project* can put the file together during the tap. A take
starts at its own moment of the song: the engine mixes it from there (`start`), and
*Sync* only changes that moment. The alignment was checked with the engine's output fed
back to its input through a known delay: the takes land on the song to the sample, at
any tempo and key within a millisecond, and again once saved as MP3 and opened.

When a project opens, `src/align.js` compares the Original Track with the sum of the
stems (cross-correlation of their energy envelopes, as `measure_alignment_offset()`
in EUTERIA (Python)) and shifts the Original Track when a browser's decoder placed it
more than 5 ms away. Safari, for one, decoded a 44.1 kHz MP3 one MP3 frame early.

## How the separation works

The model is the one of EUTERIA (Python): BS-RoFormer SW, six stems (vocals, drums,
bass, guitar, piano, other). In the browser it runs as the ONNX conversion published
by [bs-roformer-web](https://github.com/elicwhite/bs-roformer-web): the checkpoint
without its STFT, fixed at 345 STFT frames (176128 samples), at half (336 MB) or full
(669 MB) precision. It is downloaded from Hugging Face the first time and kept in the
browser's private storage (OPFS); it is not part of this repository.

`src/separate-worker.js` runs it in a Web Worker with
[ONNX Runtime Web](https://onnxruntime.ai) on the graphics card (WebGPU), loaded from
the jsDelivr CDN. The worker computes the STFT and the inverse STFT itself
(`src/stft.js`, identical to `torch.stft` / `torch.istft` as the model uses them) and
cuts the song as `demix_track()` does in EUTERIA (Python): chunks that overlap by
half (or by a quarter, which needs a third fewer chunks), linear fades a tenth of a
chunk long, mirrored edges. The inverse STFT of a chunk runs while the graphics card
computes the next one.

Before the session is created, `src/onnx-rewrite.js` rewrites the attention of the
model: its `Einsum` nodes (queries times keys, weights times values) become
`MatMul` nodes, with a `Transpose` where needed. The result is the same, but ONNX
Runtime computes `Einsum` with a generic kernel: on an Apple graphics card these 48
nodes took three quarters of the time of every block, each holding the card for
about a tenth of a second, which most likely is also what made Chrome stutter. The model
file is edited in memory, at the level of its protobuf encoding; the downloaded file
stays as it is. Rates are converted with
`src/resample.js`, the same filter as `scipy.signal.resample_poly`.

The whole chain was checked against PyTorch with a small model of the same
architecture and random weights, exported the same way: on the CPU the stems agree
to within rounding, on WebGPU to within the graphics card's arithmetic.

Graphics cards whose WebGPU lacks 16-bit floats cannot run the half-precision model
(it would return silence instead of failing): there the Phase 0 test page offered full
precision only, and the worker refuses the half-precision model. Any chunk that comes back
silent or not finite stops the separation with an error.

**In the app** (`app/separate.js`) the separation uses the choices measured on the test
page: ONNX Runtime 1.31 with the graph optimiser, the model at half precision (full
precision without 16-bit floats), at 44.1 kHz, the rate it was trained at, with chunks
overlapping by half, as EUTERIA (Python). The graphics card is asked for only when a
separation starts, so that the app does not wake the discrete graphics card of a laptop
that has two. The song is read at 44.1 kHz and trimmed as the player trims it; the stems
come back from the worker without being copied, so a long song does not need twice the
memory. A few Web Workers (`src/encode-worker.js`) encode them to MP3 with LAME, 320
kbps CBR. This LAME writes no gapless tag, so, as for the projects of EUTERIA (Python),
the manifest gives every MP3 its exact length, the encoder delay (576 samples) and the
padding (from the number of frames written); the player trims both when the project
opens, whatever the browser's decoder does, and the stems line up with the song to the
sample. The project is assembled in memory (stored zip members) and written at once to
the file chosen, read back, then opened.

## How the tempo detection works

The beats and the downbeats come from Beat This! (Foscarin, Schlüter and Widmer, ISMIR
2024, MIT License). A computer with Chrome or Edge and WebGPU runs its `final0` model
converted to ONNX with a fixed window of 1500 frames (`musetric/beat-this-onnx`, about
191 MB, downloaded from Hugging Face the first time and kept in the browser's private
storage, as the separation model; it is not part of this repository), on the graphics card.
The graphics card is asked for when a detection first starts, as for the separation; where
WebGPU finds none it can use, or only its software stand-in, the computer runs the small
model, as the other browsers do: its `small0` model (2.1 million parameters,
about 10 MB, in `models/beat-this`, with where it comes from and the fix it needed) on the
CPU with the WebAssembly build of ONNX Runtime Web (`ort.wasm.min.mjs`, half the download of
the WebGPU one), in the same windows of 1500 frames; its beats count from a logit of −1.

`src/beats.js` reads the song as the player has it: its Original Track (or, in a
project without it, its stems added together), mono, at 22050 Hz, trimmed as the
player trims it. `src/beats-worker.js` runs the rest in a Web Worker with ONNX Runtime
Web 1.31 on the graphics card, as the `beat_this` package does without its DBN:

- the spectrogram of `LogMelSpect` (`src/melspec.js`): frames of 1024 samples every
  441 (50 a second), periodic Hann window, reflected edges, magnitudes divided by the
  square root of the frame length (torchaudio's `frame_length` normalisation), 128 mel
  bands of the Slaney scale from 30 Hz to 11 kHz without area normalisation, then
  log(1 + 1000 x); checked against a NumPy and librosa computation to 5e-7;
- windows of 1500 frames (30 s) overlapping by 6 frames at each side, the last one
  ending at the end of the song, zeros outside it (`split_piece`); the windows joined
  keeping the earlier one where they overlap, without their 6 border frames
  (`aggregate_prediction`, `keep_first`);
- a beat (or downbeat) is a frame whose logit is above 0 (a beat of the small model: −1)
  and the highest within 3 frames, adjacent ones merged; each downbeat moves to the
  nearest beat.

`src/tempo.js` makes the grid: the beats are fitted on one straight line (beat k at
a + kT), first on the middle of the song and then on wider and wider stretches, each
beat numbered by the line of the step before, so that a missed beat, a spurious one or
a slowly drifting tempo do not shift the numbering; beats far from the line are left
out. The tempo is 60/T; the meter is the number of beats between downbeats seen most
often; the bars start at the beats whose number has the remainder most downbeats have,
and the anchor is the one at or before the first downbeat. The 95th percentile of the
distance of the beats from the line is kept as `drift_ms`: above 60 ms the app warns
that the tempo varies. All the beats and downbeats are kept in the project.

Since 3.4.0 the grid follows them, in parts (`tempoMap()` in `src/tempo.js`). The beats
are numbered one after the other, each gap holding as many beats as it fits at the tempo
there (a beat closer than two thirds of a beat to the one before, a subdivision found in a
strummed intro, is left out); each downbeat takes the number of the beat it falls on. A
part is a run of beats on one straight line, its bar lines every 3 or 4 of them (4/4 and
3/4 in a song in either; a 6/8 keeps its own), starting on a downbeat. The parts chosen are
those that cost least, by dynamic programming over the downbeats (where a part may start):
a beat off its part's line costs its squared distance over 0.06 beat (up to 0.3 beat), a
downbeat off the bar lines 3, a bar line without a downbeat 0.6, a part in another meter
than the song's 10, a new part 14 (and 2 more when it starts off the bar lines, making a
bar longer or shorter). A part has 4 bars at least (but the one from the playhead), a tempo
within −15% and +18% of the song's; the first part answers for what comes before it too
(its bars go on backwards). In the search a part spans 64 downbeats at most, so that a long
recording is read at once (21 minutes in about a third of a second, against seven seconds
unbounded); two parts one after the other on the same bar lines, in one meter, are then
joined while one line costs less than two, so that a steady song of any length stays one
part. A song whose beats stray from beat to beat by more than 0.08
beat (their second differences; the model unsure, not a band changing tempo) stays one
part, and so does a song whose best grid is one part on the straight line's bar lines: the
same grid as before 3.4.0. From the playhead, only what comes after it is read, its tempo
the reference; a bar starts at the playhead (on the beat found nearest), and the downbeats
are taken as they stand to it only when the model keeps them in one other place of its
bars all along (none on its first beat in the first two bars, four in five in one other
place in the next sixteen); else they are the bar lines, so that a jump right after the
playhead is found as a jump. A bar before a part whose rest has no beat found in it is the
rest of a stop (`hold`).

It was measured on songs made for it (`maketm.py` in the test folder: drums, bass, chords
and a melody over a list of bars and stops, with the time of every bar line), from the beats
the small model found in them: steady at 104 BPM, one part, every bar line within 0.02 beat
(as before); 100 then 109 BPM, two parts, within 0.03 beat (before: 2.1 beats off); a slow
drift from 100 to 107 BPM, six parts, within 0.07 beat (before: 2.1); 10 bars of 3/4 between
16 and 16 of 4/4, three parts, the interlude in 3/4, within 0.03 beat (before: 2 beats, three
bars missing); a bar of 3 beats and one of 5 in a 4/4, within 0.05 beat; a stop of 1.9 s,
within 0.04 beat; half a bar more in a 4/4, where the model itself put the downbeats two
beats off for three bars, those three bars off until *Detect tempo from here* on the right
downbeat, then within 0.03 beat. On a live acoustic recording the grid went from one tempo
(downbeats up to two beats off its bar lines) to eight parts that follow the band, the
downbeats off only in the intro, in a passage where the model heard them every two beats,
and in the final ritardando.

The chain was tested in the browser with a stand-in model of the same inputs and
outputs (an onset detector) on songs of known tempo, meter and first downbeat; the full
model itself was not reachable from the test machine. The small model was run for real, on
the CPU as a computer without WebGPU runs it: a band at 96 BPM, clicks at 120 and 100 BPM and a waltz of clicks
at 93.5 BPM each got the right tempo, meter and first downbeat (the figures are in
`models/beat-this/README.md`); a synthetic swing at 140 and 200 BPM the right tempo with the
first downbeat two beats off; a synthetic slow swing ballad (70 BPM) a wrong tempo, 228 BPM.

## How the chord recognition works

The chords come from BTC (Bi-directional Transformer for Chord recognition: Park, Choi,
Jeon, Kim and Park, ISMIR 2019, MIT License), its large-vocabulary model: 12 roots
times 14 qualities (min, maj, dim, aug, min6, maj6, min7, minmaj7, maj7, 7, dim7, hdim7,
sus2, sus4), and "no chord". Its weights are kept in this repository (`models/btc`,
about 12 MB, with its licence), written as an ONNX graph by `models/btc/convert.py`
from the checkpoint of the authors (without PyTorch); the graph gives the same logits as
a NumPy copy of the model to 1.4e-5. The app downloads it from this site the first time,
checks its SHA-256 and keeps it in the browser's private storage, as the other models.

The song is read as for the tempo, mono at 22050 Hz, and `src/beats-worker.js` does
what BTC's `test.py` does:

- the constant-Q transform of librosa 0.6.3 (`src/cqt.js`), the one BTC was trained
  on: chunks of 10 s, 144 bins from C1, 24 per octave, a frame every 2048 samples, the
  song halved in rate once and then once per octave with resampy's `kaiser_fast`
  filter, the filters of the top octave applied to the spectrum of each, librosa's
  normalisations, then log(|C| + 1e-6); checked against a copy of the librosa 0.6.3
  code to 1e-3 in the lowest values and 5e-5 elsewhere;
- the features normalised with the mean and deviation BTC was trained with, the model
  run on each chunk (108 frames) with ONNX Runtime Web on the graphics card (the CPU if
  it cannot, and wherever the tempo runs on the small model), the probability of each
  chord per frame; checked in the browser against the
  same chain in Python to 2e-6.

`src/chords.js` keeps them as segments: the probabilities averaged over 5 frames (half
a second), the most likely chord of each frame, frames in a row with the same chord
joined. In the bars (2.7), the chords are put on the beats a chord may start on (four in
4/4, three in 3/4, two in 6/8) and weighed by family (a root and its triad: C, C6, Cmaj7
and C7 are one family; Cm, Cm6, Cm7 and Cm(maj7) another), as BTC shares its belief among
them. Each bar is cut into runs of whole beats, each given the family that covers most of
it, the cut that fits best once each change of chord has paid its cost (a small dynamic
programme over the beats): 0.6 beats of evidence on beat 3 of 4/4 (0.3 on beat 4 of 6/8,
the half of a bar), 0.8 on the other beats (0.7 on beat 3 of 3/4), so that a chord
changes on a weak beat only when the new one clearly covers it. A run shorter than the
bar must be clear (its family over 60% of it, BTC's mean probability of it at least 0.3),
a whole bar needs a family over 40% of it; each run's chord is written on the beat where
it starts, as the chord of its family BTC is surest of. BTC finds a change about a tenth
of a second early (its frames hear what comes): the segments are read 0.08 s later. The
names are spelled in the key of the song, estimated from all its chords
(`src/chordnames.js`). On synthesised songs with changes on every beat (80, 120 and 160
BPM, the real model in the browser), 74 of 78 chords landed on the right beat with the
right root, none on a wrong beat; the misses were chords lasting one beat.

Tested in the browser on synthesised chord sequences with the real model; the tempo
model there was the stand-in. BTC was trained on pop and rock songs: it finds roots
and major or minor well, sevenths and the rarer chords less often.

## How the tuning is measured

`src/tuning.js` (2.18) finds how far the notes of a song lie from those of the equal
temperament with A at 440 Hz. It listens to the stems that are not the drums, or else to
the Original Track (never to the takes): the whole song up to 96 seconds, a longer one in
twelve excerpts of 8 seconds spread over it, copied from the audio thread four seconds at
a time while the song plays on. In frames of about 0.19 s (8192 samples at 44.1 kHz, a
Hann window, each half over the one before; quiet frames left out) it takes the peaks of
the spectrum between 80 Hz and 2 kHz within 40 dB of the strongest, and refines the
frequency of each with a parabola through the log magnitudes of its bin and of the two
beside it (less the small bias a Hann window gives the parabola). Each peak's distance from
the nearest note, in cents, goes into a histogram of tenths of a cent that wraps around (a
note 50 cents sharp is the next one 50 cents flat), weighted by the peak's strength against
the frame's strongest. The highest point of the histogram, smoothed over 6 cents, is the
tuning, refined by the mean of the distances within 10 cents of it (again from the mean
found, five times). The overtones of a note in tune are in tune too, but for the 5th and
the 7th (14 and 31 cents flat), which make smaller bumps out of the way. The confidence is
the share of the weight near the tuning, against what an even spread would put there:
drums and noise spread their peaks evenly; under 0.12 there is no tuning to give (white
noise gives about 0.01), under 0.3 it is *about*. Checked offline: notes made out of tune
on purpose (chords, vibrato, inharmonic overtones, noise, drums) found within 0.6 cents;
eight recordings moved by known amounts (resampled) followed within 0.8 cents; about a
quarter of a second of work for two minutes of music on a computer.

## Visit counter

`index.html` loads the counter of GoatCounter (`euteria.goatcounter.com`), which counts
page loads without cookies and without personal data. The app also counts, as events
with a name only, what is done with it (`app/counter.js`): `song-opened-audio` and
`song-opened-project`, `audio-imported`, `analysis-shared` and `analysis-imported`,
`community-imported`, `community-published` and `community-updated`, `separation-done`,
`separation-stopped` and `separation-failed`, `mp3-exported`, `take-recorded`, `tracks-pasted`,
`project-shared` and `project-downloaded`. They appear
in GoatCounter's list of pages under those names (the filter `is:event` shows them
alone). GoatCounter counts visitors, not repetitions: someone who does the same thing
again within a few hours counts once. Nothing about the songs, the projects
or the recordings is sent: audio never leaves the device. The script is loaded from
another site, so the service worker does not touch it, and the app works the same when
it cannot be reached (offline, or blocked by an extension). Visits from `localhost` are
not counted.

To leave a device out of the count (your own use): in a browser, open the app's address
with `#goatcounter-off` at the end, and with `#goatcounter-on` to count it again
(GoatCounter's own `#toggle-goatcounter` does one or the other); in the app installed on
the Home Screen, which has no address bar, tap the version number beside EUTERIA five
times, and the same gesture counts the device again. Since 3.3.1 `index.html` reads the
address before GoatCounter does, so GoatCounter shows no alert of its own (an alert stops
its tab, and a stopped tab held up the list of the songs opened in the others); the app
says what was done and takes the ending away from the address, so loading the page again
changes nothing. The choice stays in that browser or app, until its website data is
cleared.

## How the app keeps songs and settings

The library of the phone layout (`src/library.js`) uses the origin private file system,
storage that belongs to the site and that other apps cannot see. A song is copied there
by a Web Worker (`src/library-worker.js`) a few megabytes at a time, so a large project
never sits in memory as a whole during the copy; the list with titles, lengths and sizes
is kept in `localStorage`. At start-up the library drops entries whose file the browser
has removed, and deletes files left by a copy that was interrupted. The app asks the
browser to keep its storage (`navigator.storage.persist()`).

Recent files of the computer layout (`src/recent.js`) are the handles that Chrome and
Edge give for files opened with the system's file picker or dropped on the window, kept
in IndexedDB. The list is shared by all the tabs of the site, and a tab stopped in the
middle of an operation on it (under an alert, say) holds up the others; so an operation
on it gives up after three seconds, and opening, importing and saving never wait for it
(since 3.3.1: the list is brought up to date afterwards, in the background; before, Save
could stay on *Saving…* after writing the file). In one Chrome the list of 3.3.1 stopped
answering for good, even with the browser started again, so that no song was listed any
more. Since 3.3.2 the list has a database of its own, `euteria-songs`: what the Library
shows (name, title, size, when) in the store `list`, the handles apart in the store
`files`, read one at a time, only to open a song again or to tell apart two files of the
same name, and any question to a handle gives up after 1.5 s. A handle that cannot be
kept, or read back, leaves its song listed all the same; opened from the Library, such a
song is said to be opened from its folder, and taken off the list until it is. The list
of 3.3.1 and before (database `euteria`, the handles inside its entries) is not read
again: it is deleted at start-up, once, so the list starts afresh (the files themselves
are untouched). Should the list not answer, the Library says so, and to close the other
tabs and windows of EUTERIA. The practice settings of every song (`src/settings.js`) are kept in
`localStorage`, under the project's id and the file's size (or the name and size of an
audio file); those of the 300 songs opened most recently are kept.

`src/player.js` holds one audio context and one engine for the whole session. Opening
a song closes the previous one first, so that two songs are never in memory together.

The waveforms of the timeline (`src/peaks.js`) are computed once, when a song opens,
before its audio goes to the audio thread: the lowest and highest sample every 256
samples (about 5 ms), as 8-bit values, about 90 kB per track for four minutes. The
timeline (`app/timeline.js`) draws on two canvases, one for the waveforms, the grid and
the chords, redrawn when the view changes, and one for the loop and the playhead,
redrawn as the song plays; only the part of the song in view is drawn. The grid
(`src/grid.js`) is read from the project as EUTERIA (Python) saves it: the times of the
beats and of the bars, the bar number offset and the chords, keyed by bar.

Saving (`src/zipwrite.js`, `src/manifest.js`) rewrites only `manifest.json`, unless
takes were recorded or deleted, or stems or the Original Track deleted; it never reads
the audio into memory to write it. In place (the
library, or a file Chrome and Edge may write), the new manifest and a new zip directory
replace the end of the file, a few kilobytes: the manifest saved before as well when it
is the last member, so that saving again and again does not make the file grow (the
first time, the manifest written by EUTERIA (Python) at the start of the file stays
there, unlisted). A copy, or a song whose takes changed, is assembled by the browser
from slices of the file (and the MP3 files of the new takes) as it is written, so the
file shrinks again when a take, a stem or the Original Track is deleted. The file written is read back before the app
says it is saved. Chrome, Edge and the other Chromium browsers answer yes to
`navigator.canShare()` for any file but then refuse to share a project
(`NotAllowedError`): the app recognises them and offers *Download project* instead.
Safari opens the share sheet only while the tap that asks for it is being handled, so
*Share project* puts the file together at once, without waiting for the file to be read:
where the members of a project lie, and the CRC-32 of an audio file, are read
beforehand, when the song opens or is saved. A song of the library is saved after the
share sheet has taken the file (at the latest after 15 seconds, should the share sheet
stay open). Edits not saved yet are kept with the song's settings as the tempo, meter,
anchor, bar number offset and chords: the beats and bars are rebuilt from them.

Undo and redo (`app/history.js`) see the song as a state: the grid (an object that every
edit replaces, never changes), the analysis, the name, the tracks (keys, on, volume,
*Sync*), tempo, key, loop, the metronome and the speed training. A step is the state before
it and the names of what it changed; the step is made once the action is over, at the end
of the event that made it and not before a press of the pointer is let go, and changes of
the same continuous value less than 0.9 s apart make one step. Undo puts back only what
the step changed, so what changed by itself since (the speed training) stays; what follows
on the page in the next two frames is taken in, not a step. A take out of the song (deleted,
or its recording undone) keeps its audio: the audio thread gives it back, as for the
export, and it waits in `player.stash` while a step can bring it back; the steps that
nobody can reach any more let go of it. A *Save* tells every state kept whether it differs
from what is saved now, so that each says rightly whether there are changes to save once
it is back; a take of the file that a *Save* took out of it is encoded again from that
audio when it comes back. A stem or the Original Track deleted waits in `player.stash` the
same way; before a *Save* takes it out of the file, the bytes of its MP3 are read from the
file and kept (`app.baseFiles`), and they go back in as they were if it comes back.

## Repository layout

- `index.html`, `app/`: the app (page, styles, `app.js`, the timeline in `timeline.js`,
  the editor of the grid and the chords in `editor.js`, undo and redo in `history.js`,
  the tabs of the song's tools (the ribbon) in `ribbon.js`, the *Lyrics* tab in
  `lyrics-panel.js` and the lyrics in the card (its bars, its text and chords, the words
  written, copied and pasted, the text and chords printed) in `lyrics-sheet.js`
  (the clips of the tracks are edited in `timeline.js` and `app.js`),
  the separation in `separate.js`,
  the tempo and chord detection, on request, in `detect.js`,
  the recording of takes in `recording.js`, the number fields and the icons in
  `controls.js`, the cards dragged to another place in `sortable.js`, the events of the
  visit counter in `counter.js`, the app's icons); `version.js`, the version of the app;
  `manifest.webmanifest` and `sw.js` (service worker) make it installable and usable
  offline.
- `lab/`: the lyrics test page (`lyrics-lab.js`).
- `src/`: shared code: project files (`zip.js`, `project.js`; written by `zipwrite.js`
  and `manifest.js`), the alignment of the Original Track (`align.js`), the audio engine
  (`engine*.js`), the player (`player.js`), the export worker (`render-worker.js`), the
  library (`library.js`, `library-worker.js`), recent files (`recent.js`), per-song
  settings (`settings.js`), the grid and chords of a project, and their editing
  (`grid.js`), the clips of the tracks (`clips.js`), chord names read and transposed (`chordnames.js`), the one way of writing them (`chordspell.js`), the chord chart in
  MusicXML (`musicxml.js`) and the width of its lines in MuseScore 4 (`chartfit.js`), what an audio file says of itself in its tags (`tags.js`), the analysis shared on its own, pasted onto the song's bars and moved by the arrows (`shared.js`), the lyrics, placed on the recording by Whisper (`lyrics.js`, `lyrics-align.js`, `whisper-engine.js`), the tuning of a song measured (`tuning.js`), the metronome's
  settings and clicks (`metronome.js`), waveform envelopes (`peaks.js`), the recording of takes (`recorder.js`)
  and their level (`level.js`),
  the separation (`separation.js`, `separate-worker.js`, `stft.js`, `resample.js`,
  `onnx-rewrite.js`; the stems left empty found by `silence.js`), the tempo and chord detection (`beats.js`, `beats-worker.js`,
  `melspec.js`, `tempo.js`, `cqt.js`, `chords.js`; model files in the browser's
  storage: `model-store.js`),
  MP3 encoding of the stems and takes (`encode-worker.js`), device
  checks (`device.js`), the languages of the app (`i18n.js`, the Italian texts in
  `i18n-it.js`) and the synthetic test song (`synth.js`).
- `lib/`: third-party components, unchanged, each with its licence.
- `models/btc/`: the chord model (BTC, MIT), as ONNX, with its licence and the script
  that converts it.

The site is plain HTML, CSS and JavaScript modules: there is no build step, and the
repository is published as it is by GitHub Pages. Every update published raises the
version in `version.js` (the only place it is written).

The texts are written in English in the code and in `index.html`; the English text is the
key of its translation (`src/i18n-it.js`). The code writes its texts through `tr()` (with
`{name}` for the values in them) and `trn()` (one, or any other number), and writes them
again when the language changes; the texts of `index.html` are translated where they are
(`data-i18n-html` for a sentence with words in bold, `translate="no"` for what stays as
it is). A text missing from a dictionary shows in English. The instructions are written
whole in both languages in `index.html`, and the page shows the one of the language in
use. The names of the files the
app writes (the stems in a project, the MP3 exports) stay as EUTERIA (Python) gives them.

## Roadmap

- **Phase 0** (done): feasibility tests on real devices: audio engine on smartphone,
  opening `.euteria` files with exact alignment, MP3 export and sharing, in-browser
  separation on a computer.
- **Phase 1** (done): listening mode. Step 1: the player, the library (phone), opening
  files and recent files (computer), settings kept per song, MP3 export, offline use.
  Step 2: the timeline (waveforms, bar grid and numbers, chords, loop dragged on it,
  zoom, overview). Step 3: editing the grid, the bar numbers and the chords, saved in
  the `.euteria` file. All tested on smartphone and computer. The metronome came later
  (0.10), once the beats found in the song let it follow recordings, live ones above
  all, that do not keep a mathematical tempo.
- **Phase 2**: full mode. Step 1: separating the instruments of a song in the app and
  saving them in a project (online, being tested). Step 2: recording takes over a song,
  on every device, saved in the project (version 0.5, online, being tested). Step 3: the
  chords beat by beat (2.7), the chord chart exported for MuseScore (MusicXML, 2.8; its
  title, composer and other details, 2.16), undo and redo (2.9), cutting, moving and fading
  the tracks on a computer (2.10; several clips together, on several tracks, 2.17; from one
  track to another, 2.23), copying
  and pasting them from one project to another (2.11), the fine tuning in cents, with the
  song's own tuning measured (2.18).
- **Phase 3** (version 3): a repository shared by the community, of the analyses of songs
  (bars, sections, chords; never audio), on Firebase. Step 1: the details of the song and
  of its recording, read from the tags of its file (3.0). Step 2: the analysis exported
  and imported on its own (3.1), pasted onto the song's own bars and moved by its arrows,
  and an audio file imported as a project at once (3.2). Step 3: the community (3.3):
  searching it (only when asked), importing, publishing (open to everyone, with a sign-in:
  Google, or email and password), as on the record or as an arrangement; likes and reports.
  The grid in parts, for live recordings, and the detection of tempo and chords from the
  playhead (3.4). The lyrics, aligned on the voice and shared with the analysis (3.9),
  corrected on the bars of the song (3.10). Then
  band features.

## Licence

Copyright (c) 2026 Pierangelo Gobbo. All rights reserved. No licence is granted:
using, copying or modifying this software requires the written permission of the
copyright holder. See [LICENSE](LICENSE). Third-party components keep their own
licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
