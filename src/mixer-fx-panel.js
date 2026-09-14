// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* One panel, for every effect the Sampler has.

   The Mixer used to draw its own. Four sliders labelled Gain/Drive, Tone/Warmth,
   Cutoff/Freq and Output Level, `type=range` with no listener on any of them,
   over a compressor that was not connected to anything. It was a picture of a
   plugin, and the values on it — 35%, 50%, 8000 Hz, 0 dB — were chosen by
   whoever drew it rather than read off anything.

   NOTHING IS DRAWN HERE THAT THE ENGINE DID NOT DECLARE. Every knob on this
   panel comes out of `oaPluginParams(id, unit)`: its label, its range, its
   default, the function that formats its value and the sentence under it are
   all the engine's, because the engine is the thing that knows what its own
   attack knob means. Move one and `oaPluginSet` writes it into the DSP that is
   passing audio at that moment. There is no local copy of a value on this
   panel and no way for it to disagree with what you can hear.

   That is what `oaPlugin.js` was built for — its own header says "the Mixer can
   meter any plugin's return without knowing which plugin it is" — and until now
   nothing in APK:OS had ever called it.

   The panel serves two surfaces and they are the same panel:

     THE MIXER'S FX BUTTONS   DRIVE and COMPRESS on a deliverable strip, and the
                              six aux returns, on that strip's own unit.
     THE AUDIO & DSP WINDOWS  Tape & Tube Drive, Parametric EQ, Master Buss
                              Comp, VARC 444, Tape Echo, Dimensional Chorus —
                              eight entries in the Launch Pad that opened a
                              window saying `could not be read — 404`, because
                              each declared `kind: 'frames'` against a frame
                              tree nobody ever drew. */

/* The switch banks. A plugin's `params` are its CONTINUOUS controls; a bank of
   mutually exclusive buttons — the compressor's ratio, the pedal's clipping
   shape — is a different kind of thing and the engines keep it in a different
   table. Named here so the panel can draw them, and read from the engine's own
   list so the choices are still never invented.

   `key` is the field in the unit's state; `list` is where the choices live. */
OS.FX_PANEL_SWITCHES = {
    comp: [
        { key: 'ratio', label: 'Ratio', list: () => window.OA_COMP_RATIOS },
        { key: 'meter', label: 'Meter', list: () => window.OA_COMP_METERS },
    ],
    drive: [
        { key: 'mode', label: 'Voicing', list: () => window.OA_DRIVE_MODES },
    ],
};

/* What each plugin's frame carries beyond the four every plugin has, drawn as a
   readout under the knobs. The slot numbers are the plugin's own — asked for by
   `oaPluginLayout(id)` rather than written down here, because a layout restated
   in a display is a layout that can go stale silently. */
OS.FX_PANEL_READOUTS = {
    comp: [{ slot: 'GR', label: 'Gain reduction', fmt: v => v.toFixed(1) + ' dB' }],
    gate: [{ slot: 'GR', label: 'Attenuation',    fmt: v => v.toFixed(1) + ' dB' }],
    buss: [{ slot: 'GR', label: 'Gain reduction', fmt: v => v.toFixed(1) + ' dB' }],
};

OS.fxPanelTitle = function (id) {
    const p = window.oaPlugin ? window.oaPlugin(id) : null;
    return (p && p.label) || id;
};

/* A control's current value, formatted the way its own faceplate prints it.
   `fmt` is the engine's; a panel that rounded the number itself would print a
   different attack time from the one the DSP is using. */
const readValue = function (param, state) {
    const raw = state ? state[param.key] : param.def;
    const value = raw === undefined ? param.def : raw;
    if (typeof param.fmt === 'function') {
        try { return param.fmt(value); } catch (err) { return String(value); }
    }
    return String(value);
};

/* A slider's position for a value, and back. `log: true` means the engine asked
   for a logarithmic sweep — a drive knob that spends half its travel between
   20x and 40x is useless, because the ear hears ratios — so the panel honours
   it rather than laying every param out linearly and calling it close enough. */
