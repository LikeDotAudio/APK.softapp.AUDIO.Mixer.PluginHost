// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* Where the Sampler's DSP is soldered into the desk.

   `load-sampler-dsp.js` brings the engines into the window. This wires them to
   the strips, and it is the only file that knows both sides.

   THE SIGNAL PATH, per deliverable strip:

       voice ─▶ fader ─▶ [ DRIVE ] ─▶ [ EQ ] ─▶ J1 ─▶ [ GATE ] ─▶ J2 ─▶ [ COMP ] ─▶ out ─▶ VCA
                           │                                                          │
                           └──────────────── sends ───────────────────────────────────┤
                                                                                      ▼
                                                              reverb A/B · delay 1-4 ─▶ master bus

   GATE BEFORE COMPRESSOR, and that order is the router's business rather than
   either unit's — the same order and the same reason `oaFxBus.js` gives on the
   Sampler's own desk: a compressor in front of a gate spends its time lifting
   the noise floor the gate was about to remove, and then the gate is chasing a
   threshold that moves with the programme. Drive and EQ go in front of both,
   because they change what the dynamics are being asked to measure.

   WHY J1 AND J2 EXIST. Two gains at unity that do nothing to the sound. The
   gate and the compressor are ONE STRIP PER CHANNEL, shared across everything
   on it, and both state the same contract: the destination is fixed when the
   strip is built and later calls hand back the strip that exists. That is right
   for them and awkward here, because the desk rebuilds the pedal and the EQ
   whenever a knob moves — so if the gate had been pointed straight at whatever
   was downstream on the day it was built, switching the compressor on later
   would leave the gate wired past it for the life of the context. A junction
   the DESK owns is a destination that can never go stale: the engines point at
   J2 and `out` for ever, and the desk moves the one connection out of each
   junction. Nothing is torn out of a running graph to do it.

   THE UNITS ARE NOT THE PADS. Every per-channel effect keeps one unit per pad
   and the Sampler has twenty-five. The desk has strips, which are deliverables,
   and they are not pads — so `load-sampler-dsp.js` widens `OA_PAD_MAX` in THIS
   window before the effects size their arrays, and the desk takes a band above
   the Sampler's own. Strip 'frontend-the-frames' is unit 27; pad 3 is still
   pad 3. The two share one localStorage blob, which is one origin's store and
   round-trips safely — the Sampler reads the first twenty-five units and
   ignores the rest.

   The allocation is remembered in the strip's own settings, so a compressor set
   up on a strip is still on that strip after a reload. A deliverable RENAMED
   upstairs in the GANTT gets a new id and therefore a new unit, and loses its
   DSP the same way it loses its fader position — `mixer-desk.js` says why that
   is the accepted cost of ids being slugs. */

/* How many units the desk reserves above the Sampler's pads. Fixed rather than
   sized to the plan: a band that grew with the number of deliverables would
   renumber every strip above the one that was added, and every one of them
   would come back with somebody else's compressor on it.

   Thirty-two while only deliverables could hold a chain — thirteen of them,
   four VCAs and a master. The SOURCE strips take units now that the inserts
   actually reach them, which is nineteen more claimants against a band with
   fourteen left in it; a full band does not fail loudly, it hands back null and
   the strip quietly has no effects. Sixty-four is the same doubling applied to
   the count that is really in front of it. Raising this number is safe and
   lowering it is not: a saved unit above the ceiling is still read back. */
OS.MIXER_DSP_UNITS = 64;

/* The first unit index the desk owns — the Sampler's pad count, read off
   `oaPadGrid.js` at load rather than restated. Null until the DSP has loaded,
   which is also the answer to "is there any DSP here yet". */
OS.MIXER_DSP_BASE = null;

OS.widenPadsForTheDesk = function () {
    if (OS.MIXER_DSP_BASE !== null) return OS.MIXER_DSP_BASE;
    OS.MIXER_DSP_BASE = Number(window.OA_PAD_MAX) || 0;
    window.OA_PAD_MAX = OS.MIXER_DSP_BASE + OS.MIXER_DSP_UNITS;
    return OS.MIXER_DSP_BASE;
};

/* This strip's unit, allocated once and kept.

   First come, first served out of the band, and written into the strip's
   settings where `saveMixerBook` will keep it. Not derived from the strip's
   position in `mixerChannels`: that order is the GANTT's, and a deliverable
   inserted above another would shift every unit below it — which is the
   renumbering the fixed band exists to prevent, done by the back door. */
