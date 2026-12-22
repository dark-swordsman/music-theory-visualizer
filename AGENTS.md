# Guide for AI agents

A web page that shows the music theory behind what you play on a MIDI keyboard. It's for beginners, so correct theory and plain wording matter most.

Read [docs/design.md](docs/design.md) first. It has the roadmap, the behavior rules and what each file does. [docs/how-it-works.md](docs/how-it-works.md) explains the theory logic step by step: update it when you change that logic or the chord descriptions.

## Commands

- `npm start` serves the page at <http://localhost:8137>
- `npm test` runs the tests

## Rules

- **Keep it plain.** HTML, CSS and JavaScript modules, with no dependencies or build step. Ask before changing that.
- **Keep theory separate.** Music rules go in `src/theory.js` and MIDI parsing in `src/midi.js`. Neither may use browser APIs. Add tests with known correct answers for any change to them.
- **Spell notes by context.** Use the line-of-fifths helpers in `src/theory.js` for note names shown in the theory views. Don't use a fixed list of 12 names: F♯ and G♭ aren't interchangeable.
- **Share one state.** Every view draws from the state passed to `draw()` in `src/views.js`, so all of them update together.
- **Never change the user's key automatically.** Only suggest one.
- **Use theme colors.** In `src/style.css`, use the variables in `:root`, never fixed colors. Don't name colors in text: users can change them. `data-color` fills in the current name. The default theme is in both `src/themes.js` and `:root`, and a test keeps them matched.
- **Fit the window.** The page shouldn't scroll at normal window sizes. Cards are size containers, so size their contents with `cqw` and `cqh`.
- **Explain new terms.** Update the help pop-up in `index.html` when you add a feature or a theory term.
- **Credit honestly.** List a source in the Sources pop-up only as "used" if it really was. Keep further reading separate.
- **Use relative paths** for the page's own files, so it works on any address.
- **No personal information.** Don't commit names, emails, local paths or details of someone's equipment. Private notes go in `*.local.md`, which git ignores.

## Checking your work

Tests don't cover the visuals. Check those in Firefox, the main target, at a large, a small and a portrait window size. Browsers may cache old files, so reload with Ctrl+Shift+R or use a fresh profile.

Without a MIDI keyboard, click the on-screen piano, with Shift to hold several notes. On Linux, `aseqsend -p 14:0 "90 3C 64"` sends a middle C to the "Midi Through" port, which you first need to tick under **Devices**. `"80 3C 00"` releases it.

## Publishing

**Pushing to `main` updates the public site** at <https://musictheory.darkswordsman.com>, so only push when the user has asked for it. Don't delete `CNAME` (the domain) or `.nojekyll`.

To release, also only when asked:

1. Set the new version in `package.json`, run the tests and commit.
2. Tag it `vX.Y.Z` and push the commit and the tag.
3. Create a GitHub release from the tag. The README's version badge follows it.