const toSlider = function (param, value) {
    const lo = param.min, hi = param.max;
    if (param.log && lo > 0 && hi > 0) {
        return (Math.log(Math.max(lo, value) / lo) / Math.log(hi / lo)) * 1000;
    }
    return ((value - lo) / (hi - lo)) * 1000;
};

const fromSlider = function (param, pos) {
    const lo = param.min, hi = param.max;
    const t = Math.max(0, Math.min(1, pos / 1000));
    if (param.log && lo > 0 && hi > 0) return lo * Math.pow(hi / lo, t);
    return lo + (hi - lo) * t;
};

/**
 * Build the panel for one plugin unit into `host`.
 *
 * Returns `{ stop }`. The caller MUST call it: the meter pump runs only between
 * the first attach and the last detach, so a panel that never says it has
 * closed leaves a rAF loop running over a DOM that is not on the page.
 */
/* Mount the plugin's own faceplate — the box as the Sampler draws it — into
   `host`, and return the same `{ repaint, stop }` the generated panel returns.

   `oaPopped` is the whole trick and it is not a hack. `useOaPanel` reads it as
   "this instance is the copy inside a window of its own", and a copy draws
   itself IN FLOW: position static, full width, no border, no shadow, no z-index,
   the host's scrollbar instead of its own — `OaPanelFrame.jsx` says "inside the
   window the panel is the whole page". A shell display IS that window. Without
   it every faceplate would be `position: fixed` at the bottom of the screen,
   which is a panel floating over the desk rather than a panel in it.

   `oaHosted` is the other half of that bargain and it is the opposite one: the
   panel draws itself in flow, but it does NOT draw its own window buttons. The
   surfaces this mounts into — a shell display with a tab and a ✕, the Mixer's
   modal with a ✕ of its own — already carry both, so a faceplate that drew them
   too put a second close beside the host's and a ⧉ Pop In whose handler closes a
   browser window nothing here ever opened. `useOaPanel` reads it as `chrome:
   false`. It used to be a stylesheet rule matching the pop button's TITLE, which
   is a string held in two trees; the flag is the same decision made where it
   belongs.

   THE ONE THING A REACT PANEL DOES NOT DO FOR ITSELF is tell the desk that the
   chain changed shape. The generated panel called `onChange` from each knob's
   own handler; these knobs write straight through `oaPluginSet`, so the change
   is heard here instead, off the engine's own subscription.

   THAT MAKES `onChange` REACHABLE FROM AN ENGINE EVENT, which the generated
   panel's never was, and the two handlers the desk hangs off it are not alike.
   `mixerBuildInserts` reads settings and rewires; `mixerApplyFxReturn` WRITES
   one — `oaSetReverb(u, 'ret', …)`, which dispatches the event this handler is
   subscribed to. So the return path is a cycle and the insert path is not, and
   the guard for it lives on the write (`OS.mixerFxReturnApplying`) rather than
   here: a panel is not the only thing that can call the desk back. */
const mountSamplerEditor = function (host, entry, id, idx, o) {
    /* Told to the frame rather than asked for by it: the modal is 500px because
       that is what the generated grid was laid out for, and a faceplate drawn at
       560 needs to say so. Absent outside the modal — the Audio & DSP window
       sizes itself — where `closest` simply finds nothing. */
    const modal = host.closest ? host.closest('.mixer-plugin-modal') : null;
    if (modal) modal.classList.add('has-faceplate');

    const root = window.ReactDOM.createRoot(host);
    root.render(window.React.createElement(window[entry.component], Object.assign(
        entry.props(idx, o.where || ''),
        { oaPopped: true, oaHosted: true,
          onClose: typeof o.onClose === 'function' ? o.onClose : () => {} })));

    const offSettings = window.oaPluginSubscribe(id, detail => {
        if (detail && detail.idx !== undefined && (detail.idx | 0) !== idx) return;
        if (o.onChange) o.onChange();
    });

    return {
        /* The faceplate repaints itself — `useOaState` is subscribed to the same
           event — so there is nothing for a caller to ask for. Kept because the
           two panels are one contract and a caller must not have to know which
           one it got. */
        repaint: () => {},
        /* Unmounted out of the current task: React 18 warns, loudly and by
           design, when a root is torn down while it is rendering, and a shell
           display closing from inside a panel's own onClose is exactly that. */
        stop: () => { offSettings(); Promise.resolve().then(() => root.unmount()); }
    };
};