OS.mixerDspUnit = function (id) {
    if (OS.MIXER_DSP_BASE === null) return null;

    const set = OS.mixerSettings(id);
    if (typeof set.dsp === 'number') return set.dsp;

    const taken = new Set();
    Object.keys(OS.mixerState).forEach(other => {
        const n = OS.mixerState[other].dsp;
        if (typeof n === 'number') taken.add(n);
    });

    for (let i = 0; i < OS.MIXER_DSP_UNITS; i++) {
        const unit = OS.MIXER_DSP_BASE + i;
        if (taken.has(unit)) continue;
        set.dsp = unit;
        OS.saveMixerBook();
        return unit;
    }

    /* The band is full — more strips than it was sized for. Null rather than
       wrapping onto somebody else's unit: a strip with no DSP is a strip whose
       panel says so, and two strips sharing a compressor is a fault nobody
       would ever look for. */
    console.warn('[APK:OS] no DSP unit left for', id,
                 '— raise OS.MIXER_DSP_UNITS');
    return null;
};

/* ------------------------------------------------------------- the context */

/* The engines build on `window.OA_AUDIO_CTX` and the shell builds on
   `OS.midiEngine().ctx`. They have to be the same object or the DSP is running
   on a second output device, out of time with the desk and mixed by nobody.
   Set here, once, at the moment the first node is wanted — not at load, because
   the shell does not build a context until something has been clicked and a
   context built before that opens suspended and stays there. */
OS.mixerDspRig = function () {
    if (!OS.samplerDspReady()) return null;

    const rig = OS.midiEngine();
    if (!rig) return null;

    if (window.OA_AUDIO_CTX !== rig.ctx) {
        window.OA_AUDIO_CTX = rig.ctx;
        /* The Sampler's whole mix — every channel compressor and every effect
           return — sums into its buss compressor, whose output would otherwise
           go straight to the speakers. Pointed at the shell's master instead,
           so the tray's mute, the shell's volume and the limiter ride it. Two
           mixes arriving at the destination past each other is how you get a
           desk whose master fader does not move half of what you can hear. */
        if (window.oaMasterWarm) window.oaMasterWarm(rig.ctx, rig.master);
    }
    return rig;
};

/* ------------------------------------------------------------- the inserts */

/* The four per-strip units, downstream first — which is the order they have to
   be built in, because each one is told where it goes and its destination has
   to exist before it does.

   `port` returns the node to play INTO, or null for a unit that is switched
   off, in which case the signal carries on to `dest` exactly as it did before.
   That null is the contract all four state in the same words, and it is what
   makes an unused effect cost nothing at all rather than a gain node at unity.

   `rebuilt` marks the two that are made afresh when a knob moves — the pedal
   bakes its curve into a WaveShaper and the EQ its coefficients into biquads,
   so both are cheaper to rebuild than to retune. The gate and the compressor
   push new settings into a running node instead, and are built once. */
OS.MIXER_INSERTS = [
    { id: 'drive', label: 'Drive',      rebuilt: true,
      port: (ctx, unit, dest, chain) => window.oaDriveNode(ctx, unit, dest, chain) },
    { id: 'eq',    label: 'Equalizer',  rebuilt: true,
      port: (ctx, unit, dest, chain) => window.oaEqNode(ctx, unit, dest, chain) },
    { id: 'gate',  label: 'Gate',       rebuilt: false, junction: 'j2',
      port: (ctx, unit, dest) => window.oaGateInput(ctx, unit, dest) },
    { id: 'comp',  label: 'Compressor', rebuilt: false, junction: 'out',
      port: (ctx, unit, dest) => window.oaCompInput(ctx, unit, dest) },
];

/* One connection out of a junction, moved. `disconnect(target)` names the edge
   rather than clearing the node, so the meter and the sends hanging off the
   same junction are not taken down with it. */
const repoint = function (from, was, now) {
    if (was === now) return now;
    if (was) { try { from.disconnect(was); } catch (err) { /* already gone */ } }
    from.connect(now);
    return now;
};

/**
 * Build — or rebuild — one strip's insert chain.
 *
 * Idempotent and cheap to call again: the two persistent units are handed back
 * rather than remade, and only the pedal and the EQ actually cost anything. Run
 * on every settings change from any of the four, which is why it has to be.
 */
