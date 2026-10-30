# Known Issues & Task Tracking — AUDIO.Mixer.PluginHost

## 🔍 Active Issues & Edge Cases
- `index.html` links `../../APK:FrontEnd/styles/apkos.css`. From this folder that resolves to `Softapps/APK:FrontEnd/styles/apkos.css`, and no `apkos.css` exists anywhere in the tree, so the request 404s. The page still draws, because its colours are inline.
- `display.json` declares a `topic`, `app`, `kind`, `class` and `autostart`. Under `Softapps/` the OsApi walker (`walk_project()` / `place_app()` in `WEB.OsApi/SRC/server.py`) reads only `entry`, `tech`, `name`, `icon`, `description`, `stage`, `role`, `feeds`, `subGroup` and `group`; the others are inert here, and nothing publishes on the declared topic.
- `display.json`'s `description` describes the working component in `AUDIO.Sampler`, not this page, which draws a header and an empty viewport. The menu therefore promises features this entry does not open.
- `index.html` hard-codes its colours inline (`#1e1e1e`, `#ffffff`, `#333`, `#888`) rather than using theme tokens, against rule 3 (two-tier tokens) of `Documentation/🏛Philosophy/Soft Apps/goldenrule.md`; the page does not follow a theme change.

*Checked against the code on 2026-10-30. The earlier entry here ("AudioWorklet buffer underrun under
heavy CPU loads") was template text shared by nine repos; this page runs no audio at all.*
