# AUDIO.Mixer.PluginHost

> 🖥️ **Plugin Host & Console** — a Launch Pad pointer. This folder holds a `display.json` and its wiki: no page and no code.
> Its tile opens **AUDIO.Sampler**, the home of the plugin host and its generated console surfaces.

**Documents**: [Manual](Documentation/%F0%9F%A7%A9Manual%20and%20Artifacts/MANUAL.md) · [Contracts](Documentation/%F0%9F%A4%9DStandards%20and%20Protocols/CONTRACTS.md) · [Character](Documentation/%F0%9F%8F%9BPhilosophy/CHARACTER.md) · [Ideas](Documentation/%F0%9F%92%A1Notes%20and%20Ideas/DEVELOPMENT-IDEAS.md)

---

## 🧩 Architectural Role
* **Family**: AUDIO — `PODS/POD.THIN/Softapps/AUDIO/`
* **Launch Pad**: group `Pipeline`, sub-group `01 · Event` (`display.json`).
* **The tile**: `display.json` says `"app": "APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins"`, a portal address with the Sampler's deep link. `place_app()` in
  `PODS/POD.THIN/WEB.OsApi/SRC/server.py` carries a portal-path `app` onto the tile, and the Launch Pad frames it
  (`OS.projectAppUrl`, `OS/Apps/Project/mount-project-app/`). It is the same pointer form `AUDIO.reader` uses; a folder that
  points at an OS **window** says `"route"` instead (`HARDWARE.Bluetooth`), or has no manifest and is named by the OS
  display's `"launcher"` (`CAPTURE.Extractor`, `HARDWARE.BareMetal`). The Sampler has no OS window, so the page address is the stable
  name for it. The `#/plugins` fragment is one of the Sampler's declared deep links (`exports.json` `bundles.app.deepLinks`, `libControl/App/oaDeepLink.js`, AUDIO.Sampler `d7d879b`), so the tile opens that view.

Until 2026-10-30 this folder carried an `index.html`: a placeholder page ("Not built here yet") with its own copy of the palette tokens and a sibling link `../AUDIO.Sampler/`.
The 2026-10-30 architecture audit replaced it with this pointer. The page is at commit `8578c57` (`git show 8578c57:index.html`);
restoring it, or building a real page here, is a matter of adding `index.html` and pointing `app` at it.

---

## Change it
* **The tile**: edit `display.json`. The walker reads `name`, `icon`, `description`, `group`, `subGroup`, `stage` and `app`;
  nothing else is written there. Then regenerate the Launch Pad snapshot
  (`python3 PODS/POD.THIN/WEB.OsApi/SRC/build_os_manifests.py`; `--check` reports drift without writing).
* **The plugin host and its generated console surfaces**: edit `AUDIO.Sampler/libControl/Effects/PluginHost/` and run that repo's `./build.sh` (its tests gate the build).
* **Bus, ports, config**: none. Nothing here publishes, subscribes, listens or reads a config file.

## 📦 Where the code is (in AUDIO.Sampler)

The plugin host / console surface itself is `AUDIO.Sampler/libControl/Effects/PluginHost/`, compiled into `AUDIO.Sampler/dist/app.js` by
`AUDIO.Sampler/build.mjs` from the file lists in `sources.json`:

* `oaPlugin.js` — the back-end/front-panel line and the binary frame that crosses it
* `useOaPlugin.js` — the four hooks a front panel may use
* `OaConsoleSurface.jsx` — a console surface generated from a plugin's ParamSpec[]
* `OaOutOfCircuit.jsx` — the badge a panel wears while the rack is bypassed

The shell's mixer FX panel and inserts are `PODS/POD.THIN/OS/Mixer/dsp/mixer-fx-panel.js` and `mixer-inserts.js`; they are the OS's, not copies here.

Tests for that code live in `AUDIO.Sampler/test/` and run with `npm test` (or `node test/<name>.test.mjs`)
from `AUDIO.Sampler/`. Checked 2026-10-30:

* `test/plugins.test.mjs` — 61 cases, 61 pass
* `test/console-surface.test.mjs` — 12 cases, 12 pass
* `test/boundary.test.mjs` — 10 cases, 10 pass; `contract`, `panels`, `pumpclock` and `leaks` tests also load `oaPlugin.js`

The 4 file(s) that used to sit in `src/` were copies of the Sampler's own components. They were removed by PLAN-3324.01
(2026-09-26), because a copy that nothing loads drifts, and a grep then reads it as live.

The four files that stayed after that — `mixer-fx-panel.js` and `mixer-inserts.js` (drifted copies
of `OS/Mixer/dsp/` files of the same name) and `load-sampler-dsp.js` / `load-sampler-gui.js` (copies
of loaders the OS replaced with `OS/Mixer/dsp/sampler-package.js`) — were removed by PLAN-3375.01
(2026-09-27); nothing loaded them. If this stub ever needs the FX panel or the inserts, it imports
the OS module rather than carrying a copy.

---

## 🏛 Philosophy
* **One source, no copies.** The code for the plugin host and its generated console surfaces is kept once, in AUDIO.Sampler. This folder carries no copy of code and no copy of
  the palette, so there is nothing here to drift.
* **A pointer, not a placeholder.** A tile that opens a notice is a dead end; this one opens the app that does the work.
* **Kept by design: two tiles, one app.** The Launch Pad shows this tile where people look for this feature and
  the Sampler's own tile beside it. Both open the one Sampler page, so the duplicate is a name, not a copy.

Detail: [`Documentation/🏛Philosophy/PRINCIPLES.md`](Documentation/%F0%9F%8F%9BPhilosophy/PRINCIPLES.md).

**Remote repository**: https://github.com/LikeDotAudio/APK.softapp.AUDIO.Mixer.PluginHost.git — a submodule of the monorepo.

## 📚 Wiki
Principles, architecture and delivery: [Documentation/README.md](Documentation/README.md).

<!-- wiki:smoke -->
**Smoke test** — ✅ PASS 1/1 since 2026-11-12 00:15 EST — [results](Documentation/%F0%9F%A7%A9Manual%20and%20Artifacts/SMOKE.md)
<!-- /wiki:smoke -->