/* ------------------------------------------------- which strip, on which desk

   Two desks make strips in this shell, and both of them carry inserts now.

   The Mixer's own strips are DELIVERABLES — one per thing the plan ships — and
   they live in `OS.mixerStrips`. The SOURCE strips drawn beside them are the
   shell's own voices, they belong to `Midi/console/midi-console.js`, they live
   on the rig, and their ids arrive here carrying the `src_` prefix the renderer
   puts on them (see `render-mixer-strips.js`).

   Every id used to be looked up in `OS.mixerStrips`, and a `src_` one found
   nothing there — so `OS.mixerStrip` MADE one: a fader and an out that no
   source ever played through, and the whole chain was built on it. The buttons
   lit, the engines allocated their units, the panels opened, and every voice on
   the desk went past untouched. The prefix is the entire difference between the
   two cases; the shapes agree on the three fields below this line needs.

   Null for a channel that declares `noInserts`. The announcer is one: a browser
   `speechSynthesis` voice never enters an AudioContext, so a chain built for it
   would be the same lie in a new place. Its strip keeps level and mute, which
   is the whole of what the platform gives. */
OS.mixerInsertStrip = function (id) {
    if (typeof id === 'string' && id.indexOf('src_') === 0) {
        const channel = id.slice(4);
        const declared = (OS.MIDI_CHANNELS || []).find(ch => ch.id === channel);
        if (declared && declared.noInserts) return null;
        return OS.midiStrip ? OS.midiStrip(channel) : null;
    }
    return OS.mixerStrip(id);
};

OS.mixerBuildInserts = function (id) {
    const rig = OS.mixerDspRig();
    if (!rig) return null;

    const strip = OS.mixerInsertStrip(id);
    if (!strip || !strip.out) return null;

    const unit = OS.mixerDspUnit(id);
    if (unit === null) return null;

    const ctx = rig.ctx;
    const dsp = strip.dsp || (strip.dsp = { j1: null, j2: null, chain: [], head: null,
                                            fromJ1: null, fromJ2: null });

    if (!dsp.j1) {
        dsp.j1 = ctx.createGain();
        dsp.j2 = ctx.createGain();
    }

    /* The pedal and the EQ from the previous pass, released before their
       replacements are made. A WaveShaper at 4x oversampling carries its own
       buffers, so a chain rebuilt on every knob move and never disconnected is
       a real leak and not a tidiness point. */
    if (window.oaDisconnectAll) window.oaDisconnectAll(dsp.chain);
    dsp.chain = [];

    /* Downstream first. `out` is the desk's own node and never moves, so the
       compressor's fixed destination is correct for the life of the context;
       the same is true of the gate against J2. */
    const compIn = window.oaCompInput ? window.oaCompInput(ctx, unit, strip.out) : null;
    dsp.fromJ2 = repoint(dsp.j2, dsp.fromJ2, compIn || strip.out);

    const gateIn = window.oaGateInput ? window.oaGateInput(ctx, unit, dsp.j2) : null;
    dsp.fromJ1 = repoint(dsp.j1, dsp.fromJ1, gateIn || dsp.j2);

    const eqIn = window.oaEqNode ? window.oaEqNode(ctx, unit, dsp.j1, dsp.chain) : null;
    const driveIn = window.oaDriveNode
        ? window.oaDriveNode(ctx, unit, eqIn || dsp.j1, dsp.chain) : null;

    /* And the fader onto the front of whatever that came to. The meter hangs
       off the fader too and is named nowhere here, which is the whole reason
       the edge is disconnected by name. */
    const head = driveIn || eqIn || dsp.j1;
    if (dsp.head !== head) {
        if (dsp.head) { try { strip.fader.disconnect(dsp.head); } catch (err) { /* gone */ } }
        strip.fader.connect(head);
        dsp.head = head;
    }

    /* The fader's direct line to `out` is what carries a strip with no DSP on
       it at all, and it has to go the moment there is a chain — or the signal
       arrives twice, once processed and once not, which sounds like a phasing
       fault rather than like a wiring mistake. */
    if (strip.passthru) {
        try { strip.fader.disconnect(strip.out); } catch (err) { /* gone */ }
        strip.passthru = false;
    }

    return dsp;
};

/* ----------------------------------------------------------------- the sends */

/* The six aux busses the desk draws — RV A, RV B, DLY 1-4 — are the Sampler's
   own two reverbs and four tape delays, in its own order. Not a parallel list:
   the desk's FX return strips were NAMED after these units before any of this
   was wired, and this is the table that admits it. */
