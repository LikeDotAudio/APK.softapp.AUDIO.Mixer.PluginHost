# Character — AUDIO.Mixer.PluginHost

## What it cares about
It cares about one home for the code. It is a tile, an address and a set of notes.

## Its voice
The description on the tile says what it is and is not:

> EVENT: PLUGIN HOST & CONSOLE — a pointer: this tile opens AUDIO.Sampler, the home of the plugin host and its generated console surfaces (it opens on #/plugins)). Nothing is built in this repo.
> — `display.json:6`

The code that it opens speaks like this:

> tabs: header tabs to raise, most important LAST (each raise goes on top).
> — `AUDIO.Sampler/libControl/App/oaDeepLink.js:25`

> faceplate) — so no panel learns about URLs.
> — `AUDIO.Sampler/libControl/App/oaDeepLink.js:14`

## Odd choices
- The link raises two tabs, `PADS` then `MIXER`. The most important tab is last in the list, because each raise goes on top.
- The tile gives a portal address (`APK:...`), not a relative path into a sibling repository.

## Scars
- A placeholder page lived here until 2026-10-30. It said "Not built here yet" and carried its own copy of the palette. The architecture audit removed it.
- Copies of Sampler components once sat in `src/`. PLAN-3324.01 removed them, because a copy that nothing loads drifts.
