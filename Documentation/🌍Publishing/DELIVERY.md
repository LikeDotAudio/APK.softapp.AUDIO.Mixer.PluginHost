# Delivery — AUDIO.Mixer.PluginHost

How it is built, tested and shipped, and where it lands.

| Step | What happens | Automated? |
|---|---|---|
| Build | Nothing to build: `index.html` and `display.json` are served as they are. | n/a |
| Test | None in this repository. The component's tests are in `AUDIO.Sampler/test/` (`npm test` there). | no |
| Commit / push | This is its own git repo (`origin` `https://github.com/LikeDotAudio/APK.softapp.AUDIO.Mixer.PluginHost.git`), registered as a submodule of APK.audio at `PODS/POD.THIN/Softapps/AUDIO/AUDIO.Mixer.PluginHost`. `.apk.scripts/deploy_all.py` at the monorepo root pushes every submodule and bumps the pointers. | by hand (operator runs the script) |
| Site | The monorepo's `.github/workflows/ci.yml` runs `PODS/POD.THIN/WEB.Frontend-Assets/.apk.scripts/deploy.py` on every push to `main`: one FTPS session uploads the checkout, the whole `PODS/POD.THIN/Softapps` tree to `APK:Softapps/`. No build or test runs there. | yes, on push |
| Bench image | `PODS/POD.THIN/WEB.Frontend-Assets/Docker/Dockerfile` copies `PODS/POD.THIN/Softapps` into `/srv/www/Softapps` (nginx, aliased `/APK:Softapps`). `DATABASE.server.SQL` no longer carries a copy; its nginx proxies `/APK:Softapps/` to web-static (PLAN-3421.01). Rebuild with `up-stack.sh WEB.Frontend-Assets`. | no — an edit reaches a bench only when that image is rebuilt |
| Menu | `WEB.OsApi` walks the checkout into `OS/system/project-apps.json`. | when the OsApi rewalks |

**Live**: <https://apk.audio/APK%3ASoftapps/AUDIO/AUDIO.Mixer.PluginHost/index.html> (HTTP 200 on 2026-10-30). The smoke result is on the
[wiki home](../README.md).

**Not automated**: any test of this page; rebuilding the bench image; pushing the submodule.
