// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The Sampler's DSP, loaded into the shell.

   The Mixer's effect panels used to be drawings. Four sliders labelled
   Gain/Drive, Tone/Warmth, Cutoff/Freq and Output Level, with no handler on any
   of them — a compressor that was not a compressor, on a desk whose faders are
   real. The DSP it was pretending to be already exists, one directory over, in
   `APK:Softapps/SAMPLE and PLAY/libControl/Effects/`: a FET limiter with a
   worklet behind it, four distortion shapes baked into a WaveShaper, two
   reverbs, four tape heads, a gate, an EQ and five drum engines.

   So the panels are not rebuilt here. The engines are LOADED here, and the
   panel is generated from what they declare about themselves.

   WHY LOADED AND NOT COPIED. A copy is a fork, and this repository has a gate
   about that (`check.sh skills`, and the eleven documents that were corrected
   on one side and not the other). There is one compressor. If its attack curve
   changes, the desk's compressor changes with it, because it is the same file.

   HOW. Plain `<script>` tags, in the order `sources.json` gives — every one of
   these files is a script that hangs functions off `window`, not an ES module,
   which is the only reason this is four lines instead of a build step. The
   subset is the audio layer and nothing above it: no React, no hooks, no pads,
   no sequencer. `sources.json` indices 7–32 minus the two `.jsx`/hook files.

   WHAT THE SHELL OWES THEM. Two globals, and they are the whole handshake:

     OA_PAD_MAX     how many units each per-channel effect keeps. Set BEFORE the
                    effect files load, because each one sizes its array in an
                    IIFE at load time. See `mixer-inserts.js` for the band.
     OA_AUDIO_CTX   the context to build nodes on. The shell already has one,
                    behind `OS.midiEngine()`, and a second would be a second
                    output device. Set after load, before any node is built.

   WHAT THEY DO NOT GET. `oaBuildDrumKit`, `oaPrecachePad`, `oaRehydrateKit`,
   `OA_DRUM_SAMPLES`, `OA_LIVE_VOICES`, `oaBusSubscribe` — the sampler's own
   sample store and its MQTT bridge. Every reference to them is guarded
   (`if (window.oaBuildDrumKit)`) or sits on a path the desk does not walk, and
   the desk has its own bus. If one of those guards is ever dropped upstream,
   this is the file that finds out, so the loader reports what registered rather
   than assuming. */

OS.SAMPLER_DSP_ROOT = 'APK:Softapps/SAMPLE and PLAY';

/* In `sources.json` order, which is a dependency order and not an alphabet:
   presets before the engine that reads them, `oaPlugin.js` before every engine
   that registers itself with it, `oaPadGrid.js` before anything sized by a pad
   count. Named one by one rather than sliced out of `sources.json` at runtime:
   a slice would silently follow an upstream reorder into loading the sequencer,
   and a missing path here is a hard failure that says which file went. */
OS.SAMPLER_DSP_SOURCES = [
    'libControl/SoundSynth/oaAudioRate.js',
    'libControl/SoundSynth/oaResident.js',
    'libControl/SoundSynth/oaPadGrid.js',
    'libControl/Effects/PluginHost/oaPlugin.js',
    'libControl/Effects/DrumSynth/oaDrumSynthEngines.js',
    'libControl/Effects/DrumSynth/oaDrumSynthPresets.js',
    'libControl/Effects/DrumSynth/oaDrumSynthPatches.js',
    'libControl/Effects/Reverb/oaReverbPrograms.js',
    'libControl/Effects/Reverb/oaReverb.js',
    'libControl/Effects/Chorus/oaChorusModes.js',
    'libControl/Effects/Chorus/oaChorus.js',
    'libControl/Effects/TapeDelay/oaTapeDelayPresets.js',
    'libControl/Effects/TapeDelay/oaTapeDelay.js',
    'libControl/Effects/Drive/oaDrivePresets.js',
    'libControl/Effects/Drive/oaDrive.js',
    'libControl/Effects/Gate/oaGatePresets.js',
    'libControl/Effects/Gate/oaGate.js',
    'libControl/Effects/Equalizer/oaEq.js',
    'libControl/Effects/Compressor/oaCompressorPresets.js',
    'libControl/Effects/Compressor/oaCompressor.js',
    'libControl/Effects/BussCompressor/oaBussCompPresets.js',
    'libControl/Effects/BussCompressor/oaBussComp.js',
];

/* Every plugin the load is expected to end with. Checked rather than assumed:
   a script that 404s does not throw, it just never runs, and an effect that
   quietly did not register would show up as a panel with no knobs on it — which
   reads as a broken panel rather than as a missing file. */
OS.SAMPLER_DSP_PLUGINS = ['comp', 'drive', 'gate', 'eq', 'reverb', 'delay',
                          'chorus', 'drumsynth', 'buss'];

/* `oaEqBridge.js` is deliberately NOT in the list above. It subscribes the EQ to
   the sampler's own MQTT bus through `oaBusSubscribe`, which the shell does not
   define — and the shell has its own bus. The EQ engine itself loads; only the
   bridge to somebody else's bus is left out. */