OS.mountFxPanel = function (host, id, unit, opts) {
    const o = opts || {};
    const idx = Math.max(0, unit | 0);

    /* THE REAL BOX FIRST. Every one of these engines was drawn a faceplate by
       the people who wrote it — a VARC 444 with an LED display and six travel
       faders, a pedal with a curve under the knob, a buss compressor with a
       needle — and the desk was drawing generated sliders over the top of them.
       The grid below is now the FALLBACK: it draws whatever has no faceplate of
       its own (`drumsynth`), and whatever has one that did not load. */
    if (OS.samplerDspReady() && window.oaPlugin(id)
        && typeof OS.samplerGuiEditor === 'function' && window.ReactDOM) {
        const entry = OS.samplerGuiEditor(id);
        if (entry) return mountSamplerEditor(host, entry, id, idx, o);
    }

    if (!OS.samplerDspReady() || !window.oaPlugin(id)) {
        host.innerHTML = `
            <div class="user-info-text" style="padding: 14px; line-height: 1.6;">
                <strong>${OS.escapeText(OS.fxPanelTitle(id))}</strong> has no engine in this window.
                <br><br>
                Its DSP is the Sampler's, loaded from
                <code>${OS.escapeText(OS.SAMPLER_DSP_ROOT)}/libControl/Effects/</code>.
                Nothing there answered, so there is no panel to draw rather than
                a panel that would do nothing.
            </div>`;
        return { stop: () => {} };
    }

    const params = window.oaPluginParams(id, idx) || [];
    const switches = OS.FX_PANEL_SWITCHES[id] || [];
    const presets = window.oaPluginPresets(id) || {};
    const presetNames = Object.keys(presets);
    const readouts = OS.FX_PANEL_READOUTS[id] || [];
    const layout = window.oaPluginLayout(id) || window.OA_SLOT;

    host.innerHTML = `
        <div class="fx-panel">
            <div class="fx-panel-head">
                <span class="fx-panel-name">${OS.escapeText(OS.fxPanelTitle(id))}</span>
                <span class="fx-panel-where">${OS.escapeText(o.where || ('unit ' + idx))}</span>
            </div>
            <div class="fx-panel-switches"></div>
            <div class="fx-panel-knobs"></div>
            <div class="fx-panel-meters"></div>
            <div class="fx-panel-presets"></div>
        </div>`;

    const switchWrap = host.querySelector('.fx-panel-switches');
    const knobWrap = host.querySelector('.fx-panel-knobs');
    const meterWrap = host.querySelector('.fx-panel-meters');
    const presetWrap = host.querySelector('.fx-panel-presets');

    /* Every control's redraw, collected so a preset landing can repaint the
       whole faceplate without any of them knowing about the others. */
    const repaint = [];
    const state = () => window.oaPluginState(id, idx) || {};

    /* ------------------------------------------------------------ switches */

    switches.forEach(bank => {
        const list = (bank.list() || []);
        if (!list.length) return;

        const row = document.createElement('div');
        row.className = 'fx-switch-bank';
        row.innerHTML = `<span class="fx-switch-label">${OS.escapeText(bank.label)}</span>`;

        const buttons = list.map(choice => {
            const btn = document.createElement('button');
            btn.className = 'fx-switch';
            btn.textContent = choice.label;
            if (choice.hint) btn.title = choice.hint;
            btn.onclick = () => {
                window.oaPluginSet(id, idx, bank.key, choice.key);
                repaint.forEach(fn => fn());
                if (o.onChange) o.onChange();
            };
            row.appendChild(btn);
            return { btn, key: choice.key };
        });

        repaint.push(() => {
            const now = state()[bank.key];
            buttons.forEach(b => b.btn.classList.toggle('is-on', b.key === now));
        });
        switchWrap.appendChild(row);
    });

    /* --------------------------------------------------------------- knobs */

    params.forEach(param => {
        if (param.deprecated) return;

        /* A DISCRETE param is a row of detents, not a slider. The engines
           declare which they are — `kind: 'discrete'` against `'continuous'` —
           and `oaPlugin.js` is explicit that this must not be guessed: an
           earlier draft inferred it from `step` and `ticks.length` and was
           wrong on three of the tree's forty-one params. The chorus is the case
           that proves it: one button, five positions, and its own comment says
           "there were never any knobs on this box". Drawn as a slider it became
           a knob that box never had. */
        if (param.kind === 'discrete') {
            const row = document.createElement('div');
            row.className = 'fx-switch-bank';
            row.innerHTML = `<span class="fx-switch-label">${OS.escapeText(param.label || param.key)}</span>`;
            if (param.hint) row.title = param.hint;

            /* TWO SHAPES OF DISCRETE, and they are not interchangeable.

               Where the plugin carries `options`, the choices are those VALUES
               and the state holds one of them — the drum synth's wave is the
               string 'sine', not the index 0, and writing the index would set
               a wave nothing recognises. Everywhere else the positions are the
               integers between `min` and `max` and the engine's own `fmt`
               prints each one. `oaPluginParamSpecs` makes the same distinction
               for the same reason, and this is the writing half of it. */
            const detents = (Array.isArray(param.options)
                ? param.options.map(v => ({ at: v, text: String(v) }))
                : (() => {
                    const out = [];
                    for (let v = Math.round(param.min); v <= Math.round(param.max); v++) {
                        /* The engine's own printing of that position — the label
                           engraved beside the detent. Never `ticks`: that is a
                           legend and may be sparse, and the buss compressor
                           carries five labels across ten positions. */
                        out.push({ at: v, text: readValue(param, { [param.key]: v }) });
                    }
                    return out;
                })()
            ).map(d => {
                const btn = document.createElement('button');
                btn.className = 'fx-switch';
                btn.textContent = d.text;
                btn.onclick = () => {
                    window.oaPluginSet(id, idx, param.key, d.at);
                    repaint.forEach(fn => fn());
                    if (o.onChange) o.onChange();
                };
                row.appendChild(btn);
                return { btn, at: d.at };
            });

            repaint.push(() => {
                const now = state();
                const raw = now[param.key] === undefined ? param.def : now[param.key];
                detents.forEach(d => d.btn.classList.toggle('is-on',
                    Array.isArray(param.options) ? d.at === raw : d.at === Math.round(raw)));
            });
            switchWrap.appendChild(row);
            return;
        }

        const cell = document.createElement('div');
        cell.className = 'fx-knob';
        cell.innerHTML = `
            <span class="fx-knob-label">${OS.escapeText(param.label || param.key)}</span>
            <span class="fx-knob-value"></span>
            <input class="fx-knob-slider" type="range" min="0" max="1000" step="1" />
            <span class="fx-knob-ticks"></span>`;
        if (param.hint) cell.title = param.hint;

        const value = cell.querySelector('.fx-knob-value');
        const slider = cell.querySelector('.fx-knob-slider');
        const ticks = cell.querySelector('.fx-knob-ticks');

        /* The numbers engraved around the knob's collar, evenly spaced across
           the travel, low end first — the engine's own legend and not a scale
           this panel worked out. */
        if (Array.isArray(param.ticks) && param.ticks.length) {
            ticks.textContent = param.ticks.join('  ');
        }

        slider.oninput = () => {
            const v = fromSlider(param, Number(slider.value));
            window.oaPluginSet(id, idx, param.key, v);
            value.textContent = readValue(param, state());
            if (o.onChange) o.onChange();
        };

        repaint.push(() => {
            const now = state();
            const raw = now[param.key] === undefined ? param.def : now[param.key];
            value.textContent = readValue(param, now);
            /* Not while it is under a thumb: writing the position back mid-drag
               fights the pointer and the knob stutters. */
            if (document.activeElement !== slider) {
                slider.value = String(Math.round(toSlider(param, raw)));
            }
        });

        knobWrap.appendChild(cell);
    });

    if (!params.length && !switches.length) {
        knobWrap.innerHTML = '<span class="user-info-text">This unit declares no '
            + 'controls — it is measured, not set.</span>';
    }

    /* -------------------------------------------------------------- meters */

    const meters = [];
    const addMeter = (label, fmt, slot) => {
        const cell = document.createElement('div');
        cell.className = 'fx-meter';
        cell.innerHTML = `<span class="fx-meter-label">${OS.escapeText(label)}</span>
                          <span class="fx-meter-value">—</span>
                          <span class="fx-meter-bar"><i></i></span>`;
        meterWrap.appendChild(cell);
        meters.push({ slot, fmt,
                      value: cell.querySelector('.fx-meter-value'),
                      bar: cell.querySelector('.fx-meter-bar i') });
    };

    /* The four every plugin has, whatever it is. `PEAK_L`/`PEAK_R` are the
       output peaks and `ACTIVE` says whether the unit is in circuit or a wire —
       which is the honest answer to "is this doing anything", and it is the
       question a panel over a bypassed effect exists to answer. */
    addMeter('Out L', v => v.toFixed(2), window.OA_SLOT.PEAK_L);
    addMeter('Out R', v => v.toFixed(2), window.OA_SLOT.PEAK_R);
    readouts.forEach(r => {
        if (layout[r.slot] === undefined) return;
        addMeter(r.label, r.fmt, layout[r.slot]);
    });

    const active = document.createElement('span');
    active.className = 'fx-panel-active';
    meterWrap.appendChild(active);

    /* ------------------------------------------------------------- presets */

    /* Past this many, a preset list is a menu. The reverb ships a hundred and
       ten programmes and the tape delay twenty-two; drawn as buttons the
       reverb's bank is four hundred pixels of wall above a panel with twelve
       knobs on it, and the panel stops being readable at all. */
    OS.FX_PANEL_PRESET_MENU_AT = 12;

    if (presetNames.length) {
        presetWrap.innerHTML = '<span class="fx-switch-label">Presets</span>';

        if (presetNames.length >= OS.FX_PANEL_PRESET_MENU_AT) {
            const menu = document.createElement('select');
            menu.className = 'fx-preset-menu';
            menu.innerHTML = '<option value="">— pick a preset —</option>'
                + presetNames.map(n => `<option>${OS.escapeText(n)}</option>`).join('');
            menu.onchange = () => {
                if (!menu.value) return;
                window.oaPluginPreset(id, idx, menu.value);
                repaint.forEach(fn => fn());
                if (o.onChange) o.onChange();
            };
            presetWrap.appendChild(menu);
        } else {
            presetNames.forEach(name => {
                const btn = document.createElement('button');
                btn.className = 'fx-switch';
                btn.textContent = name;
                btn.onclick = () => {
                    window.oaPluginPreset(id, idx, name);
                    repaint.forEach(fn => fn());
                    if (o.onChange) o.onChange();
                };
                presetWrap.appendChild(btn);
            });
        }
    }

    /* ------------------------------------------------------------ the pump */

    /* Two subscriptions and they are not the same one: `attach` starts the
       meter pump, `onFrame` asks to be told when a pass has happened. A panel
       needs both, and `oaPlugin.js` says so in those words. */
    const detach = window.oaPluginAttach();
    const offFrame = window.oaPluginOnFrame(() => {
        const frame = window.oaPluginFrame(id, idx);
        if (!frame) return;
        active.textContent = frame[window.OA_SLOT.ACTIVE] ? 'in circuit' : 'passing through';
        active.classList.toggle('is-on', !!frame[window.OA_SLOT.ACTIVE]);
        meters.forEach(m => {
            const v = frame[m.slot] || 0;
            m.value.textContent = m.fmt(v);
            m.bar.style.width = Math.max(0, Math.min(100, Math.abs(v) * 100)) + '%';
        });
    });

    /* A knob moved anywhere else — the Sampler's own editor on this unit, a
       preset landing, the desk's strip — repaints this one. Settings come
       through an event; measurements come through the frame. */
    const offSettings = window.oaPluginSubscribe(id, detail => {
        if (detail && detail.idx !== undefined && (detail.idx | 0) !== idx) return;
        repaint.forEach(fn => fn());
    });

    repaint.forEach(fn => fn());

    return {
        repaint: () => repaint.forEach(fn => fn()),
        stop: () => { detach(); offFrame(); offSettings(); }
    };
};

