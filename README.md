<h1 align="center">Music Theory Visualizer</h1>

<p align="center">
  <a href="https://github.com/dark-swordsman/music-theory-visualizer/releases"><img src="https://img.shields.io/github/v/release/dark-swordsman/music-theory-visualizer?label=version" alt="Version" width="192"></a>
</p>

<p align="center">
  <a href="https://discord.gg/rhZ2mUX5Qb"><img src="https://img.shields.io/badge/Discord-Join-5865F2?logo=discord&logoColor=white" alt="Discord"></a>
  <a href="https://ko-fi.com/darkswordsman"><img src="https://img.shields.io/badge/Ko--fi-Support-FF5E5B?logo=kofi&logoColor=white" alt="Ko-fi"></a>
  <a href="https://www.patreon.com/cw/darksw"><img src="https://img.shields.io/badge/Patreon-Support-F96854?logo=patreon&logoColor=white" alt="Patreon"></a>
</p>

> [!WARNING]
> **Vibecoded:** this project is written by AI. It's also in very early development, so expect bugs, and double-check
> the music theory before relying on it.
> [Report anything wrong here](https://github.com/dark-swordsman/music-theory-visualizer/issues).

Plug in a MIDI keyboard, play something, and see the music theory behind it in real time.

**[Open it in your browser](https://musictheory.darkswordsman.com)**

![The dashboard showing a G7 chord in C major](docs/screenshot.png)

## What it shows

Pick a home key and play. Everything updates together:

- **Now playing:** your notes, the interval or chord they make, and its role in the key
- **Keyboard:** which keys belong to the scale, numbered from the home note
- **Scale:** the whole and half steps that make it major or minor
- **Chords in the key:** what each one does, and which notes to press
- **Circle of fifths:** how keys and chords relate
- **Chromatic circle:** the shape your chord makes

It also suggests a key based on what you've been playing. No MIDI keyboard? Click the one on screen, and hold Shift while clicking to
build a chord.

**Themes:** pick from seven, including light, high contrast and color-blind friendly ones, or make your own under
**Theme**. Your themes are saved in your browser.

The page makes no sound, so use your instrument or a DAW for that. Your playing stays in your browser.

## New to music theory?

Start in C major and take it in this order:

1. **Home key and scale.** Play the numbered keys from 1 up to the next 1. Switch to C minor and hear what changes.
2. **Chords in the key.** Click a chord to mark its notes on the keyboard, then play it.
3. **Tension and home.** Play I, IV, V, I (C, F, G, C) and listen for V pulling back to I.
4. **Circle of fifths.** The chords you just played sit side by side on it.

## Browser support

Developed and tested in Firefox on Linux. Chrome-based browsers also support MIDI but haven't been tested. Safari has
no MIDI support, though the on-screen keyboard should still work.

Your browser will ask for permission to use MIDI. On the hosted site, Firefox shows a warning and
asks to add a site permission: continue through it to connect.

## Run it locally

You need Python 3 for the local server and Node.js for `npm`. There are no packages to install.

```sh
git clone https://github.com/dark-swordsman/music-theory-visualizer.git
cd music-theory-visualizer
npm start
```

Then open <http://localhost:8137>. Run the tests with `npm test`.

[How it works](docs/how-it-works.md) explains how your notes become chord names and descriptions, and where the rules
came from. What's planned is in [docs/design.md](docs/design.md).

## Sources

The theory is standard music theory written by an AI from general knowledge, not taken from a particular source, and
[hasn't been fully checked by a person yet](https://github.com/dark-swordsman/music-theory-visualizer/issues/1). The key
guess uses ratings from [Krumhansl & Kessler (1982)](https://doi.org/10.1037/0033-295X.89.4.334). The **Sources** button
on the page has full credits and links for learning more.

## License

[MIT](LICENSE)
