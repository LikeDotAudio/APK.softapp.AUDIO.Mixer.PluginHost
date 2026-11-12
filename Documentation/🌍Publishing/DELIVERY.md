# Delivery — AUDIO.Mixer.PluginHost

How it is built, tested and shipped, and where it lands.

| Step | What happens | Automated? |
|---|---|---|
| Build | Nothing to build: `display.json` is read as it is. | n/a |
| Test | Nothing executable. The tile is checked by running the walker (ARCHITECTURE.md, "Check it"); the Sampler's own tests are in `AUDIO.Sampler/test/` (`npm test` there). | by hand |
| Commit / push | Its own git repo (`origin` `https://github.com/LikeDotAudio/APK.softapp.AUDIO.Mixer.PluginHost.git`), a submodule of APK.audio at `PODS/POD.THIN/Softapps/AUDIO/AUDIO.Mixer.PluginHost`. `.apk.scripts/deploy_all.py` at the monorepo root pushes every submodule and bumps the pointers. | by hand (operator runs the script) |
| Site | The monorepo's deploy (`.apk.scripts/deploy.py (root)`) uploads the whole `PODS/POD.THIN/Softapps` tree to `APK:Softapps/`. | on push |
| Bench image | `PODS/POD.THIN/WEB.Frontend-Assets/Docker/Dockerfile` copies `PODS/POD.THIN/Softapps` into `/srv/www/Softapps`; Storage-Portal (:8080) proxies `/APK:Softapps/` to it (PLAN-3421.01). Rebuild with `up-stack.sh WEB.Frontend-Assets`. | no |
| Menu | `WEB.OsApi` walks the checkout into `OS/system/project-apps.json` (`build_os_manifests.py` writes the static snapshot). | when the OsApi rewalks |

**Part of**: the APK:OS Launch Pad — this tile opens AUDIO.Sampler on its `#/plugins` view (`APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins`).

## Delivered from the 2026-10-30 audit
- **Stale KNOWN_ISSUES / ARCHITECTURE / README rewritten** — no more `apkos.css` link, inline-hex or `topic` claims; the wiki describes the pointer as it is (README, ARCHITECTURE, PRINCIPLES, KNOWN_ISSUES, ROADMAP).
- **The tile is a pointer into AUDIO.Sampler** — `index.html` removed (it was a dead-end placeholder; recoverable at `8578c57`); `display.json` now says `"app": "APK:Softapps/AUDIO/AUDIO.Sampler/index.html"`, which `place_app()` carries and the Launch Pad frames (`OS.projectAppUrl`) — the AUDIO.reader pointer form; the walker convention for OS windows (`launcher` / `route`) does not apply because the Sampler has no OS window. Part of the APK:OS Launch Pad. Verified by running WEB.OsApi's `project_apps()`: the tile is a `folder` node with that `app`, and `AUDIO.Sampler/index.html` exists. Moving the code here was not chosen (PRINCIPLES, "Kept by design").
- **`display.json` holds only keys the walker reads** — dropped `id`, `kind`, `class`, `autostart`, `entry`, `tech` (and `topic` where it was still claimed); kept `name`, `icon`, `group`, `subGroup`, `stage`, `description`, `app`. Verified with the walker run.
- **Kept by design: two tiles, one app** — this tile sits where people look for the feature and opens the one Sampler page; nothing is copied (PRINCIPLES).
- **The tile opens the feature, not just the Sampler** — was "kept by design: no deep link yet"; AUDIO.Sampler `d7d879b` added deep links, so `display.json` `app` is now `APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins` (declared in the Sampler's `exports.json` `bundles.app.deepLinks`). Verified with WEB.OsApi `project_apps()`: the tile carries that `app`; `OS.webAppEntry` keeps the fragment as the URL suffix.

## Delivered 2026-11-12

From this repository's own commits (the commit message is the record):

- wiki: lanes, README and smoke result refreshed (wiki.py + smoke.py) (`8746b3d`)

## Releases
- **Released `2.0.0`, tag `v2.0.0`** (2026-11-01, ROAD-3452, the owner's V2) — no SDK pin; every manifest says 2.0.0; GitHub release `v2.0.0`.
