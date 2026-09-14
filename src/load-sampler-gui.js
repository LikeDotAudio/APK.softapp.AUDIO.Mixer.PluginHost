// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The Sampler's FACEPLATES, loaded into the shell.

   `load-sampler-dsp.js` brought the engines over and said why: there is one
   compressor, and a copy is a fork. It stopped at the audio layer — "no React,
   no hooks" — so the panel over those engines was still the shell's own, a grid
   of generated sliders. Correct in every value and wrong about every one of
   these boxes: the reverb is a VARC 444 with an LED display, a keypad and six
   travel faders, and the desk drew it as twelve `<input type=range>`.

   The graphics exist. They are one directory over, beside the engines they
   belong to, and they are the same homage-to-the-hardware faceplates the
   Sampler shows. This file brings them across on the same terms — LOADED, not
   copied, so a knob added upstream is on the desk the moment it is added.

   WHY A SECOND BUNDLE AND NOT `dist/app.js`. The full bundle carries the
   ENGINES as well, and re-running them in a window whose desk is already
   passing audio is not a no-op: every plugin re-registers from scratch, every
   unit array is re-sized against a pad count this window had deliberately
   widened (`OS.widenPadsForTheDesk`), and the desk's units — which live ABOVE
   that pad count — are gone. So the Sampler builds a second bundle,
   `dist/gui.js`, holding only what the engines do not already provide:
   `sources.gui.json` names those files and `build.mjs` compiles them with the
   same per-file scope wrapper. It is a SUBSEQUENCE of `sources.json`, which
   `check_mixer_dsp.mjs` asserts, so the two bundles cannot drift apart.

   WHAT THE FACEPLATES OWE THE SHELL. React and ReactDOM on `window`, from the
   Sampler's own vendored UMD builds — the same two files `mount-midi.js`
   already loads for the Pads and the Sequencer, so a shell that has opened
   either of them has them already.

   WHAT THEY DO NOT GET. `window.oaFxBypassed` — the Sampler's "armed for a
   take" flag, which lives in `oaFxBus.js` along with its whole sample store and
   MQTT bridge. `useOaFxBypass` guards the read (`window.oaFxBypassed ? … :
   false`), so its absence reads as "not bypassed", which is the truth here: the
   desk has its own mutes and nothing on it is armed for somebody else's take.
   This is the same line `load-sampler-dsp.js` drew around `oaEqBridge.js`, and
   for the same reason.

   DRUMSYNTH IS NOT HERE. `DrumSynthEditor` auditions a voice through
   `oaTriggerDrum`, which is the Sampler's sample store — the one thing the DSP
   loader most deliberately left behind. Its panel stays the generated grid
   until the shell has a store of its own to audition through. */

/* Which faceplate draws which engine, and what that component calls its unit.

   The prop names are NOT uniform and must not be normalised here: `u` on the
   boxes there is one of (the two reverb machines, the four tape heads, the one
   chorus), `idx` on the ones built per channel. That is the Sampler's own
   distinction between a machine you patch to and an insert you own, and
   `Mixer.jsx` passes them exactly this way. A wrapper that made them all `idx`
   would be a second opinion about which is which.

   `props` is given the unit index and the name of the thing the panel was
   opened over. A plugin absent from this table has no faceplate of its own and
   falls back to the generated grid — see `OS.mountFxPanel`. */
OS.SAMPLER_GUI_EDITORS = {
    comp:   { component: 'CompressorEditor', props: (idx, name) => ({ idx, name }) },
    drive:  { component: 'DriveEditor',      props: (idx, name) => ({ idx, name }) },
    gate:   { component: 'GateEditor',       props: (idx, name) => ({ idx, name }) },
    eq:     { component: 'EqEditor',         props: (idx, name) => ({ idx, name }) },
    reverb: { component: 'VarcRemote',       props: (idx) => ({ u: idx }) },
    delay:  { component: 'TapeDelayEditor',  props: (idx) => ({ u: idx, bpm: OS.fxPanelBpm() }) },
    chorus: { component: 'ChorusEditor',     props: (idx) => ({ u: idx }) },
    /* One machine on the whole desk, so it takes no unit at all. */
    buss:   { component: 'BussCompEditor',   props: () => ({}) },
};