/* ------------------------------------------------------- the window version */

/* THE ENGINES THAT ARE MORE THAN ONE MACHINE, and what each machine is called.

   A `delay` is FOUR tape echoes and a `chorus` is four boxes — DLY 1-4, named
   and coloured by the Sampler's own `OA_DELAY_UNITS`, each with its own preset
   and its own send. This window opened unit 0 and only unit 0: `app.unit` was
   read here and nothing in the catalogue ever set it, so three of the four
   machines the desk is running had no way in at all.

   Read off the Sampler's array rather than counted here, for the reason the top
   of this file gives about every other number on the panel: a fifth delay added
   upstream is a fifth key on this row, and a row that carried its own count
   would go on saying four.

   REVERB IS NOT IN THIS TABLE, and the absence is the rule rather than an
   oversight: the VARC picks its own machine on its own front panel — A and B,
   which is what MACH does on the real unit — so a second selector above it
   would be a second opinion about which machine the remote is driving. An
   engine whose faceplate already chooses its unit chooses it there.

   NEITHER ARE THE PER-STRIP INSERTS (comp, drive, gate, eq). Their unit belongs
   to a channel and is allocated by the strip that opens it — `mixerDspUnit` —
   so a number picked off a row here would be an insert with no strip behind
   it. Those are opened from the desk, and the desk is where they are chosen. */
