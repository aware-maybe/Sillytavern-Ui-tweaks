/**
 * Lorebook Mobile
 * Rearranges SillyTavern's World Info / Lorebook editor so it fits a phone screen.
 *
 * All of the layout lives in style.css and only applies while <body> carries the class
 * "lbm-active". This file decides when that is (narrow screen, or "use on every screen"),
 * adds the optional classes for the other settings, and draws the settings block in the
 * Extensions panel. It never sets a colour, font or background: everything keeps your theme.
 */

const MODULE = 'lorebook_mobile';

/** SillyTavern's own mobile layout starts at this width, so the tweaks start there too. */
const NARROW_QUERY = '(max-width: 1000px)';

const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    everyScreen: false,
    bigTargets: true,
    noIosZoom: true,
    oneOpen: false,
});

const ctx = () => SillyTavern.getContext();

function getSettings() {
    const all = ctx().extensionSettings;
    all[MODULE] = Object.assign({}, DEFAULT_SETTINGS, all[MODULE] ?? {});
    return all[MODULE];
}

function save() {
    ctx().saveSettingsDebounced();
}

/** iOS Safari zooms the page when a field under 16px is focused. iPadOS reports itself as a Mac. */
function isIos() {
    const ua = navigator.userAgent || '';
    return /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

const narrow = window.matchMedia(NARROW_QUERY);

/** Puts the right classes on <body> for the current settings and screen width. */
function applyClasses() {
    const s = getSettings();
    const active = s.enabled && (s.everyScreen || narrow.matches);
    const body = document.body.classList;
    body.toggle('lbm-active', active);
    body.toggle('lbm-big', active && s.bigTargets);
    body.toggle('lbm-nozoom', active && s.noIosZoom && isIos());
}

/* ------------------------------------------------------------------------------------------
 * "Open one entry at a time": when an entry is opened, close the others and bring it to the
 * top of the list, so you are not scrolling past a wall of open entries on a small screen.
 * ---------------------------------------------------------------------------------------- */
const ENTRY_DRAWER = '.world_entry_form > .inline-drawer';

function onEntryToggle(event) {
    const s = getSettings();
    if (!s.oneOpen || !document.body.classList.contains('lbm-active')) return;

    // Nested drawers inside an entry (such as "Additional Matching Sources") bubble up here too.
    const drawer = event.target;
    if (!drawer.matches?.(ENTRY_DRAWER)) return;

    // SillyTavern swaps the chevron to "up" before it fires the event, so "up" means it just opened.
    const icon = drawer.querySelector(':scope > .inline-drawer-header .inline-drawer-icon');
    if (!icon?.classList.contains('up')) return;

    document.querySelectorAll(`#world_popup_entries_list ${ENTRY_DRAWER}`).forEach(other => {
        if (other === drawer) return;
        const otherIcon = other.querySelector(':scope > .inline-drawer-header .inline-drawer-icon');
        if (otherIcon?.classList.contains('up')) {
            otherIcon.click();
        }
    });

    // Wait for the slide animations to settle, then line the opened entry up with the top.
    setTimeout(() => {
        drawer.closest('.world_entry')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 450);
}

/* ------------------------------------------------------------------------------------------
 * Settings block (SillyTavern's own markup, so it looks like every other extension)
 * ---------------------------------------------------------------------------------------- */
const OPTIONS = [
    {
        key: 'enabled',
        label: 'Mobile lorebook layout',
        hint: 'Rearranges the World Info editor to fit a narrow screen.',
    },
    {
        key: 'everyScreen',
        label: 'Use on every screen',
        hint: 'Normally the layout only applies at 1000px wide or less, the same point where SillyTavern switches to its phone layout.',
    },
    {
        key: 'bigTargets',
        label: 'Bigger tap targets',
        hint: 'Larger buttons, switches, checkboxes and drag handles.',
    },
    {
        key: 'noIosZoom',
        label: 'Stop iPhone and iPad zooming in on fields',
        hint: 'Safari zooms the page when you tap a small text field. This makes lorebook fields 16px so it does not. Only applies on iOS.',
    },
    {
        key: 'oneOpen',
        label: 'Open one entry at a time',
        hint: 'Opening an entry closes the others and scrolls the one you opened to the top.',
    },
];

function renderSettings() {
    const s = getSettings();
    const rows = OPTIONS.map(o => `
        <label class="checkbox_label" for="lbm_${o.key}" title="${o.hint}">
            <input type="checkbox" id="lbm_${o.key}" data-key="${o.key}" ${s[o.key] ? 'checked' : ''}>
            <span>${o.label}</span>
        </label>
        <small class="lbm-hint">${o.hint}</small>`).join('');

    const html = `
    <div id="lbm_settings" class="lbm-settings">
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b>Lorebook Mobile</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                ${rows}
            </div>
        </div>
    </div>`;

    const host = document.getElementById('extensions_settings2') ?? document.getElementById('extensions_settings');
    if (!host) return;
    host.insertAdjacentHTML('beforeend', html);

    host.querySelector('#lbm_settings').addEventListener('change', event => {
        const key = event.target?.dataset?.key;
        if (!key) return;
        getSettings()[key] = event.target.checked;
        save();
        applyClasses();
    });
}

/* ------------------------------------------------------------------------------------------
 * Start-up
 * ---------------------------------------------------------------------------------------- */
function init() {
    getSettings();
    renderSettings();
    applyClasses();

    narrow.addEventListener?.('change', applyClasses);
    // jQuery's .trigger() does not reach native listeners, so listen through jQuery.
    window.jQuery?.(document).on('inline-drawer-toggle', ENTRY_DRAWER, onEntryToggle);
}

jQuery(() => {
    try {
        init();
    } catch (error) {
        console.error(`[${MODULE}] failed to start`, error);
    }
});
