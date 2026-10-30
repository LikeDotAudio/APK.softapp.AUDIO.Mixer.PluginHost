# AUDIO.Mixer.PluginHost

> 🎵 **Plugin Host & Console** — Plugin host — the contract every Sampler effect is built on. This repo is a **placeholder page**: it registers the app in
> the APK.audio menu and draws an empty viewport. The working code lives once, in `AUDIO.Sampler`.

---

## 🧩 Architectural Role
* **Family**: AUDIO softapp (stub) — `PODS/POD.THIN/Softapps/AUDIO/`
* **Category**: Plugin host / console surface
* **Pipeline Stage**: `01` — from `subGroup` `"01 · Event"` (`OS/system/project-apps.json`).

---

## ⚙️ Repository Overview
This repository is a standalone git repo, registered as a submodule of the APK.audio monorepo at
`PODS/POD.THIN/Softapps/AUDIO/AUDIO.Mixer.PluginHost`. It holds three things:

* `index.html` — `PluginHost.Like.Audio — Plugin Host & Console`: a header and an empty `#app-viewport`. No script, no network, no MQTT.
* `display.json` — how the app files itself in the menu (`id` `PluginHost`, group `Pipeline`,
  subGroup `01 · Event`).
* `Documentation/` — these notes.

There is nothing to build, no config file, no port and no test suite in this repo.

---

## 🚀 Usage & Integration
* **Web Portal Entry**: `/repo/PODS/POD.THIN/Softapps/AUDIO/AUDIO.Mixer.PluginHost/index.html` — the URL the OsApi's
  project walker gives it in `OS/system/project-apps.json`, under the name *Plugin Host & Console*.
* **Run it**: open `index.html` in a browser, or through the portal entry above. It draws the header only.
* **Remote Repository**: `https://github.com/LikeDotAudio/APK.softapp.AUDIO.Mixer.PluginHost.git`

## 📦 Where the code is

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

What this repo actually does, and where:

1. **One source, no copies.** `index.html` loads nothing; the component exists once, in
   `AUDIO.Sampler/libControl/Effects/PluginHost/`. A copy that nothing loads drifts and then reads as live to a grep —
   the reason given by PLAN-3324.01 when the copies here were deleted.
2. **A folder declares itself.** `display.json` sits beside `index.html`, and that is the whole
   registration: `WEB.OsApi/SRC/server.py` (`walk_project()` → `place_app()`) finds `index.html`,
   takes `name`, `icon` and `description` from the manifest, and files the stage from `subGroup`.
   No code in the OS changes to add or remove this app.
3. **A placeholder says it is a placeholder.** The page draws a title and an empty viewport and
   claims nothing on the bus — no topic is published, no port is opened (`index.html`).
4. **The back end measures once; a panel reads a frame.** The component this stub points at is a plugin under the Sampler's plugin contract: the DSP writes its meters into one `Float32Array` allocated at startup, and a front panel reads slots out of it and never names an audio node. Where: `AUDIO.Sampler/libControl/Effects/PluginHost/oaPlugin.js` (the frame) and `useOaPlugin.js` (the four hooks a panel is allowed). This is a property of the Sampler's code, not of anything in this repo.

Where the doctrine in `Documentation/🏛Philosophy/Soft Apps/` says otherwise, the code above is what
runs; the differences are listed in `Documentation/🔍Audits/KNOWN_ISSUES.md`.

## 📚 Documentation
The wiki: [`Documentation/README.md`](Documentation/README.md) — principles, architecture, delivery, audits.

<!-- wiki:smoke -->
**Smoke test** — ✅ PASS 2/2 since 2026-10-30 12:51 EDT — [results](Documentation/%F0%9F%A7%A9Manual%20and%20Artifacts/SMOKE.md)
<!-- /wiki:smoke -->
