# Architecture — AUDIO.Mixer.PluginHost

How to use this entry, and how it works.

## Using it
* **Open it**: the Launch Pad tile *Plugin Host & Console*. It opens AUDIO.Sampler at its deep link `APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins`, on that view.
* **To change the tile**: edit `display.json`, then regenerate the snapshot
  (`python3 PODS/POD.THIN/WEB.OsApi/SRC/build_os_manifests.py`).
* **To change the plugin host and its generated console surfaces**: work in AUDIO.Sampler (`libControl/Effects/PluginHost/`) and run its `./build.sh`.

## What is in this repository

| File | What it is | Read by |
|---|---|---|
| `display.json` | `name`, `icon`, `group`, `subGroup`, `description`, and `app` — the Sampler's page as a portal path plus the deep link `#/plugins` | `walk_project()` → `place_app()` in `PODS/POD.THIN/WEB.OsApi/SRC/osapi/apps.py` |
| `README.md` | The front door | people |
| `Documentation/` | This wiki | — |

There is no page. `walk_project()` finds no `index.html`, takes the folder's own `display.json` as declared, and ends the
chain there as a `folder` tile; `place_app()` copies the portal-path `app` onto it, and
`OS.mountProjectApp` frames `OS.projectAppUrl(app)` — the Sampler page — instead of showing a folder.
Every key in `display.json` is one the walker reads; the inert `id`, `kind`, `class`, `autostart`, `entry`, `tech` and
`topic` keys were dropped on 2026-10-30.

## Check it
Run the walker over the tree and look at this tile (from the monorepo root):

```sh
python3 - <<'EOF'
import importlib.util, sys
p = 'PODS/POD.THIN/WEB.OsApi/SRC/server.py'; sys.path.insert(0, 'PODS/POD.THIN/WEB.OsApi/SRC')
s = importlib.util.spec_from_file_location('s', p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
def walk(n):
    if n.get('path', '').endswith('/AUDIO.Mixer.PluginHost'): print(n)
    for c in n.get('children', []): walk(c)
for root in m.project_apps()['roots']: walk(root)
EOF
```

It must print one node with `"tech": "folder"` and `"app": "APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins"`, and
`PODS/POD.THIN/Softapps/AUDIO/AUDIO.Sampler/index.html` must exist.

## History that explains the shape
* PLAN-3324.01 (2026-09-26) removed the `src/` copies of Sampler components that once sat here: a copy nothing loads drifts.
* 2026-10-30 (architecture audit): the placeholder `index.html` went — it was a dead end with its own palette copy and a
  sibling-path link. It is at commit `8578c57`.

## Flow
1. The walker reads `display.json` and finds no `index.html` (`PODS/POD.THIN/WEB.OsApi/SRC/osapi/apps.py:270`).
2. `place_app()` copies the portal address `app` onto the tile.
3. The Launch Pad frames the Sampler page.
4. `oaApplyDeepLink` reads the hash and raises the view (`AUDIO.Sampler/libControl/App/oaDeepLink.js:55`).