OS.MIXER_FX_UNITS = {
    rv_a:  { kind: 'reverb', unit: 0 },
    rv_b:  { kind: 'reverb', unit: 1 },
    dly_1: { kind: 'delay',  unit: 0 },
    dly_2: { kind: 'delay',  unit: 1 },
    dly_3: { kind: 'delay',  unit: 2 },
    dly_4: { kind: 'delay',  unit: 3 },
};

/* Which aux each send knob feeds. The knob labels are the desk's; the units are
   the engines'. */
OS.MIXER_SEND_KEYS = {
    RA: 'rv_a', RB: 'rv_b', D1: 'dly_1', D2: 'dly_2', D3: 'dly_3', D4: 'dly_4',
};

/**
 * Set one strip's send to one aux, 0..1 — on the ENGINE, which is the only
 * place a send level is kept.
 *
 * The desk used to keep its own `OS.mixerChannelSends` and write the number
 * into it, and nothing read it. Two copies of a send level, one of them audible,
 * is the failure this repository keeps finding; there is one now, and it is the
 * engine's.
 */
OS.mixerSetSend = function (id, key, value) {
    const fx = OS.MIXER_FX_UNITS[OS.MIXER_SEND_KEYS[key]];
    if (!fx || !OS.mixerDspRig()) return false;

    const unit = OS.mixerDspUnit(id);
    if (unit === null) return false;

    const amount = Math.max(0, Math.min(1, Number(value) || 0));
    if (fx.kind === 'reverb') window.oaSetReverbSend(fx.unit, unit, amount);
    else window.oaSetDelaySend(fx.unit, unit, amount);

    OS.mixerWireSends(id);
    /* Said out loud, after the local change and never instead of it — the rule
       Mixer/desk/mixer-bus.js states for every other move on this desk.

       IN PERCENT, and this is the one leaf on the desk that is not a position.
       A send is a proportion of the channel and the console's knob is scaled
       0..100 with the number printed in the middle of it; a fader is a position
       on a taper, which is why `Level` is 0..1 and this is not. Two quantities,
       two units, one spelling each. */
    OS.mixerPublishDesk(`Strip/${id}/Send/${key}`, (amount * 100).toFixed(1), true);
    return true;
};

/* The two flags either side of the knob — the console's ON and PR/PO buttons.

   Neither is engine state: the engine knows how much of the channel goes to the
   reverb and nothing else. `on` is the tap's gain being held at zero without
   the knob moving, so switching a send back on brings it back where it was.
   `pre` is which node the tap is taken FROM, and nothing else at all. */
OS.mixerSetSendOn = function (id, key, on) {
    if (!OS.MIXER_SEND_KEYS[key]) return false;
    const send = OS.mixerSendState(id, key);
    send.on = !!on;
    OS.mixerWireSends(id);
    OS.saveMixerBook();
    OS.mixerPublishDesk(`Strip/${id}/SendOn/${key}`, send.on ? 'on' : 'off');
    OS.mixerDeskChanged();
    return send.on;
};

OS.mixerSetSendPre = function (id, key, pre) {
    if (!OS.MIXER_SEND_KEYS[key]) return false;
    const send = OS.mixerSendState(id, key);
    send.pre = !!pre;
    OS.mixerWireSends(id);
    OS.saveMixerBook();
    OS.mixerPublishDesk(`Strip/${id}/SendPre/${key}`, send.pre ? 'on' : 'off');
    OS.mixerDeskChanged();
    return send.pre;
};

/** What that send is set to. Read back off the engine, never off a second copy. */
OS.mixerSend = function (id, key) {
    const fx = OS.MIXER_FX_UNITS[OS.MIXER_SEND_KEYS[key]];
    if (!fx || !OS.samplerDspReady()) return 0;

    const unit = OS.mixerDspUnit(id);
    if (unit === null) return 0;

    return fx.kind === 'reverb' ? window.oaReverbSend(fx.unit, unit)
                                : window.oaDelaySend(fx.unit, unit);
};

