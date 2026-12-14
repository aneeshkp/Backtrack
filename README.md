# Aneesh Puttur's Jam Room

**Guitar backing track helper. Open it here: [aneeshkp.github.io/Backtrack](https://aneeshkp.github.io/Backtrack/)**

Nothing to install. Open the link on your phone or computer, pick a song or a key and a style, press play, and solo. To keep it like an app, on an iPhone open the link in Safari, tap Share and then Add to Home Screen; on Android or a computer, use Install in Chrome. Once installed it opens full screen and works offline. The coach and recording need microphone access, which works from that link.

The app is one HTML file (`index.html`) plus the instrument samples in `samples/`, an app manifest, icons and a small offline script (`sw.js`).

## What it does

- **Start here guide** for new players: five steps with a button each (tune up, load an easy song slowed down, learn one box, see the full chord, start easy call and response). Hide it once you know your way around; a link at the bottom brings it back.
- **Backing tracks** played live in the browser (Web Audio API, no server): drums, bass and chords.
- **Real instrument sounds**: recorded drums, electric and upright bass, acoustic and electric guitars (clean, overdriven and distorted), piano, electric piano, organ and clavinet. The samples load the first time you press play; until they arrive, or if they can't load, the built-in synth plays instead. A Sound switch under Mix picks Real instruments or Synth.
- **Loop a section**: under Practice tools, pick a start and end bar (each bar shows its chords) to loop just that part, for songs, typed chords and styles alike. Call and response keeps working inside the loop.
- **Move to another key**: − and + move the song or your typed chords a half step at a time, keeping the chord types, groove, tempo and time signature. The chords are respelled for the new key and the song stays selected. Back to the original key undoes it.
- **Favorites**: name and save a setup (key, style, time signature, song or chords, moved key, tempo, practice speed, loop, scale, position and view, mix and tuning) and load it again with one tap. The app also opens where you left off last time. Back to styles always turns a song off.
- **Record yourself**: records your guitar through the mic together with the track. Each take shows up with a player and a Download button. Takes stay in the browser on your device until you close the page; nothing is uploaded.
- **Install and offline**: an app manifest, icons and a service worker let you add it to the home screen, and it works without a connection once opened.
- **Song presets**: a dropdown of popular songs that sets the key, chords, tempo, time signature, feel and a suggested scale in one tap. The list (only the chord progression, key, tempo and feel of each song; no recordings, melodies, tabs or lyrics):
  - Hotel California (Eagles), outro solo: Bm F#7 A E G D Em F#7, B minor, 74 bpm
  - Sweet Child O' Mine (Guns N' Roses), main solo, first part: E♭m B B♭7 A♭m, E♭ minor, 125 bpm (the record's key; tune down a half step to use Em, C, B7 and Am shapes)
  - Gravity (John Mayer), verse groove: G C in 6/8, G major
  - Slow Dancing in a Burning Room (John Mayer), intro and verse riff: C#m A E, C♯ minor, 67 bpm
  - Stairway to Heaven (Led Zeppelin), guitar solo: Am G | F, A minor, 98 bpm
  - Comfortably Numb (Pink Floyd), outro solo: Bm | A | G Em | Bm, B minor, 64 bpm
  - Slow 12-bar blues in B♭, like Red House (Jimi Hendrix), 12/8, 66 bpm (the record's key; tune down a half step to use B shapes)
  - Wonderful Tonight (Eric Clapton), intro and solo: G D C D, G major, 96 bpm
  - Pride and Joy (Stevie Ray Vaughan), 12-bar shuffle in E♭, 120 bpm (the record's key; tune down a half step to use E shapes)
  - Sultans of Swing (Dire Straits), outro solo: Dm C Bb C, D minor, 148 bpm
  - Black Magic Woman (Santana), minor blues: Dm7 Am7 Dm7 Gm7 Dm7 A7 Dm7, D minor, 124 bpm
  - All Along the Watchtower (Jimi Hendrix), guitar solo: Cm Bb Ab Bb, C minor, 113 bpm (the record's key; tune down a half step to use C♯m, B and A shapes)
  - Sweet Home Alabama (Lynyrd Skynyrd), solo over the main riff chords: D | C G, D major, 98 bpm
  - Knockin' on Heaven's Door (Bob Dylan), solo over the chorus chords: G D | Am | G D | C, G major, 70 bpm
  - Californication (Red Hot Chili Peppers), verse groove: Am F Am F C G F Dm, A minor, 95 bpm
  - Purple Rain (Prince), outro solo: Bb Gm F Eb, B♭ major, 57 bpm
  - The Thrill Is Gone (B.B. King), 12-bar minor blues: Bm7 Em7 Bm7 Gmaj7 F#7 Bm7, B minor, 90 bpm

  Each song has its own drum groove, bass line and rhythm part (a generic groove in the song's feel, not a copy of the record): distorted full chords for the rock songs, a Texas boogie for Pride and Joy, clean strummed guitar for the pop and ballad songs, and organ for Black Magic Woman. It still sounds like a practice track, not the record.
- **Your own chords**: type a progression such as `Bm F#7 A E G D Em F#7` and it loops it in the chosen style, with the fretboard, chord tones, triads and chord diagrams following each chord. Each chord can last half a bar, one bar or two bars, or mark bars yourself with `|`, as in `Am G | F` (two chords in the first bar, one in the second). It reads major, m, 7, m7, maj7, m7b5, 9, 7b9, m9, add9, 5, sus2, sus4, dim, dim7 and aug, and plays near matches for others (C6 as C, E7#9 as E7, and so on). The scale key is set from your first chord, and you can change it. To go back to the style's own chords, tap Back to styles, pick No song in the dropdown, or pick a style or key. When you reopen the page it picks up the song or chords you had and says so, and Back to styles still turns them off.
- **Practice speed**: 50%, 75% or 100% of the tempo, for songs and styles alike. Everything slows down together, including the call-and-response phrases.
- **12 keys, major or minor**, and nine styles: Blues (12-bar shuffle), Rock, Neo-soul blues, Pop, Jazz (ii-V-I), Funk, Reggae, Metal and Ballad.
- **Time signatures**: 4/4, 3/4, 6/8 and 12/8, with a beat indicator and an optional one-bar count-in.
- **Solo fretboard** (the main view): the scale to play for the chosen key and style, with roots and the notes of the chord playing right now highlighted as the chords change. Scales include minor and major pentatonic, blues, major + minor pentatonic mixed (shown in two colours), major, natural minor, Dorian, Mixolydian and harmonic minor. Positions 1 to 5 focus on one box at a time.
- **Scale follows the chord** (for intermediate and advanced players): the scale changes with each chord. When every note of the chord is in the key it shows that chord's mode of the key (D Dorian over Dm7 in C, G Mixolydian over G7). Otherwise it uses the usual scale for that kind of chord: Mixolydian over a blues 7th chord, Phrygian dominant over the V chord of a minor key, Locrian over m7♭5, diminished over dim chords. Stay in one position and watch which notes move. The coach then judges your notes against the scale of the chord playing.
- **Full chord view**: every note of the chord playing now across the whole neck, including 7ths and 9ths, labelled R, 3, 5, ♭7, 9 and so on in their own colours. Pick a position to see the chord notes under your hand.
- **Bends and moving around**: in the scale view, green tags mark notes on the G, B and e strings that are good to bend right now, with ↑1 for a whole step and ↑½ for a half step, always landing on a note of the chord playing. With a position picked, a tip shows where to slide on the B string to move your solo into the next position up or back down.
- **CAGED view**: the five C, A, G, E and D shapes of the chord playing now, boxed and in order along the neck, with root, 3rd and 5th marked. Pick one shape or see them all.
- **Triads view**: root position and both inversions of the current chord's triad on the G-B-e, D-G-B or A-D-G strings.
- **Tuned down a half step**: a switch for guitars tuned to E♭. The track stays in the same key, and fret numbers, scale boxes, shapes, chord diagrams (labelled with the shape you play, such as "E♭m · Em shape"), CAGED, call-and-response tabs and the tuner all follow your tuning.
- **Chord diagrams** for the current and next chord, and the **strumming pattern** with down and up arrows that light up in time.
- **Coach** (optional): listens through the microphone, shows the note you play on the fretboard in green (in the scale or chord) or red (outside it), and shows whether you are early or late. With "Stop me and show me when I'm off" on, it pauses the track after too many wrong notes or off-beat notes, says "Nope", plays a short demo lick in the scale while lighting up the frets, then restarts the track for your turn.
- **Call and response**: the band keeps playing while the app plays a one-bar phrase (the call) that fits the chord, ends on a chord note and often includes a bend. The notes are numbered in order on the fretboard and written out as string and fret (for example `G7↑1  B5  e5`), with one line on what the phrase does and how to answer it. The next bar is yours to answer, then it trades again. Repeat this call keeps the same phrase; New call makes a fresh one. Three levels: Easy plays a short, slow phrase on the G, B and e strings twice before your turn, with no bends. Normal is as described. Hard uses 16th notes, wider jumps, a slightly wider stretch of the neck and up to two bends.
- **Learn: build a solo from the scale**: six short lessons that teach how to turn scale notes into a melody. Each one plays an example over the backing track (numbered on the fretboard and written out as string and fret), then the next bars are yours. Turn on Check me with the mic and the app tells you how your turn went.
  1. Three notes: a tune from only three scale notes.
  2. Rhythm: the same two notes with different rhythms, gaps included.
  3. Land on the chord: end each phrase on a note of the chord playing.
  4. Repeat and change: play an idea, then play it again with one note changed.
  5. Ask and answer: a question phrase that ends away from the root, then an answer that ends on the root.
  6. Build a 4-bar solo: start low and slow, climb, peak in bar 3 and come home to the root.
- **Tuner**: uses the microphone to show the nearest string, the note and how many cents sharp or flat you are, with Tune up, Tune down or In tune. It stops the track while it is open.
- Tempo, mix (drums, bass, chords) and your choices are remembered on your device.

## Sound credits

The instrument samples in `samples/` come from the FluidR3 GM SoundFont, Copyright (c) 2000-2002, 2008, 2013 Frank Wen, licensed under the MIT License, by way of the MP3 conversion in the npm package [soundfont-for-samplers](https://www.npmjs.com/package/soundfont-for-samplers) (MIT), which follows the approach of midi-js-soundfonts by Benjamin Gleitzman (MIT). They were cut down to one note every four half steps, in mono at 40 kbps, about 1.5 MB in all. The full licence is in `samples/LICENSE.txt`.

## Run it locally

```
git clone https://github.com/Aneeshkp/backtrack.git
cd backtrack
python3 -m http.server 8000
```

Then open http://localhost:8000 in Chrome or Safari. Press Stop in the terminal with Ctrl+C when you're done.

Serving it from `localhost` (instead of double-clicking `index.html`) lets the browser ask for the microphone, so the coach works. Plug your guitar into an audio interface, or play near the computer's mic, and use headphones so the mic hears only your guitar.

The easiest way to use it on a phone is the link at the top of this page. To use a local copy on your phone on the same Wi-Fi, run `python3 -m http.server 8000 --bind 0.0.0.0` and open `http://<your computer's IP>:8000` on the phone. The tracks play there, but phone browsers only allow the microphone on `https` or `localhost` addresses, so the coach needs a hosted copy such as GitHub Pages.

## Using the coach

The microphone works only when the page is opened from its own web address (for example GitHub Pages, or a local web server) and you allow microphone access. Listening happens on your device; nothing is uploaded. Recording only happens when you press Record, and takes stay on your device. Headphones work best so the mic hears only your guitar. Timing judgement from a microphone is approximate, so start with the Relaxed setting.

## Tests

You need Node.js 18 or newer.

```
cd tests
npm install
npm test
```

`test-theory.js` plays every style in every key, mode and time signature through a validating Web Audio mock and checks that every chord note and bass note fits the chord, that every chord diagram, triad shape, scale position and demo lick is musically correct, and that the interface renders every combination without errors. `test-coach.js` checks pitch detection on synthetic guitar tones from E2 to D6 and runs the coach end to end with a simulated microphone (in time, wrong notes, late and early). `test-switch.js` switches from every song and from typed chords to every style and time signature while playing and checks that drums, bass and chords all keep playing, and that the iPhone audio session goes back to the speaker after the microphone is refused or turned off. `test-songs.js` checks the chord reader, the bar layouts, every song preset's chords, key, tempo and scale, plays each preset and many typed progressions in every style and time signature to check that every note fits the chord sounding at that moment (including chords that change mid-bar), checks the shapes and triads for sus, dim and aug chords, and drives the dropdown and the chord box, and checks each song's own groove and sound. `test-caged.js` checks the title and every CAGED shape for every root (right notes, root lowest, linked in C-A-G-E-D order) and the CAGED view. `test-cr.js` builds thousands of call-and-response phrases in every style, time signature, key, song and position and checks that they stay in the scale and position, fill the bar, end on a chord note and bend up to chord notes, that the call plays over the band and leaves your bar free, and checks the bend tags and slide tips. `test-levels.js` checks the Easy, Normal and Hard phrases in every style, time signature, key, song and position, the Easy call-twice cycle and Hard 16th-note timing, practice speed, the full chord view for every root and chord type, scale follows the chord for every key and chord, every shape and CAGED box with the guitar tuned down, the tuner end to end with a simulated microphone, the Start here guide, and that settings come back after a reload. `test-extras.js` checks that every instrument plays its sample at the right pitch in every style and time signature (bends included), that missing samples fall back to the synth one instrument at a time, the sample loader and the Sound switch, looping bars in every song, style, meter and typed progression (with call and response inside a loop), moving every song to other keys and back, favorites and resuming the last session (and that a resumed song can always be turned off), recording, playback, download and delete with a simulated recorder, and the manifest, icons and offline cache. `test-learn.js` builds the six Learn lessons in every style, time signature, key, song and position and checks that each example stays in the scale and position, fills its bars, uses only its three or two notes where it should, lands on a chord note, repeats its idea with one note changed, ends the answer and the 4-bar solo on the root with the high point in bar 3, that the example plays first and your turn follows, the feedback on your turn, and the Learn card's buttons.
