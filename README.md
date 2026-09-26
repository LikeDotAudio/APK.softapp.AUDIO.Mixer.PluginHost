# AUDIO.Mixer.PluginHost

> 🎵 **Audio Mixer Pluginhost** — Audio Processing & Synthesis module for the  ecosystem.

---

## 🧩 Architectural Role
* **Family**: 
* **Category**: 
* **Pipeline Stage**: 

---

## ⚙️ Repository Overview
This repository is a modular, standalone component of the  Softapps suite. It operates as an independent Git repository integrated as a submodule under .

---

## 🚀 Usage & Integration
* **Web Portal Entry**:  / 
* **Remote Repository**: 

## 📦 Where the code is

This stub's `index.html` is a placeholder and loads nothing from `src/`. The 4 file(s) that
used to sit in `src/` were copies of the Sampler's own components. They were removed by PLAN-3324.01
(2026-09-26), because a copy that nothing loads drifts, and a grep then reads it as live. The source
is `AUDIO.Sampler/` under `libControl/Effects/PluginHost/`.

Four files stay in `src/` because the Sampler has no namesake for them. `mixer-fx-panel.js` and
`mixer-inserts.js` are older copies of `OS/Mixer/dsp/` files of the same name, and have drifted from
them. `load-sampler-dsp.js` and `load-sampler-gui.js` are copies of loaders the OS no longer carries.
None of the four is loaded by anything.