/* Which node a send is taken from — the whole of what PRE/POST means here.

   POST is `out`: post-fader and post-insert, the end of the strip's own chain
   and ahead of the pan pot, because an aux is a mono bus and a send taken after
   the panner would make the reverb depend on where the image sits.

   PRE is `input`, the node ahead of the fader that `Mixer/desk/mixer-desk.js`
   builds every strip with. Until it existed this file said, correctly, that
   this desk had no pre-fader send and that the PR/PO button on the console was
   therefore drawing a control that did not exist.

   THE SOURCE strips in `Midi/console` have one too as of PLAN-200.03, so both
   desks now answer PRE with a real pre-fader node and the `|| strip.out`
   fallback below is unreachable for a strip either of them built. It is kept,
   and it is not dead code: `mixerInsertStrip` serves whatever it is handed, and
   a third strip shape arriving without an input node should stay POST rather
   than throw on a null connect. A send that is quietly post is a wrong label; a
   send that throws is a silent desk. `console-binding.test.js` asserts both
   desks reach the pre node, which is what keeps the fallback from becoming the
   normal path again without anybody noticing. */
OS.mixerSendSource = function (strip, pre) {
    if (!pre) return strip.out;
    return strip.input || strip.out;
};
OS.mixerWireSends = function (id) {
    const rig = OS.mixerDspRig();
    if (!rig) return;

    const strip = OS.mixerInsertStrip(id);
    if (!strip || !strip.out) return;

    const unit = OS.mixerDspUnit(id);
    if (unit === null) return;

    const taps = strip.sendTaps || (strip.sendTaps = {});

    Object.keys(OS.MIXER_SEND_KEYS).forEach(key => {
        const fx = OS.MIXER_FX_UNITS[OS.MIXER_SEND_KEYS[key]];
        const send = OS.mixerSendState(id, key);
        const amount = OS.mixerSend(id, key);
        const source = OS.mixerSendSource(strip, send.pre);

        /* Nothing is built for a send that is closed, and nothing is torn down
           when one is closed again — the tap is left at zero gain. Building on
           first use keeps a desk of thirteen silent strips from making
           seventy-eight gain nodes and two convolvers for nobody. */
        let tap = taps[key];
        if (!tap) {
            if (!(amount > 0)) return;
            const input = fx.kind === 'reverb'
                ? window.oaReverbInput(rig.ctx, fx.unit)
                : window.oaDelayInput(rig.ctx, fx.unit);
            if (!input) return;

            tap = taps[key] = rig.ctx.createGain();
            tap.gain.value = 0;
            tap.from = null;
            tap.connect(input);
        }

        /* PRE/POST is this edge and nothing else. Moved by name rather than by
           clearing the node, because `out` also carries the VCA and the other
           three sends and `input` carries the fader and the PFL tap — a
           `disconnect()` with no argument here would take all of them down. */
        if (tap.from !== source) {
            if (tap.from) { try { tap.from.disconnect(tap); } catch (err) { /* gone */ } }
            source.connect(tap);
            tap.from = source;
        }

        /* OFF is the tap held at zero, not the knob moved to zero. The level
           stays where the hand left it — on the engine, which is the one copy —
           so switching a send back on brings back the send you had. */
        tap.gain.cancelScheduledValues(rig.ctx.currentTime);
        tap.gain.setTargetAtTime(send.on ? amount : 0, rig.ctx.currentTime, 0.02);
    });
};

/* --------------------------------------------------------------- the returns */

/* An FX return strip's fader IS the unit's return level — `ret` on the reverb,
   `return` on the tape delay — rather than a gain the desk puts after it. There
   is no node between them to be a second volume control, and the panel and the
   strip therefore cannot disagree about how loud the reverb is.

   Called from `mixerApply` for an fx strip, and by the return's own panel. */

/* THIS ONE WRITES, and it is the only thing on the return path that does.
   Everywhere else the desk answers a settings change by READING the engine and
   rewiring — `mixerBuildInserts`, `mixerWireSends` — so a listener that calls it
   back cannot come round again. Here the four lines below are `oaSetReverb` and
   `oaMuteReverb`, and every one of them ends in a `dispatchEvent`. A panel
   subscribed to that same event and calling this from its handler is therefore a
   synchronous cycle: set → event → apply → set. It took the stack out on the
   first click of BANK ▶ on the VARC's remote, which is a `RangeError` over an
   engine that is otherwise fine.

   Held for the length of the writes rather than debounced or deferred: the loop
   is re-entry inside one dispatch, so the flag is still up when the nested call
   arrives, and applying the desk's own level twice was never a different result
   from applying it once. */
OS.mixerFxReturnApplying = false;

