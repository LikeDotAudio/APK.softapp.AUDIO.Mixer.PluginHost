# 🔍 Architecture audit — AUDIO.Mixer.PluginHost (2026-10-30)

Audited against the APK.audio multi-repo architecture standard: coupling, boundaries, duplication, contracts.
← [Audits](INDEX.md) · Improvements: [🛣Roadmap/IMPROVEMENTS.md](../%F0%9F%9B%A3Roadmap/IMPROVEMENTS.md)

## Bounded context
A Launch Pad pointer, *Plugin Host & Console*: one `display.json` whose `app` is AUDIO.Sampler's page, and its wiki. No page, no code. The code for the plugin host and its generated console surfaces is kept in AUDIO.Sampler (`libControl/Effects/PluginHost/`). Re-checked 2026-10-30 after the remediation; what was delivered is in [🌍Publishing/DELIVERY.md](../%F0%9F%8C%8DPublishing/DELIVERY.md).

## Context map
| Talks to | How (topic / endpoint / file / import) | Relationship |
|---|---|---|
| OS Launch Pad (`WEB.OsApi` `walk_project()` / `place_app()`) | `display.json` read from the checkout into `OS/system/project-apps.json` | Conformist |
| AUDIO.Sampler | `display.json` `app`: the portal address `APK:Softapps/AUDIO/AUDIO.Sampler/index.html` | Conformist (the Sampler publishes that address in its own manifest) |

## Scorecard
| Category | Score (0–3) | Finding |
|---|---|---|
| Coupling & Cohesion | 3 | No code; the one reference to AUDIO.Sampler is its published portal address, not a file path. |
| Boundary Integrity | 3 | Nothing external to wrap. |
| Duplication Control | 3 | No code, page or palette copy. The second tile is a name for the one app (kept by design, PRINCIPLES). |
| Testing & Contracts | 3 | Nothing executable; the tile is checked by the walker run in ARCHITECTURE "Check it". |
| Change management | 3 | Docs describe the tree as it is; every `display.json` key is read. |
Score key: 3 meets the standard · 2 minor gaps · 1 significant gaps · 0 absent / violated.

## Findings
1. **Good — one home for the code.** Nothing here copies AUDIO.Sampler; the README says where the code is.
2. **Good — a pointer, not a dead end.** The tile opens the app that does the work, by its portal address (`display.json` `app`).
