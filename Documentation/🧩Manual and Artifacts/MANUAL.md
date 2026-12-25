# Plugin Host & Console — user manual

## Purpose
This tile opens the plugin host of AUDIO.Sampler and the console surfaces it generates. The repository holds only the tile. The program is in AUDIO.Sampler.

## Before you start
- Use a browser with Web Audio.
- Get the APK.audio portal or the published site that serves AUDIO.Sampler.
- Web MIDI permission is optional. The pads play by click and touch without it.

## Install and start
You install nothing for this tile. The Launch Pad reads `display.json` and shows the tile.

To open the view without the Launch Pad, open this address on the portal:

```
/APK:Softapps/AUDIO/AUDIO.Sampler/index.html#/plugins
```

## How to operate
1. Click the tile `Plugin Host & Console` on the Launch Pad.
2. Wait for the mixer and the pads to show.
3. Click an effect button on a channel strip.
4. Set the controls on the faceplate.
5. Click `Close` to remove the faceplate.

## The screen
![Plugin Host & Console: the page that this tile opens (AUDIO.Sampler at #/plugins)](../%F0%9F%93%B8Shots/AUDIO.Mixer.PluginHost-plugins.png)

- The deep link `#/plugins` raises the `PADS` tab and then the `MIXER` tab.
- You see the channel strips and the pads together.
- The effect buttons on a strip open the faceplates of the plugins.

## Troubleshooting
| Problem | Cause | Action |
|---|---|---|
| A message says the browser blocked MIDI | Web MIDI permission is not given | Allow MIDI and click `Retry`, or click `Dismiss` |
| The Sampler opens but the view does not change | The browser holds an old bundle, or the hash has a wrong name | Reload the page and check the hash `#/plugins` |
| The tile is not on the Launch Pad | The application list is old | Run `build_os_manifests.py` |
| No sound | The browser has not started audio | Click in the page once |

## Limits
- This repository has no page, no program and no settings of its own.
- The tile works only where the server also serves AUDIO.Sampler.
- The screenshot shows the demo kit with no broker connected.