OS.FX_PANEL_UNITS = {
    delay:  () => window.OA_DELAY_UNITS,
    chorus: () => window.OA_DELAY_UNITS,
};

/**
 * The machines this plugin has, or an empty list when it has only the one.
 *
 * Empty rather than a single-entry list on purpose: a row of one key is a
 * control that cannot be operated, and the toolbar should be short a row
 * instead of carrying a button that is always already pressed.
 */
OS.fxPluginUnits = function (id) {
    const read = OS.FX_PANEL_UNITS[id];
    let list = null;
    try { list = read ? read() : null; } catch (err) { list = null; }
    return Array.isArray(list) && list.length > 1 ? list : [];
};

/* An Audio & DSP entry in the Launch Pad, as a window.

   These used to be `kind: 'frames'` against frame trees that do not exist —
   eight of the nine opened on `could not be read — 404`. The one that worked,
   DrumSynth, worked because somebody had noticed the same thing and given it a
   renderer; the note above `drumsynth` in `render-app-body.js` is that story.
   They are engines, not frame trees, and this is what an engine looks like. */
OS.mountFxPlugin = async function (body, app) {
    const id = app.plugin || app.id;

    body.innerHTML = `
        <div class="display-pane fx-pane">
            <div class="display-toolbar">
                <strong>${app.icon} ${OS.escapeText(app.name)}</strong>
                <span class="fx-pane-note" id="fx-pane-note">bringing the DSP up…</span>
                <span class="fx-pane-units" id="fx-pane-units"></span>
                <span class="spacer"></span>
            </div>
            <div class="fx-pane-body" id="fx-pane-body"></div>
        </div>`;

    const note = body.querySelector('#fx-pane-note');
    const rail = body.querySelector('#fx-pane-units');
    const host = body.querySelector('#fx-pane-body');

    await OS.startSamplerDsp();
    /* And the faceplate over it. Awaited rather than raced: `mountFxPanel` asks
       synchronously whether this plugin's own panel is in the window, so a load
       still in flight would be answered "no" and the window would open on the
       generated grid it is meant to replace. */
    await OS.loadSamplerGui();
    /* The context, so the unit is real rather than a settings row nothing is
       playing through. A window opened before the page has been clicked in gets
       a suspended context and says so through the ACTIVE lamp, which is the
       honest reading. */
    OS.mixerDspRig();

    const machines = OS.fxPluginUnits(id);

    /* ONE PANEL AT A TIME over this engine. Switching machines tears the last
       one down before the next goes up: the meter pump runs between the first
       attach and the last detach, so two panels left over one engine is a rAF
       loop running over a DOM that is no longer on the page — the same leak
       `oaPluginAttach` counts attaches to prevent. */
    let panel = null;
    let unit = Math.max(0, app.unit | 0);

    const drawRail = function () {
        if (!machines.length) return;
        rail.textContent = '';
        machines.forEach((machine, i) => {
            const key = document.createElement('span');
            key.className = 'chrome-tab fx-pane-unit' + (i === unit ? ' active' : '');
            key.textContent = machine.name;
            key.title = `Bring ${machine.name} up on this panel`;
            /* THE MACHINE THAT IS UP takes its own colour, which is how the
               desk's sends, the strips and the faceplate's own title already
               name it — so the key and the box it opens agree without either
               being told twice. Only that one: `.chrome-tab.active` underlines
               in the accent, and four coloured underlines in a row would say
               nothing about which of them is the panel you are looking at. */
            if (i === unit && machine.color) key.style.borderBottomColor = machine.color;
            key.onclick = () => { if (i !== unit) show(i); };
            rail.appendChild(key);
        });
    };

    const show = function (next) {
        unit = next;
        if (panel) panel.stop();
        panel = OS.mountFxPanel(host, id, unit, {
            where: app.description || '',
            /* The faceplates carry their own CLOSE. Given the window's, so the key
               on the box does what the box says rather than nothing. */
            onClose: () => OS.closeWindow(`win-${app.id}`),
        });
        drawRail();
    };

    show(unit);

    note.textContent = !OS.samplerDspReady()
        ? 'the Sampler\'s DSP is not in this window'
        : OS.samplerGuiEditor(id)
            ? 'live — this is the Sampler\'s own faceplate over the Sampler\'s own engine'
            : 'live — every control on this panel is the engine\'s own';

    /* Closed with the window. `setupWindow` calls back on close, and a meter
       pump left running over a detached DOM is the leak `oaPluginAttach` counts
       attaches to prevent. Reads `panel` at close rather than capturing it, so
       the machine that is up is the one that is stopped. */
    if (typeof OS.onWindowClosed === 'function') {
        OS.onWindowClosed(`win-${app.id}`, () => { if (panel) panel.stop(); });
    }
    /* The pane, not the panel: a caller holding the panel that was up when the
       window opened would be holding a torn-down one after a machine change. */
    return {
        repaint: () => { if (panel && panel.repaint) panel.repaint(); },
        stop: () => { if (panel) panel.stop(); panel = null; },
    };
};

