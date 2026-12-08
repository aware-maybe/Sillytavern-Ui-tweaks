/**
 * Mobile UI Tweaks
 * Part of the Starkit family of SillyTavern extensions. Two tweaks, each with its own switch:
 *   Lorebook editor  rearranges the World Info editor to fit a phone
 *   Chat box         lays out the chat box buttons in rows and makes its menus easier to tap
 *
 * The tweaks themselves live in style.css and only change layout and sizes: they never set a
 * colour, background or font, so SillyTavern looks the way your theme says. Each one applies
 * while <body> carries its classes, which this file sets from the settings and the screen width.
 * The settings panel has the Starkit look (Space Age or Classic) like every Starkit extension.
 */

const MODULE = 'mobile_ui_tweaks';
const LEGACY_MODULE = 'lorebook_mobile';
const LOG = '[Mobile UI Tweaks]';

/** SillyTavern's own phone layout starts at this width, so the tweaks start there too. */
const NARROW_QUERY = '(max-width: 1000px)';

const DEFAULT_SETTINGS = Object.freeze({
    everyScreen: false,
    lorebook: Object.freeze({
        enabled: true,
        bigTargets: true,
        noIosZoom: true,
        oneOpen: false,
    }),
    chat: Object.freeze({
        enabled: true,
        layout: 'below',
        bigTargets: true,
        roomyMenus: true,
        noIosZoom: true,
    }),
});

const CHAT_LAYOUTS = ['below', 'beside', 'default'];

const ctx = () => SillyTavern.getContext();
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/* ------------------------------------------------------------------------------------------
 * Settings
 * ---------------------------------------------------------------------------------------- */
function getSettings() {
    const all = ctx().extensionSettings;
    if (!isObject(all[MODULE])) {
        all[MODULE] = structuredClone(DEFAULT_SETTINGS);
        // This extension used to be "Lorebook Mobile": carry its choices over once.
        const old = all[LEGACY_MODULE];
        if (isObject(old)) {
            if (typeof old.everyScreen === 'boolean') all[MODULE].everyScreen = old.everyScreen;
            for (const key of ['enabled', 'bigTargets', 'noIosZoom', 'oneOpen']) {
                if (typeof old[key] === 'boolean') all[MODULE].lorebook[key] = old[key];
            }
        }
    }
    const s = all[MODULE];
    if (typeof s.everyScreen !== 'boolean') s.everyScreen = DEFAULT_SETTINGS.everyScreen;
    for (const group of ['lorebook', 'chat']) {
        if (!isObject(s[group])) s[group] = {};
        for (const [key, value] of Object.entries(DEFAULT_SETTINGS[group])) {
            if (typeof s[group][key] !== typeof value) s[group][key] = value;
        }
    }
    if (!CHAT_LAYOUTS.includes(s.chat.layout)) s.chat.layout = DEFAULT_SETTINGS.chat.layout;
    return s;
}

function readPath(path) {
    return path.split('.').reduce((node, key) => node?.[key], getSettings());
}

function writePath(path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const node = keys.reduce((n, key) => n[key], getSettings());
    node[last] = value;
    ctx().saveSettingsDebounced();
}

/* ------------------------------------------------------------------------------------------
 * Applying the tweaks
 * ---------------------------------------------------------------------------------------- */