OS.mixerApplyFxReturn = function (fxId) {
    const fx = OS.MIXER_FX_UNITS[fxId];
    if (!fx || !OS.samplerDspReady()) return false;
    if (OS.mixerFxReturnApplying) return false;

    const set = OS.mixerSettings(fxId);
    const level = OS.mixerLive(fxId);

    OS.mixerFxReturnApplying = true;
    try {
        if (fx.kind === 'reverb') {
            window.oaSetReverb(fx.unit, 'ret', level);
            if (window.oaMuteReverb) window.oaMuteReverb(fx.unit, !!set.muted);
        } else {
            window.oaSetDelay(fx.unit, 'return', level);
            if (window.oaMuteDelay) window.oaMuteDelay(fx.unit, !!set.muted);
        }
    } finally {
        /* In a `finally` because an engine that throws mid-write would otherwise
           leave the desk unable to apply a return level for the rest of the
           session, with nothing saying why. */
        OS.mixerFxReturnApplying = false;
    }
    return true;
};

/* ------------------------------------------------------------------ the boot */

/* Every strip that has DSP on it, rebuilt after a settings change from any of
   the four engines. One listener per engine rather than one per strip: the
   event says which unit moved, and the unit is what a strip is keyed by. */
OS.watchSamplerDsp = function () {
    if (OS.samplerDspWatched) return;
    OS.samplerDspWatched = true;

    const byUnit = (unit) => Object.keys(OS.mixerState)
        .find(id => OS.mixerState[id].dsp === unit);

    OS.MIXER_INSERTS.forEach(insert => {
        if (!window.oaPluginSubscribe) return;
        window.oaPluginSubscribe(insert.id, (detail) => {
            const id = byUnit(detail && detail.idx);
            if (id) OS.mixerBuildInserts(id);
        });
    });
};

/**
 * Bring the DSP up and hang it on the desk. Idempotent; safe to call from the
 * Mixer window opening, from a panel, and from boot.
 *
 * Resolves to false when the engines are not there — a bench serving APK:OS
 * without the Sampler checked out is a real state, and the desk still works.
 * It is a desk with no effects on it, which is what it was before.
 */
OS.startSamplerDsp = async function () {
    await OS.loadSamplerDsp();
    if (!OS.samplerDspReady()) return false;

    OS.watchSamplerDsp();

    /* Everything that was set up in an earlier session, put back. A strip whose
       settings carry a DSP unit had an effect on it when the shell was last
       closed, and the engines have restored their own side off localStorage —
       so the only thing missing is the wiring, and this is where it goes back.
       A strip with no saved unit is left alone: allocating one here would give
       every strip on the desk a unit at boot for the sake of a chain that is
       all nulls. */
    Object.keys(OS.mixerState).forEach(id => {
        if (typeof OS.mixerState[id].dsp !== 'number') return;
        OS.mixerBuildInserts(id);
        OS.mixerWireSends(id);
    });

    Object.keys(OS.MIXER_FX_UNITS).forEach(fxId => OS.mixerApplyFxReturn(fxId));
    return true;
};

/* ------------------------------------------------------------ what is lit */

/* Which strip button should be showing as in circuit.

   Asked of the ENGINE — `oaCompActive`, `oaDriveActive`, `oaGateActive`,
   `oaEqActive` each answer for their own unit — rather than read off a flag the
   desk kept beside them. The desk's flags said `DRIVE 3` over a pedal at unity
   and lit COMPRESS over a compressor that had never been built, because nothing
   ever wrote them and nothing ever could: they were set by the panel that did
   not exist. */
OS.MIXER_FX_LAMPS = {
    DRIVE:    () => window.oaDriveActive,
    COMPRESS: () => window.oaCompActive,
    GATE:     () => window.oaGateActive,
    EQ:       () => window.oaEqActive,
};

OS.mixerFxActive = function (id, label) {
    const ask = OS.MIXER_FX_LAMPS[label];
    if (!ask || !OS.samplerDspReady()) return false;

    const fn = ask();
    if (typeof fn !== 'function') return false;

    const unit = OS.MIXER_DSP_BASE === null ? null : OS.mixerSettings(id).dsp;
    /* A strip that has never had a panel opened on it has no unit yet, and
       that is the answer: nothing is in circuit on it. Allocating one here to
       find out would give a unit to every strip on the desk at first draw. */
    if (typeof unit !== 'number') return false;

    try { return !!fn(unit); } catch (err) { return false; }
};