/* Where the Sampler is, from the WEB PORTAL — which is what the shell is a
   folder inside, and is one level short of the checkout. `APK:Softapps` moved
   under `APK:PODS/APK:audio:WebPortal/` when the tree was split (PLAN-345.01)
   and this prefix is that move; without it every path below is one directory
   too shallow. The portal is `APK:web:Frontend-Assets` since it became its own
   repository in the pod root (2026-09-17). */
OS.SAMPLER_DSP_PORTAL = 'APK:PODS/POD:APK_THIN/APK:web:Frontend-Assets/SRC';

/* Where a repository path resolves from, which is not the same question in the
   two places the shell runs, and the two ANSWERS ARE NOT THE SAME DEPTH.

   Served by `server.py`, `/repo/` is the checkout, so the path is the full one —
   portal folder and all. In a snapshot there is no server and the shell is a
   page inside the tree, so it climbs out with `../` and lands in the portal
   already; adding the portal again there would ask for it twice.

   That difference is the whole reason this is a function and not a string.
   `read-gantt-project.js` writes the same fork by hand and took the other
   working spelling on 2026-09-05 (PLAN-348.01): `/APK:…` at the web root, which
   REPO_URL_PREFIXES answers portal-first, so it needs no portal constant at the
   call site. Both are correct; neither arm may carry the prefix twice. */
OS.samplerDspUrl = function (rel) {
    const rooted = OS.SAMPLER_DSP_ROOT + '/' + rel;
    const quote = (p) => p.split('/').map(encodeURIComponent).join('/');
    return OS.serverMode === false
        ? '../' + quote(rooted)
        : '/repo/' + quote(OS.SAMPLER_DSP_PORTAL + '/' + rooted);
};

OS.samplerDspLoading = null;

/* One at a time, in order, EACH IN ITS OWN SCOPE.

   In order because these attach to a global and each one expects the last to
   have finished — the same reason `loadJsInOrder` in the shell's own index.html
   gives at length.

   In its own scope because they are not written to be separate script tags, and
   this is the trap. `build.mjs` wraps every source in `(function(){ … })()` and
   its comment says why: several of them declare the same top-level helper name,
   `workletEngine` above all, and cross-file sharing is through `window.*` only.
   Classic script tags do NOT give a file its own scope — top-level `const` and
   `let` land in one shared lexical environment for the whole page — so loading
   these as plain tags throws `Identifier 'workletEngine' has already been
   declared` on the second one that has it, and the compressor, the gate and the
   buss compressor simply never register. Nothing reports it: the shell sees six
   of nine plugins and a panel with no knobs on it.

   `new Function` is the wrapper the bundler applies, applied at load time
   instead of at build time. `sourceURL` keeps the file's real name in the
   debugger, which is most of what a script tag was giving us. */
const loadOneScript = async function (url, rel) {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(url + ' — HTTP ' + response.status);
    const source = await response.text();
    /* Indirect, so `new Function`'s body is compiled in the global scope rather
       than closing over anything in this file. */
    new Function(source + '\n//# sourceURL=' + rel)();
    return url;
};

/**
 * Loads the Sampler's audio layer into this window, once.
 *
 * Resolves to a report — what registered, what did not — rather than to nothing,
 * because "the panel is empty" and "the file 404d" are the same picture and only
 * one of them is a bug in this shell.
 */
OS.loadSamplerDsp = function () {
    if (OS.samplerDspLoading) return OS.samplerDspLoading;

    OS.samplerDspLoading = (async () => {
        for (const rel of OS.SAMPLER_DSP_SOURCES) {
            await loadOneScript(OS.samplerDspUrl(rel), rel);

            /* The pad count has to be right BEFORE the first effect sizes its
               array against it, and `oaPadGrid.js` is the file that publishes
               it. Widened here, in the one window where the desk and the pads
               would otherwise be the same twenty-five units — see
               `OS.MIXER_DSP_BASE`. */
            if (rel.endsWith('oaPadGrid.js')) OS.widenPadsForTheDesk();
        }

        const missing = OS.SAMPLER_DSP_PLUGINS.filter(
            id => !(window.oaPlugin && window.oaPlugin(id)));
        if (missing.length) {
            console.warn('[APK:OS] the Sampler DSP loaded without:', missing.join(', '));
        }
        return { loaded: OS.SAMPLER_DSP_SOURCES.length, missing };
    })().catch(err => {
        /* Cleared so a bench that was started before the Sampler existed on disk
           can retry after a `git pull`, rather than holding a rejected promise
           for the life of the session. */
        OS.samplerDspLoading = null;
        console.warn('[APK:OS] the Sampler DSP did not load:', err.message);
        return { loaded: 0, missing: OS.SAMPLER_DSP_PLUGINS.slice(), error: err.message };
    });

    return OS.samplerDspLoading;
};

/** Is the DSP in this window and answering? Cheap, synchronous, no promise. */
OS.samplerDspReady = function () {
    return typeof window.oaPlugin === 'function' && !!window.oaPlugin('comp');
};
