# Contracts — AUDIO.Mixer.PluginHost

This repository keeps one file that a program reads: `display.json`.

## `display.json`
| Key | Value | Kept at | Read by |
|---|---|---|---|
| `name` | `Plugin Host & Console` | `display.json:2` | the application list |
| `icon` | `🖥️` | `display.json:3` | the tile |
| `group` / `subGroup` | `Pipeline` / `01 · Event` | `display.json:4` | placement of the tile |
| `description` | text of the tile | `display.json:6` | the tile |
| `app` | `APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins` | `display.json:7` | `PODS/POD.THIN/WEB.OsApi/SRC/osapi/apps.py:118` and `PODS/POD.THIN/WEB.OsApi/SRC/osapi/apps.py:113` |

## The address this tile depends on
| Contract | Kept at |
|---|---|
| Deep link `#/plugins` is in `OA_DEEP_LINKS` | `AUDIO.Sampler/libControl/App/oaDeepLink.js:34` |
| `oaParseDeepLink(hash)` reads the view name | `AUDIO.Sampler/libControl/App/oaDeepLink.js:47` |
| `oaApplyDeepLink(hash)` raises the view | `AUDIO.Sampler/libControl/App/oaDeepLink.js:55` |

A renamed deep link key breaks this tile. The test `AUDIO.Sampler/test/deeplink.test.mjs` guards the list.

This repository has no topics, routes, ports, environment variables or exported functions.
