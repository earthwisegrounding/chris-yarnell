# YARNELL — The Stone Crow Codex

A monument site for Chris Yarnell: drummer, tagger, keeper of the black dog.

Open `site/index.html` in a browser. That's it — no build step, no dependencies,
no bundler. It also works fine from `file://` if you just double-click it.

## What's in here

```
site/
  index.html        the whole document
  css/style.css     one stylesheet
  js/audio.js       synthesised drum voices, event bus, groove scheduler
  js/hero.js        the hero ash-field canvas
  js/kit.js         the playable kit (SVG on desktop, touch pads on mobile)
  js/cury.js        the frisbee-loss toy
  js/wall.js        the spray-paint wall
  js/ui.js          intro, reveals, transport, counters, the nose
shots/              headless captures from the critique rounds; r9 is current
```

## The parts worth knowing about

**There are no audio files.** Every drum sound is built at runtime from
oscillators and filtered noise (`js/audio.js`). The kick is a pitch-swept sine,
the snare is a triangle body plus band-passed noise, cymbals are high-passed
noise with long decays. Audio only starts on a real user gesture.

**One strike bus.** `YRNL.strike(pad, velocity)` is the single entry point for
"a drum was hit". Playing a pad by mouse, touch, keyboard, or the sequencer all
route through it, and the hero canvas, the kit ripples and the pad flashes all
subscribe. That's why the hero reacts to The Rite without knowing about it.

**The Rite** uses a Web Audio look-ahead scheduler (not `setInterval`), and
pushes each scheduled note into a queue that a rAF loop drains against
`audioContext.currentTime` — so the visuals land on the beat rather than
drifting. With sound off, the same pattern is driven from the wall clock so the
kit still lights up.

**Two kit layouts.** The SVG kit and the mobile touch pads share one pad set,
keyed by `data-pad`. Only one is ever laid out; the ripple canvas measures
whichever currently has a box.

**The Witness.** Wretchin, Chris's girlfriend, is an ElevenLabs conversational
agent (`js/witness.js`). There is no build step, so the `@elevenlabs/client`
SDK is `import()`ed from jsDelivr on the first knock and never loaded for
visitors who don't knock. Three knocks on the seal start a websocket session;
her output spectrum is drawn as the ember corona, the mic's as the violet ring
inside it, and every line is appended to the deposition. The Rite is stopped on
connect so she isn't talking over a drum loop.

**Performance.** Every canvas runs its rAF only while its section is on screen
(IntersectionObserver), device pixel ratio is capped at 2, and particle counts
scale with area. `prefers-reduced-motion` is honoured throughout.

## Credits

Photographs are Chris's own. Compiled by the Invisible College,
Dept. of Applied Percussion, Miskatonic Extension Campus.
