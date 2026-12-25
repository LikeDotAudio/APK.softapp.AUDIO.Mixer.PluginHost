# Principles — AUDIO.Mixer.PluginHost

The ecosystem's rules are in the monorepo's
[`Documentation/🏛Philosophy/Soft Apps/readme.Soft Apps.md`](https://github.com/LikeDotAudio/APK.audio/blob/main/Documentation/%F0%9F%8F%9BPhilosophy/Soft%20Apps/readme.Soft%20Apps.md); this page
says which of them this repository keeps, and where.

## Kept

1. **One source, no copies.** The code for the plugin host and its generated console surfaces is kept once, in AUDIO.Sampler. This repository carries no code, no page and
   no palette. — the tree: `display.json`, `README.md`, `Documentation/`.
2. **A folder declares itself** (Soft Apps law 1). `display.json` is the whole registration; no OS code changes to add,
   move or remove the tile. — `walk_project()` / `place_app()` in `PODS/POD.THIN/WEB.OsApi/SRC/osapi/apps.py`.
3. **An address, not a file path into another repo.** The tile names the Sampler by its portal address
   (`APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins`): the page the Sampler's own `display.json` publishes, plus a deep link the Sampler declares in `exports.json` (`bundles.app.deepLinks`), not by `../AUDIO.Sampler/`.
4. **Configuration is only what is read.** Every key in `display.json` is one the walker reads.
5. **Claims nothing.** No script, bus client, port or config, so it cannot break the bus or the desktop.

## Kept by design

* **Two tiles, one app.** The Launch Pad lists this tile in the place people look for this feature as well as the
  Sampler's own tile. The OS keeps launcher places for the same reason (`CAPTURE.Extractor`, `HARDWARE.BareMetal`). Both tiles open the one
  Sampler page, so the duplicate is a name, not a copy that can drift.

* **The code does not move here.** The audit offered moving the code into this repo as the alternative. The Sampler compiles all
  of its features into one bundle (`build.mjs`, `sources*.json`) and its tests gate that build; splitting one feature out would
  need a versioned module boundary that nothing else needs yet. The pointer is reversible: add a page here and point `app` at it.

Measured against the code on 2026-10-30.
