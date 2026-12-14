# Aneesh Puttur's Jam Room

**Guitar backing track helper. Open it here: [aneeshkp.github.io/Backtrack](https://aneeshkp.github.io/Backtrack/)**

Nothing to install. Open the link on your phone or computer, pick a song or a key and a style, press play, and solo. On an iPhone, tap Share and then Add to Home Screen to keep it like an app. The coach needs microphone access, which works from that link.

The whole app is one HTML file (`index.html`) in this repo, also called Backtrack.

## What it does

- **Backing tracks** generated live in the browser (Web Audio API, no samples, no server): drums, bass and chords.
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
- **Your own chords**: type a progression such as `Bm F#7 A E G D Em F#7` and it loops it in the chosen style, with the fretboard, chord tones, triads and chord diagrams following each chord. Each chord can last half a bar, one bar or two bars, or mark bars yourself with `|`, as in `Am G | F` (two chords in the first bar, one in the second). It reads major, m, 7, m7, maj7, m7b5, 9, 7b9, m9, add9, 5, sus2, sus4, dim, dim7 and aug, and plays near matches for others (C6 as C, E7#9 as E7, and so on). The scale key is set from your first chord, and you can change it. To go back to the style's own chords, tap Back to styles, pick No song in the dropdown, or pick a style or key. A song or typed chords are never turned back on by themselves when you reload the page.
- **12 keys, major or minor**, and nine styles: Blues (12-bar shuffle), Rock, Neo-soul blues, Pop, Jazz (ii-V-I), Funk, Reggae, Metal and Ballad.
- **Time signatures**: 4/4, 3/4, 6/8 and 12/8, with a beat indicator and an optional one-bar count-in.
- **Solo fretboard** (the main view): the scale to play for the chosen key and style, with roots and the notes of the chord playing right now highlighted as the chords change. Scales include minor and major pentatonic, blues, major + minor pentatonic mixed (shown in two colours), major, natural minor, Dorian, Mixolydian and harmonic minor. Positions 1 to 5 focus on one box at a time.
- **Bends and moving around**: in the scale view, green tags mark notes on the G, B and e strings that are good to bend right now, with ↑1 for a whole step and ↑½ for a half step, always landing on a note of the chord playing. With a position picked, a tip shows where to slide on the B string to move your solo into the next position up or back down.
- **CAGED view**: the five C, A, G, E and D shapes of the chord playing now, boxed and in order along the neck, with root, 3rd and 5th marked. Pick one shape or see them all.
- **Triads view**: root position and both inversions of the current chord's triad on the G-B-e, D-G-B or A-D-G strings.
- **Chord diagrams** for the current and next chord, and the **strumming pattern** with down and up arrows that light up in time.
- **Coach** (optional): listens through the microphone, shows the note you play on the fretboard in green (in the scale or chord) or red (outside it), and shows whether you are early or late. With "Stop me and show me when I'm off" on, it pauses the track after too many wrong notes or off-beat notes, says "Nope", plays a short demo lick in the scale while lighting up the frets, then restarts the track for your turn.
- **Call and response**: the band keeps playing while the app plays a one-bar phrase (the call) that fits the chord, ends on a chord note and often includes a bend. The notes are numbered in order on the fretboard and written out as string and fret (for example `G7↑1  B5  e5`), with one line on what the phrase does and how to answer it. The next bar is yours to answer, then it trades again. Repeat this call keeps the same phrase; New call makes a fresh one.
- Tempo, mix (drums, bass, chords) and your choices are remembered on your device.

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

The microphone works only when the page is opened from its own web address (for example GitHub Pages, or a local web server) and you allow microphone access. Listening happens on your device; nothing is recorded or uploaded. Headphones work best so the mic hears only your guitar. Timing judgement from a microphone is approximate, so start with the Relaxed setting.

## Tests

You need Node.js 18 or newer.

```
cd tests
npm install
npm test
```

`test-theory.js` plays every style in every key, mode and time signature through a validating Web Audio mock and checks that every chord note and bass note fits the chord, that every chord diagram, triad shape, scale position and demo lick is musically correct, and that the interface renders every combination without errors. `test-coach.js` checks pitch detection on synthetic guitar tones from E2 to D6 and runs the coach end to end with a simulated microphone (in time, wrong notes, late and early). `test-switch.js` switches from every song and from typed chords to every style and time signature while playing and checks that drums, bass and chords all keep playing, and that the iPhone audio session goes back to the speaker after the microphone is refused or turned off. `test-songs.js` checks the chord reader, the bar layouts, every song preset's chords, key, tempo and scale, plays each preset and many typed progressions in every style and time signature to check that every note fits the chord sounding at that moment (including chords that change mid-bar), checks the shapes and triads for sus, dim and aug chords, and drives the dropdown and the chord box, and checks each song's own groove and sound. `test-caged.js` checks the title and every CAGED shape for every root (right notes, root lowest, linked in C-A-G-E-D order) and the CAGED view. `test-cr.js` builds thousands of call-and-response phrases in every style, time signature, key, song and position and checks that they stay in the scale and position, fill the bar, end on a chord note and bend up to chord notes, that the call plays over the band and leaves your bar free, and checks the bend tags and slide tips.
