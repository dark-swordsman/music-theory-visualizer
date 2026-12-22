# Design and roadmap

## Goal

Make music theory something you explore by playing: play, see the notes and their context, adjust, play again. A beginner should be able to follow it, and what it says should be correct.

## Roadmap

- [x] Live MIDI input and a device list
- [x] Key, scale, chords in the key, circle of fifths and chromatic circle
- [x] Themes and a theme editor
- [ ] Piano roll showing what you just played
- [ ] Adjustable dashboard: show, hide and rearrange cards

Ideas for later:

- More views: Tonnetz (a grid of notes that shows how chords connect), sheet music staff, guitar fretboard, sound waves and overtones
- More theory: rhythm and meter, modes and other scales, borrowed chords, key changes, voice leading
- Guitar input through pitch detection. Single notes are realistic; full chords are much less reliable.

## How it behaves

This is the short version. [How it works](how-it-works.md) explains the logic in full.

- **The key is always your choice.** The guess from recent playing is only a suggestion.
- **Minor means natural minor.** The major V chord is listed too, because raising the 7th is so common.
- **Notes are named by context.** F♯ and G♭ are the same piano key but mean different things. Chord notes are spelled from the chord, so E major is E G♯ B even in C major.
- **Chords need an exact match.** When several names fit, such as C6 and Am7, the lowest note decides and the others are listed.
- **The bottom of the circle** is treated as F♯ major and D♯ minor, not G♭ major and E♭ minor.
- **Middle C is C4.** Some programs, such as FL Studio, call it C5.
- **Much of theory is Western convention, not universal law.** Notes outside the key are marked, not treated as wrong.

## MIDI devices

Every connected input appears in the device list, but some don't count as instruments by default:

- DAW control ports, which carry button presses rather than playing
- System pass-through ports and proxies, which can repeat notes from another device
- Mixers whose buttons send notes

You can change this with the checkboxes. Channel 10, usually drum pads, only appears in the log.

## Code

Plain HTML, CSS and JavaScript modules, with no build step or dependencies.

| File | Purpose |
| --- | --- |
| [src/theory.js](../src/theory.js) | Keys, scales, chords, note naming and key guessing |
| [src/midi.js](../src/midi.js) | Reading MIDI messages and tracking held notes |
| [src/views.js](../src/views.js) | Drawing each card |
| [src/themes.js](../src/themes.js) | Theme colors, color names and readability checks |
| [src/theme-panel.js](../src/theme-panel.js) | Choosing and editing themes |
| [src/app.js](../src/app.js) | Shared state, MIDI connection and settings |

`theory.js`, `midi.js` and `themes.js` don't touch the browser, so they're covered by the tests in [test](../test).
