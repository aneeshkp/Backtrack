# Backtrack

A guitar backing track and soloing practice app in one HTML file. Open `index.html` in a browser, pick a key and a style, press play, and solo.

## What it does

- **Backing tracks** generated live in the browser (Web Audio API, no samples, no server): drums, bass and chords.
- **12 keys, major or minor**, and nine styles: Blues (12-bar shuffle), Rock, Neo-soul blues, Pop, Jazz (ii-V-I), Funk, Reggae, Metal and Ballad.
- **Time signatures**: 4/4, 3/4, 6/8 and 12/8, with a beat indicator and an optional one-bar count-in.
- **Solo fretboard** (the main view): the scale to play for the chosen key and style, with roots and the notes of the chord playing right now highlighted as the chords change. Scales include minor and major pentatonic, blues, major + minor pentatonic mixed (shown in two colours), major, natural minor, Dorian, Mixolydian and harmonic minor. Positions 1 to 5 focus on one box at a time.
- **Triads view**: root position and both inversions of the current chord's triad on the G-B-e, D-G-B or A-D-G strings.
- **Chord diagrams** for the current and next chord, and the **strumming pattern** with down and up arrows that light up in time.
- **Coach** (optional): listens through the microphone, shows the note you play on the fretboard in green (in the scale or chord) or red (outside it), and shows whether you are early or late. With "Stop me and show me when I'm off" on, it pauses the track after too many wrong notes or off-beat notes, says "Nope", plays a short demo lick in the scale while lighting up the frets, then restarts the track for your turn. "Show me first" plays a demo lick on demand.
- Tempo, mix (drums, bass, chords) and your choices are remembered on your device.

## Run it locally

```
git clone https://github.com/Aneeshkp/backtrack.git
cd backtrack
python3 -m http.server 8000
```

Then open http://localhost:8000 in Chrome or Safari. Press Stop in the terminal with Ctrl+C when you're done.

Serving it from `localhost` (instead of double-clicking `index.html`) lets the browser ask for the microphone, so the coach works. Plug your guitar into an audio interface, or play near the computer's mic, and use headphones so the mic hears only your guitar.

To use it on your phone on the same Wi-Fi, run `python3 -m http.server 8000 --bind 0.0.0.0` and open `http://<your computer's IP>:8000` on the phone. The tracks play there, but phone browsers only allow the microphone on `https` or `localhost` addresses, so the coach needs a hosted copy such as GitHub Pages.

## Using the coach

The microphone works only when the page is opened from its own web address (for example GitHub Pages, or a local web server) and you allow microphone access. Listening happens on your device; nothing is recorded or uploaded. Headphones work best so the mic hears only your guitar. Timing judgement from a microphone is approximate, so start with the Relaxed setting.

## Tests

You need Node.js 18 or newer.

```
cd tests
npm install
npm test
```

`test-theory.js` plays every style in every key, mode and time signature through a validating Web Audio mock and checks that every chord note and bass note fits the chord, that every chord diagram, triad shape, scale position and demo lick is musically correct, and that the interface renders every combination without errors. `test-coach.js` checks pitch detection on synthetic guitar tones from E2 to D6 and runs the coach end to end with a simulated microphone (in time, wrong notes, late and early).
