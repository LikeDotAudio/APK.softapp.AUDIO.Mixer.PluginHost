# Architecture Notes & Technical Specs — AUDIO.Mixer.PluginHost

## 🛠 Technical Specifications & Integration

**The page.** `index.html` is static HTML with inline styles: a header (`🖥️` and the app's
name) over an empty `<main id="app-viewport">`. It has no `<script>`, so it neither subscribes nor
publishes on the bus, opens no port and reads no config.

**The manifest.** `display.json` is read by the OsApi's project walker
(`PODS/POD.THIN/WEB.OsApi/SRC/server.py`, `walk_project()` / `place_app()`), which writes the result
to `PODS/POD.THIN/OS/system/project-apps.json`. Of its keys, `name`, `icon`, `description`,
`subGroup` (as the stage fallback) and `group` (for the role default) are read. `id`, `kind`,
`class`, `app`, `autostart` and `topic` (`APK.audio/Gui/Display/PluginHost`) are inert in this tree; nothing publishes
on that topic.

**The real component.** `AUDIO.Sampler/libControl/Effects/PluginHost/`, compiled into `AUDIO.Sampler/dist/app.js`. See
the README's *Where the code is*.