/** iOS Safari zooms the page when a field under 16px is focused. iPadOS reports itself as a Mac. */
function isIos() {
    const ua = navigator.userAgent || '';
    return /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

const narrow = window.matchMedia(NARROW_QUERY);

/** Puts the right classes on <body> for the current settings and screen width. */
function applyClasses() {
    const s = getSettings();
    const onScreen = s.everyScreen || narrow.matches;
    const ios = isIos();
    const body = document.body.classList;

    const lb = onScreen && s.lorebook.enabled;
    body.toggle('mut-lb-active', lb);
    body.toggle('mut-lb-big', lb && s.lorebook.bigTargets);
    body.toggle('mut-lb-nozoom', lb && s.lorebook.noIosZoom && ios);

    const chat = onScreen && s.chat.enabled;
    body.toggle('mut-chat-active', chat);
    for (const layout of CHAT_LAYOUTS) {
        body.toggle(`mut-chat-${layout}`, chat && s.chat.layout === layout);
    }
    body.toggle('mut-chat-big', chat && s.chat.bigTargets);
    body.toggle('mut-chat-menus', chat && s.chat.roomyMenus);
    body.toggle('mut-chat-nozoom', chat && s.chat.noIosZoom && ios);
}

/* "Open one entry at a time": when a lorebook entry is opened, close the others and bring it to
 * the top of the list, so you are not scrolling past a wall of open entries on a small screen. */
const ENTRY_DRAWER = '.world_entry_form > .inline-drawer';

function onEntryToggle(event) {
    const s = getSettings();
    if (!s.lorebook.oneOpen || !document.body.classList.contains('mut-lb-active')) return;

    // Nested drawers inside an entry (such as "Additional Matching Sources") bubble up here too.
    const drawer = event.target;
    if (!drawer.matches?.(ENTRY_DRAWER)) return;

    // SillyTavern swaps the chevron to "up" before it fires the event, so "up" means it just opened.
    const icon = drawer.querySelector(':scope > .inline-drawer-header .inline-drawer-icon');
    if (!icon?.classList.contains('up')) return;

    document.querySelectorAll(`#world_popup_entries_list ${ENTRY_DRAWER}`).forEach(other => {
        if (other === drawer) return;
        const otherIcon = other.querySelector(':scope > .inline-drawer-header .inline-drawer-icon');
        if (otherIcon?.classList.contains('up')) otherIcon.click();
    });

    // Wait for the slide animations to settle, then line the opened entry up with the top.
    setTimeout(() => {
        drawer.closest('.world_entry')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 450);
}

/* ------------------------------------------------------------------------------------------
 * Settings panel
 * ---------------------------------------------------------------------------------------- */

/** Each tweak's options only show while the tweak is on. */
function paintGroups(root) {
    const s = getSettings();
    root.querySelectorAll('.mut-group').forEach(group => {
        group.classList.toggle('mut-off', !s[group.dataset.group]?.enabled);
    });
}

async function addSettingsPanel() {
    const response = await fetch(new URL('settings.html', import.meta.url));
    if (!response.ok) throw new Error(`Could not load settings.html (${response.status})`);
    const html = await response.text();

    const container = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!container) throw new Error('Extensions settings container not found');
    container.insertAdjacentHTML('beforeend', html);
    const root = container.querySelector('.mut-settings');
    root.querySelector(':scope > .inline-drawer > .inline-drawer-content')?.append(buildStarkitLookControls());

    root.querySelectorAll('[data-path]').forEach(el => {
        const value = readPath(el.dataset.path);
        if (el.type === 'checkbox') el.checked = Boolean(value);
        else el.value = value;
    });

    root.addEventListener('change', event => {
        const el = event.target;
        const path = el?.dataset?.path;
        if (!path) return;
        writePath(path, el.type === 'checkbox' ? el.checked : el.value);
        paintGroups(root);
        applyClasses();
    });

    paintGroups(root);
}

/* ---------- Starkit look ----------
 * Two looks: Space Age (the default) and Classic, which follows your SillyTavern theme.
 * This extension draws nothing of its own outside its settings, and its tweaks never change
 * colours, so it has one switch: its settings panel. The choice is saved in
 * extensionSettings.starkit.ships.mut. The Starkit Hangar's switch is saved at the top of
 * extensionSettings.starkit and sets every Starkit extension at once: it clears each extension's
 * own choice, and a switch with no choice of its own follows the Hangar.
 * Every copy of the switches listens for "starkit:look" to stay in step. */
const STARKIT_ID = 'mut';
const STARKIT_LOOKS = [
    { key: 'panelStyle', cls: 'mut-space-age-panels', label: 'Settings panel', hint: 'These settings' },
];

function getStarkitLook(key) {
    const all = ctx().extensionSettings?.starkit ?? {};
    const own = all.ships?.[STARKIT_ID] ?? {};
    // Before there were two switches, "style" set both; the panels follow it until set on their own.
    const value = own[key] ?? (key === 'panelStyle' ? (all.panelStyle ?? all.style) : all.style);
    return value === 'classic' ? 'classic' : 'space-age';
}

function applyStarkitStyle() {
    try {
        for (const look of STARKIT_LOOKS) {
            document.body.classList.toggle(look.cls, getStarkitLook(look.key) === 'space-age');
        }
    } catch { /* keep the current look */ }
}

// The Hangar, or this extension's own switch, changed a look.
document.addEventListener('starkit:look', applyStarkitStyle);

function setStarkitLook(key, value) {
    const c = ctx();
    if (!isObject(c.extensionSettings.starkit)) c.extensionSettings.starkit = {};
    const all = c.extensionSettings.starkit;
    if (!isObject(all.ships)) all.ships = {};
    if (!isObject(all.ships[STARKIT_ID])) all.ships[STARKIT_ID] = {};
    all.ships[STARKIT_ID][key] = value === 'classic' ? 'classic' : 'space-age';
    c.saveSettingsDebounced();
    document.dispatchEvent(new CustomEvent('starkit:look'));
}

/** The Look switch, ready to drop into a settings drawer. */
function buildStarkitLookControls() {
    const box = document.createElement('div');
    box.className = 'starkit-look';
    const paint = () => {
        box.innerHTML = '<div class="starkit-look-title">Look <small>this extension only</small></div>' + STARKIT_LOOKS.map(look => {
            const current = getStarkitLook(look.key);
            const button = (value, text) => `<button type="button" class="starkit-look-btn${current === value ? ' is-on' : ''}" data-key="${look.key}" data-value="${value}" aria-pressed="${current === value}">${text}</button>`;
            return `<div class="starkit-look-row">
                <div class="starkit-look-text"><span>${look.label}</span><small>${look.hint}</small></div>
                <div class="starkit-look-seg" role="group" aria-label="${look.label}">${button('space-age', 'Space Age')}${button('classic', 'Classic')}</div>
            </div>`;
        }).join('');
    };
    box.addEventListener('click', event => {
        const button = event.target.closest('.starkit-look-btn');
        if (button) setStarkitLook(button.dataset.key, button.dataset.value);
    });
    document.addEventListener('starkit:look', paint);
    paint();
    return box;
}

/* ------------------------------------------------------------------------------------------
 * Startup
 * ---------------------------------------------------------------------------------------- */
async function init() {
    try {
        applyStarkitStyle();
        getSettings();
        applyClasses();
        narrow.addEventListener?.('change', applyClasses);
        // jQuery's .trigger() does not reach native listeners, so listen through jQuery.
        window.jQuery?.(document).on('inline-drawer-toggle', ENTRY_DRAWER, onEntryToggle);
    } catch (err) {
        console.error(LOG, 'Failed to start', err);
        return;
    }
    try {
        await addSettingsPanel();
    } catch (err) {
        console.error(LOG, 'Settings panel failed to load', err);
    }
}

if (typeof window !== 'undefined' && window.SillyTavern?.getContext) {
    if (typeof window.jQuery === 'function') window.jQuery(() => init());
    else init();
}