/* ------------------------------------------------------- the third surface */

/* A STRIP asked for its own faceplate.

   `mountFxPlugin` above is the Launch Pad's window onto an engine: one machine
   at a time, chosen off the rail, with no strip behind it. This is the same
   panel opened from a DESK strip instead, which is a different question —
   WHICH unit is a property of the strip, and a knob moved on it has to rewire
   that strip's inserts before the next note goes through them.

   IT LIVES HERE RATHER THAN ON A VIEW. It was defined inside
   `Mixer/strips/render-mixer-strips.js` until PLAN-200.11, which is the rack
   that `./.apk.scripts/check.sh second-desk` exists to retire — so the four
   faceplates the Console frame lights lamps for, and the sound browser with
   them, were going to be deleted along with the surface that happened to open
   them. Nothing here draws a strip or reads one off the DOM; it takes a
   channel id and opens a box, so any surface can be the one that asks. */

/* The Mixer's effect windows.

   `fxKind` is what the desk calls the effect; the plugin id is what the ENGINE
   calls it, and this is the one place the two are put side by side. Every kind
   here resolves to a plugin that is registered and passing audio — there is no
   entry for a picture of an effect, because there are no pictures any more.

   `unit` says which of that plugin's units the panel is for: a per-strip effect
   takes the strip's own DSP unit, and an aux return is one fixed machine (RV A
   is reverb 0, whichever strip you opened it from). */
