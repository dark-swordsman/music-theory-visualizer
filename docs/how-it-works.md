# How it works

This explains how a key press becomes something like "F♯m/A, vi in A major", and where each rule and description came from. You don't need to know how to code, but a little music theory helps. The **Help** button on the page covers the basic terms.

Everything runs in your browser. There's no server and no AI involved while you play: the page follows fixed rules, so the same notes in the same key always get the same chord name.

> **Not yet verified:** the rules and descriptions were written by an AI, and a person hasn't checked them all. Progress is tracked in [issue #1](https://github.com/dark-swordsman/music-theory-visualizer/issues/1).

**Contents**

1. [From key press to note](#1-from-key-press-to-note)
2. [Finding the chord](#2-finding-the-chord)
3. [Choosing between names](#3-choosing-between-names)
4. [Spelling the notes](#4-spelling-the-notes)
5. [Keys, scales and chords in the key](#5-keys-scales-and-chords-in-the-key)
6. [Roman numerals](#6-roman-numerals)
7. [The descriptions](#7-the-descriptions)
8. [Guessing the key](#8-guessing-the-key)
9. [Where it all came from](#9-where-it-all-came-from)
10. [Known limits](#10-known-limits)

## The short version

Say the home key is A major and you play A, C♯ and F♯, with A lowest.

| Step | Result |
| --- | --- |
| The keyboard sends note numbers | 57, 61, 66 |
| Ignore octaves | 9, 1, 6 |
| Try each note as the root | From F♯ the pattern is 0, 3, 7, which is minor |
| Compare the root with the lowest note | They differ, so it's F♯m/A |
| Spell the notes for the key | F♯, A, C♯ (not G♭, B𝄫, D♭) |
| Find the root's place in the key | F♯ is the 6th note of A major, so it's vi |
| Look up the description | "The minor cousin of home." |

The page then shows: *F♯ minor, with A at the bottom. This is vi in A major. The minor cousin of home.*

## 1. From key press to note

A MIDI keyboard doesn't send sound. It sends short messages that say which key was pressed or released and how hard. Nothing has to be detected by listening, so the page knows exactly which keys you pressed.

Each piano key has a number. Middle C is 60, and each half step up adds one. Dividing the number by 12 gives two useful things:

- **The remainder is the pitch class**, meaning the note regardless of octave: 0 is C, 1 is C♯ or D♭, and so on up to 11, which is B.
- **The whole part gives the octave.** The page calls middle C "C4". Some programs call it C3 or C5.

The page keeps a list of the notes that are sounding. A note joins the list when you press its key and leaves when you release it, unless the sustain pedal is down, in which case it stays until the pedal comes up. Each keyboard is tracked separately, so letting go of a note on one doesn't cut it off on another.

Code: [src/midi.js](../src/midi.js)

## 2. Finding the chord

A chord's name depends on its root and on the distances from that root to its other notes. A minor chord, for example, is always a root plus the notes 3 and 7 half steps above it. The page knows 23 of these patterns:

| Written after the root | Name | Half steps above the root |
| --- | --- | --- |
| (nothing) | major | 0 4 7 |
| m | minor | 0 3 7 |
| 7 | dominant seventh | 0 4 7 10 |
| maj7 | major seventh | 0 4 7 11 |
| m7 | minor seventh | 0 3 7 10 |
| dim | diminished | 0 3 6 |
| m7♭5 | half-diminished seventh | 0 3 6 10 |
| dim7 | diminished seventh | 0 3 6 9 |
| aug | augmented | 0 4 8 |
| sus4 | suspended fourth | 0 5 7 |
| sus2 | suspended second | 0 2 7 |
| 6 | major sixth | 0 4 7 9 |
| m6 | minor sixth | 0 3 7 9 |
| add9 | major with added ninth | 0 2 4 7 |
| m(add9) | minor with added ninth | 0 2 3 7 |
| 9 | dominant ninth | 0 2 4 7 10 |
| maj9 | major ninth | 0 2 4 7 11 |
| m9 | minor ninth | 0 2 3 7 10 |
| 7sus4 | dominant seventh, suspended fourth | 0 5 7 10 |
| m(maj7) | minor with major seventh | 0 3 7 11 |
| 7(no5) | dominant seventh without its fifth | 0 4 10 |
| maj7(no5) | major seventh without its fifth | 0 4 11 |
| m7(no5) | minor seventh without its fifth | 0 3 10 |

A ninth is a second plus an octave. Octaves are ignored here, so it appears as 2.

To name what you're playing, the page takes each note in turn, treats it as the root, and measures the others from it. For A, C♯ and F♯:

| Root tried | Distances | Match |
| --- | --- | --- |
| A | 0 4 9 | none |
| C♯ | 0 5 8 | none |
| F♯ | 0 3 7 | minor |

Because every note gets a turn as the root, it doesn't matter which order or octave the notes are in, or whether some are doubled.

A match must be exact, with no missing or extra notes. That's stricter than a musician would be, but it means the page never quietly ignores a note you're playing.

With only two different notes, the page names the interval between them instead, such as "Perfect fifth". With one, it gives the note's place in the key.

When the sustain pedal is down, old notes pile up. If the keys under your fingers form a chord by themselves, the page names that one. Otherwise it uses everything that's sounding.

Code: `findChords` in [src/theory.js](../src/theory.js)

## 3. Choosing between names

Some groups of notes have more than one correct name. C, E, G and A make both C6 and Am7. The page picks the main name like this:

1. **A chord whose root is the lowest note wins.** With C at the bottom it's C6, and with A at the bottom it's Am7. The bass note strongly affects which note sounds like the root.
2. **If there's still a tie, the name higher in the table above wins.** The table runs roughly from most to least common.

The other names appear after "Could also be".

If the lowest note isn't the root, it's added after a slash. F♯m/A means "F♯ minor with A at the bottom". This is called an inversion.

## 4. Spelling the notes

F♯ and G♭ are the same piano key, but they aren't interchangeable in writing. In D major the note is F♯, because each letter is used once: D E F♯ G A B C♯. Calling it G♭ would give the scale two kinds of G and no F.

To keep them apart, the page doesn't store names as piano keys. It uses positions on the **line of fifths**, where each step to the right is a perfect fifth up:

| … | G♭ | D♭ | A♭ | E♭ | B♭ | F | C | G | D | A | E | B | F♯ | C♯ | … |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | -6 | -5 | -4 | -3 | -2 | -1 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | |

F♯ is 6 and G♭ is -6, so they can't be confused. It's the circle of fifths, unrolled so it doesn't loop.

This line has a handy property: **the seven notes of a major or natural minor scale always sit side by side on it.** C major is F to B, or -1 to 5. A note's distance from that group is a good measure of how foreign its spelling is to the key.

**Single notes** outside the scale use the names closest to the key's home note, from five steps left to six steps right. In C major that gives D♭, E♭, F♯, A♭ and B♭. In A minor, it gives G♯ rather than A♭, which is how the common raised 7th is written.

**Notes in a chord** are spelled from the chord instead. A major third, for example, always spans three letters, so E major is E G♯ B even in C major, where a lone G♯ would be called A♭. If the root is in the scale, it keeps its scale name. If not, the page tries each possible name for it, spells the whole chord from that, and keeps the version closest to the middle of the scale. In C major, G♯ B D is a total of 9 steps away, while the same keys written as A♭ C♭ E𝄫 are 27.

Code: `noteName`, `spell` and `spellChord` in [src/theory.js](../src/theory.js)

## 5. Keys, scales and chords in the key

**Scales** are fixed patterns of whole steps (2 half steps) and half steps from the home note:

- Major: whole, whole, half, whole, whole, whole, half
- Natural minor: whole, half, whole, whole, half, whole, whole

**Relative keys** share the same seven notes but have a different home, like A major and F♯ minor.

**Chords in the key** come from taking a scale note, skipping one, taking the next, skipping one, and taking the next. Doing that from each note of A major gives:

| 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- |
| A | Bm | C♯m | D | E | F♯m | G♯dim |

The distances between the notes decide whether each is major, minor or diminished. Nobody chose that; it follows from the scale.

Minor keys get one extra: a major chord on the 5th note. Natural minor gives a minor chord there, but music in minor keys very often raises the scale's 7th note, which makes that chord major and gives it a stronger pull home.

## 6. Roman numerals

A Roman numeral is the scale position of a chord's root. F♯ is the 6th note of A major, so F♯ minor is vi there.

- Capitals are major, lowercase are minor, ° is diminished, and ø is half-diminished.
- The same chord has a different numeral in each key. F♯ minor is vi in A major, iii in D major, ii in E major, and i in F♯ minor.

The page gives a numeral only when all of the chord's notes belong to the key. The exception is minor keys, where chords on the 5th and raised 7th notes may use the raised 7th. Other chords get "Outside" followed by the notes that don't fit. Suspended, sixth, ninth and a few other chords don't get a numeral, because there are several ways to write them.

Code: `romanNumeral` and `chordsInKey` in [src/theory.js](../src/theory.js)

## 7. The descriptions

There are 15 descriptions, one for each chord in a major or minor key. The numeral decides which one you see, and seventh chords share the description of the basic chord they're built on.

These are the least exact part of the page. They're simplified from a standard idea called **harmonic function**, which sorts chords by what they tend to do:

- **Tonic** chords feel like home or rest.
- **Predominant** chords move away from home and often lead to a dominant.
- **Dominant** chords create tension that wants to return home.

**In major keys**

| Chord | Description | Reasoning |
| --- | --- | --- |
| I | Home. Everything settles here. | The tonic chord, built on the home note. |
| ii | Leads toward V. | A predominant. ii to V to I is one of the most common patterns in Western music. |
| iii | Soft and in between, close to home. | Shares two notes with I and two with V, so its role is ambiguous. |
| IV | A step away from home. | A predominant that also often goes straight back to I. |
| V | Tension. Pulls back home. | The dominant. It contains the 7th note of the scale, a half step below home. |
| vi | The minor cousin of home. | Shares two notes with I, and is the home chord of the relative minor key. |
| vii° | Unstable. Leans home. | Contains a tritone and the 7th note, and acts like V. |

**In minor keys**

| Chord | Description | Reasoning |
| --- | --- | --- |
| i | Home. Everything settles here. | The tonic chord. |
| ii° | Unstable. Leads toward V. | A predominant that contains a tritone. |
| III | The major cousin of home. | The home chord of the relative major key. |
| iv | A step away from home. | A predominant, like IV in major. |
| v | A gentle pull home. | Without the raised 7th, no note sits a half step below home, so the pull is weaker. |
| V | Raised 7th note: a strong pull home. | The raised 7th restores that half step. |
| VI | Bright, away from home. | A major chord in a minor key. "Bright" is a matter of taste. |
| VII | Often leads to III, or back home. | It's the V of the relative major key, and moving up to i is common in rock and folk. |

"Pulls home" describes a tendency and a common listening habit, not a rule. The page looks at one chord at a time, so it describes a chord's usual role, not what it's doing in your song.

The text is in `ROLES` in [src/views.js](../src/views.js).

## 8. Guessing the key

"Sounds like" is the only part that estimates. A set of notes can fit several keys, so there isn't always one right answer.

In a 1982 study, Carol Krumhansl and Edward Kessler had listeners rate how well each of the 12 notes fit a key they had just heard. The home note scored highest, then the other notes of the home chord, then the rest of the scale. The averages make a kind of fingerprint for major keys and another for minor.

The page uses them like this:

1. It counts the notes you play. Each new note makes the older ones count 5% less, so the guess can follow a key change. Pausing doesn't change anything.
2. It waits for at least 8 notes, with at least 5 different ones among those that still count.
3. It compares your counts with the fingerprint of all 24 keys, using a statistical measure of similarity called correlation.
4. It shows the two best matches.

Matching notes against these ratings is an established technique, usually called the Krumhansl-Schmuckler algorithm. The fading, and the numbers 5%, 8 and 5, were choices made for this project and haven't been carefully tuned.

It most often confuses keys that share many notes, such as relative keys. That's why it only makes suggestions and never changes your key.

Code: `KeyGuesser` in [src/theory.js](../src/theory.js)

## 9. Where it all came from

An AI (Claude) wrote the code and explanations from general knowledge, without looking anything up in a book or on a lesson site while writing the rules. Different parts deserve different levels of trust:

| Part | Basis | How to check it |
| --- | --- | --- |
| Scales, intervals, chord patterns, numerals | Standard definitions | Any theory reference |
| Spelling | Standard convention, applied with a "closest on the line of fifths" rule | Compare with written music |
| Key fingerprints | Published research. The numbers were compared with a later paper that reprints them. | The study below |
| Which chord name comes first | A judgment, based on the bass note and how common the chord is | Ask whether a musician would agree |
| Chord descriptions | A simplification of harmonic function, in the AI's own words | Partly opinion |
| Key guess settings | Reasonable starting values | Try it with songs in known keys |

Trying every note as the root and comparing against a list is a common way to write a chord finder. It suits a learning tool because you can follow every step by hand.

The automated tests check all 24 key spellings and a range of chords, but the same AI wrote them. If it misunderstood something, the tests could contain the same mistake.

**Research used:** Krumhansl, C. L., & Kessler, E. J. (1982). [Tracing the dynamic changes in perceived tonal organization in a spatial representation of musical keys](https://doi.org/10.1037/0033-295X.89.4.334). *Psychological Review, 89*(4), 334–368.

## 10. Known limits

- **Unusual chords have no name.** One note outside the 23 patterns gives "No common chord name". Elevenths, thirteenths and altered chords aren't included.
- **Intervals are named by half steps alone.** An augmented second shows as a minor third.
- **Context is ignored.** Each chord is described by itself, without looking at what came before or after.
- **Borrowed chords and key changes aren't explained.** Their notes are only marked as outside the key.
- **Only major and natural minor keys are included,** plus the raised 7th for some minor-key chords. There are no modes or other scales yet.
- **One spelling is used at the bottom of the circle of fifths:** F♯ major and D♯ minor, not G♭ major and E♭ minor.
- **It describes Western tonal music.** Other traditions organize notes differently, and notes outside the key aren't wrong.

Found a mistake? [Open an issue](https://github.com/dark-swordsman/music-theory-visualizer/issues).
