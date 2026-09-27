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

The four files that stayed after that — `mixer-fx-panel.js` and `mixer-inserts.js` (drifted copies
of `OS/Mixer/dsp/` files of the same name) and `load-sampler-dsp.js` / `load-sampler-gui.js` (copies
of loaders the OS replaced with `OS/Mixer/dsp/sampler-package.js`) — were removed by PLAN-3375.01
(2026-09-27); nothing loaded them. The stub has no `src/` any more. If this stub ever needs the FX panel or the
inserts, it imports the OS module rather than carrying a copy.