OS.MIXER_FX_KINDS = {
    comp:     { plugin: 'comp',      perStrip: true },
    compress: { plugin: 'comp',      perStrip: true },
    drive:    { plugin: 'drive',     perStrip: true },
    gate:     { plugin: 'gate',      perStrip: true },
    eq:       { plugin: 'eq',        perStrip: true },
    synth:    { plugin: 'drumsynth', perStrip: true },
    drums:    { plugin: 'drumsynth', perStrip: true },
    reverb:   { plugin: 'reverb' },
    delay:    { plugin: 'delay' },
    chorus:   { plugin: 'chorus' },
    buss:     { plugin: 'buss' },
};

/**
 * Open one effect's panel over the desk.
 *
 * The panel itself is `OS.mountFxPanel` and it is the same one the Audio & DSP
 * windows use — a compressor opened from a strip and a compressor opened from
 * the Launch Pad are the same faceplate over the same unit, because there is
 * only one compressor.
 */
OS.showFxPluginModal = async function (fxKind, channelId) {
    const existing = document.querySelector('.mixer-plugin-modal-overlay');
    if (existing) existing.remove();

    const channel = channelId ? OS.mixerChannel(channelId) : null;
    const channelName = channel ? channel.name : (channelId || 'Master');
    const kind = OS.MIXER_FX_KINDS[fxKind] || OS.MIXER_FX_KINDS.comp;

    const overlay = document.createElement('div');
    overlay.className = 'mixer-plugin-modal-overlay';

    const modal = document.createElement('div');
    modal.className = 'mixer-plugin-modal';
    modal.onclick = (e) => e.stopPropagation();

    modal.innerHTML = `
        <div class="mixer-plugin-head">
            <span>🎛️ ${OS.escapeText(channelName)}</span>
            <button class="mixer-plugin-close">✕</button>
        </div>
        <div class="mixer-plugin-body" id="mixer-plugin-host">
            <div class="user-info-text">bringing the DSP up…</div>
        </div>`;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    /* Stopped on the way out, whichever way out was taken — the meter pump runs
       between the first attach and the last detach and a modal dismissed
       without detaching leaves it running over a DOM that is gone. */
    let panel = null;
    const close = () => {
        if (panel) panel.stop();
        overlay.remove();
    };
    overlay.onclick = (e) => { if (e.target === overlay) close(); };
    modal.querySelector('.mixer-plugin-close').onclick = close;

    await OS.startSamplerDsp();
    /* And the faceplates. `mountFxPanel` answers synchronously, so a load left
       in flight would open this modal on the generated grid. */
    await OS.loadSamplerGui();
    OS.mixerDspRig();

    /* An aux return is one machine; a strip effect is the strip's own unit.
       `mixerDspUnit` allocates on first ask and remembers, so opening the panel
       is what claims the unit — which is the right moment: a strip nobody has
       ever put an effect on has never needed one. */
    let unit = 0;
    if (kind.perStrip) {
        unit = channelId ? OS.mixerDspUnit(channelId) : null;
    } else if (channelId && OS.MIXER_FX_UNITS[channelId]) {
        unit = OS.MIXER_FX_UNITS[channelId].unit;
    }

    const host = modal.querySelector('#mixer-plugin-host');
    if (unit === null) {
        host.innerHTML = '<div class="user-info-text">This strip has no DSP unit '
            + '— the desk\'s band is full. Raise <code>OS.MIXER_DSP_UNITS</code>.</div>';
        return;
    }

    panel = OS.mountFxPanel(host, kind.plugin, unit, {
        where: channel ? channel.name : String(channelId || ''),
        /* The Sampler's faceplates carry their own way out — a CLOSE key on the
           VARC, an X on the pedal. Given the modal's, so the box's own button
           does what it says instead of leaving the overlay standing. */
        onClose: close,
        /* A knob move can change the SHAPE of the chain — the pedal bakes a new
           curve, the compressor comes into circuit — so the strip is rewired on
           every change rather than only when the panel closes. Cheap: the two
           persistent units are handed back rather than remade. */
        onChange: () => {
            if (kind.perStrip && channelId) OS.mixerBuildInserts(channelId);
            else if (channelId) OS.mixerApplyFxReturn(channelId);
        }
    });

    if (kind.perStrip && channelId) OS.mixerBuildInserts(channelId);
};

OS.openFxPluginEditor = OS.showFxPluginModal;
