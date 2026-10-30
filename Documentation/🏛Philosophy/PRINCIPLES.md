# Principles — AUDIO.Mixer.PluginHost

The ecosystem's rules are in the monorepo's
[`Documentation/🏛Philosophy/Soft Apps/readme.Soft Apps.md`](https://github.com/LikeDotAudio/APK.audio/blob/main/Documentation/%F0%9F%8F%9BPhilosophy/Soft%20Apps/readme.Soft%20Apps.md); this page
says which of them this repository keeps, where, and where it does not.

## Kept

1. **One source, no copies.** The component exists once, in `AUDIO.Sampler/libControl/Effects/PluginHost/`; this repository
   carries no second copy and `index.html` loads nothing. — `index.html` (no `<script>`), and the
   bundle lists `AUDIO.Sampler/sources*.json`, held in order by `AUDIO.Sampler/test/manifests.test.mjs`.
2. **A folder declares itself** (Soft Apps law 1). `display.json` beside `index.html` is the whole
   registration; no OS code changes to add or remove the entry. — `walk_project()` / `place_app()`
   in `PODS/POD.THIN/WEB.OsApi/SRC/server.py`.
3. **A placeholder claims nothing.** No script, no bus client, no port, no config — so it cannot
   break the bus or the desktop. — `index.html`.

## Broken here

* **Law 1's identity is only half kept.** `display.json` declares `topic` `APK.audio/Gui/Display/PluginHost`, and no
  code publishes on it; under `Softapps/` the key is not read at all.
* **The manifest describes the Sampler's component, not this page.** `description` promises
  "EVENT: PLUGIN HOST & CONSOLE — console channel surface & plugin host container (…"; the page draws a header.
* **Colours are tokens (law 6) does not hold.** `index.html` colours are inline hex (`#1e1e1e`,
  `#ffffff`, `#333`, `#888`), and the stylesheet it links (`../../APK:FrontEnd/styles/apkos.css`) does not exist.

Measured against the code on 2026-10-30.