/* The tape delay prints its times in bars as well as milliseconds, so it wants
   a tempo. It gets the shell's — `OS.midiPattern().bpm`, the one the sequencer
   and the Heartbeat already run on — rather than a number this panel keeps for
   itself, because a delay synced to a tempo nothing else is playing at is a
   delay that is out of time and says it is in. */
OS.fxPanelBpm = function () {
    const pattern = typeof OS.midiPattern === 'function' ? OS.midiPattern() : null;
    const bpm = pattern ? Number(pattern.bpm) : NaN;
    return bpm > 0 ? bpm : 120;
};

/* Vendored beside the Sampler, and vendored on purpose: the shell has no
   network in a snapshot and no bundler anywhere. Loaded only if this window has
   not already got them. */
OS.SAMPLER_GUI_VENDOR = [
    'vendor/react.production.min.js',
    'vendor/react-dom.production.min.js',
];

OS.SAMPLER_GUI_BUNDLE = 'dist/gui.js';

OS.samplerGuiLoading = null;

/* A plain <script>, unlike the DSP's per-file `new Function`. The bundle has
   already had the scope wrapper applied to every file inside it by `build.mjs`,
   which is the whole reason the collision that loader works around cannot
   happen here. */
const loadGuiScript = function (url) {
    return new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = url;
        el.onload = () => resolve(url);
        el.onerror = () => reject(new Error(url + ' — did not load'));
        document.head.appendChild(el);
    });
};

/**
 * Load the faceplates into this window, once.
 *
 * Resolves to a report — which editors answered and which did not — rather than
 * to nothing, for the reason `OS.loadSamplerDsp` gives: "the panel is empty" and
 * "the file 404d" are the same picture, and only one of them is a bug here.
 */
OS.loadSamplerGui = function () {
    if (OS.samplerGuiLoading) return OS.samplerGuiLoading;

    OS.samplerGuiLoading = (async () => {
        /* The whole Sampler is already in this window — the Pads or the
           Sequencer were opened first, and `OS.ensureSamplerAppLoaded` brought
           `dist/app.js` with every editor in it. Loading gui.js on top would
           reassign the same components to themselves. */
        if (!window.OA_BUILD_STAMP) {
            for (const rel of OS.SAMPLER_GUI_VENDOR) {
                if (rel.includes('react-dom') ? window.ReactDOM : window.React) continue;
                await loadGuiScript(OS.samplerDspUrl(rel));
            }
            await loadGuiScript(OS.samplerDspUrl(OS.SAMPLER_GUI_BUNDLE));
        }

        const missing = Object.keys(OS.SAMPLER_GUI_EDITORS).filter(
            id => typeof window[OS.SAMPLER_GUI_EDITORS[id].component] !== 'function');
        if (missing.length) {
            console.warn('[APK:OS] the Sampler faceplates loaded without:', missing.join(', '));
        }
        return { loaded: Object.keys(OS.SAMPLER_GUI_EDITORS).length - missing.length, missing };
    })().catch(err => {
        /* Cleared so the next panel opened tries again, rather than the window
           holding a rejected promise and drawing the generated grid for ever
           over a bundle that was simply not built yet. */
        OS.samplerGuiLoading = null;
        console.warn('[APK:OS] the Sampler faceplates did not load:', err.message);
        return { loaded: 0, missing: Object.keys(OS.SAMPLER_GUI_EDITORS), error: err.message };
    });

    return OS.samplerGuiLoading;
};

/**
 * The React component for one plugin's real faceplate, or null.
 *
 * Synchronous and cheap, so `OS.mountFxPanel` can stay synchronous: the callers
 * await `OS.loadSamplerGui()` before they mount, and by the time they do this
 * answers either with the faceplate or with the honest null that draws the grid.
 */
OS.samplerGuiEditor = function (id) {
    const entry = OS.SAMPLER_GUI_EDITORS[id];
    if (!entry) return null;
    const component = window[entry.component];
    return typeof component === 'function' ? entry : null;
};
