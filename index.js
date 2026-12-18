/**
 * Mobile UI Tweaks
 * Part of the Starkit family of SillyTavern extensions. Three tweaks, each with its own switch:
 *   Lorebook editor  rearranges the World Info editor to fit a phone
 *   Chat box         lays out the chat box buttons in rows and makes its menus easier to tap
 *   Thinking window  keeps the AI's thoughts in a box of fixed height that follows the newest
 *                    line, and opens them full screen when tapped
 *
 * The tweaks themselves live in style.css and only change layout and sizes: they never set a
 * colour, background or font, so SillyTavern looks the way your theme says. Each one applies
 * while <body> carries its classes, which this file sets from the settings and the screen width.
 * The settings panel has the Starkit look (Space Age, Cosmic Arcade or Classic) like every
 * Starkit extension.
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
    thinking: Object.freeze({
        enabled: true,
        height: 'medium',
        follow: true,
        tapToOpen: true,
    }),
});

const CHAT_LAYOUTS = ['below', 'beside', 'default'];
const THINKING_HEIGHTS = ['short', 'medium', 'tall'];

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
    for (const group of ['lorebook', 'chat', 'thinking']) {
        if (!isObject(s[group])) s[group] = {};
        for (const [key, value] of Object.entries(DEFAULT_SETTINGS[group])) {
            if (typeof s[group][key] !== typeof value) s[group][key] = value;
        }
    }
    if (!CHAT_LAYOUTS.includes(s.chat.layout)) s.chat.layout = DEFAULT_SETTINGS.chat.layout;
    if (!THINKING_HEIGHTS.includes(s.thinking.height)) s.thinking.height = DEFAULT_SETTINGS.thinking.height;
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

    const th = onScreen && s.thinking.enabled;
    body.toggle('mut-th-active', th);
    for (const height of THINKING_HEIGHTS) {
        body.toggle(`mut-th-${height}`, th && s.thinking.height === height);
    }
    body.toggle('mut-th-tap', th && s.thinking.tapToOpen);
}

/* ------------------------------------------------------------------------------------------
 * Thinking window
 * SillyTavern shows a message's thoughts in .mes_reasoning inside a <details>. style.css gives
 * that box a fixed height and lets it scroll. This part keeps it scrolled to the newest line
 * while the AI is thinking, and opens the thoughts in a full-screen popup that keeps updating.
 * ---------------------------------------------------------------------------------------- */
const THOUGHTS = '#chat .mes_reasoning';
/** How close to the bottom (in px) still counts as "at the bottom", so following carries on. */
const NEAR_BOTTOM = 32;
/** Boxes the reader has scrolled up in; they stop following until scrolled back down. */
const leftBottom = new WeakSet();

const isThinking = el => el.closest('.mes')?.dataset.reasoningState === 'thinking';
const thinkingActive = () => document.body.classList.contains('mut-th-active');
const atBottom = el => el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM;

/** Remembers whether the reader has scrolled a box away from its newest line. */
function onAnyScroll(event) {
    const el = event.target;
    if (!(el instanceof Element) || !el.matches(THOUGHTS)) return;
    if (atBottom(el)) leftBottom.delete(el);
    else leftBottom.add(el);
}

/** New thoughts arrived: scroll each growing box to its newest line, unless the reader scrolled up. */
function onChatMutations(mutations) {
    if (!thinkingActive() || !getSettings().thinking.follow) return;
    const boxes = new Set();
    for (const m of mutations) {
        const node = m.target.nodeType === Node.ELEMENT_NODE ? m.target : m.target.parentElement;
        const box = node?.closest?.('.mes_reasoning');
        if (box && box.closest('#chat')) boxes.add(box);
    }
    for (const box of boxes) {
        if (isThinking(box) && !leftBottom.has(box)) box.scrollTop = box.scrollHeight;
    }
}

/** The nearest ancestor that scrolls, for following inside the popup. */
function scrollerOf(el) {
    for (let node = el.parentElement; node; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node);
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
    }
    return null;
}

/** Opens a message's thoughts in a full-screen popup that updates while the AI keeps thinking. */
async function openThoughts(mes) {
    const c = ctx();
    if (!mes || typeof c.callGenericPopup !== 'function') return;
    const source = () => mes.querySelector('.mes_reasoning');
    const titleOf = () => mes.querySelector('.mes_reasoning_header_title')?.textContent?.trim() || 'Thoughts';

    const wrap = document.createElement('div');
    wrap.className = 'mut-th-popup';
    const title = document.createElement('h3');
    title.className = 'mut-th-title';
    // SillyTavern's own reasoning class gives the copy the same formatting and colours as the chat.
    const body = document.createElement('div');
    body.className = 'mes_reasoning mut-th-full';
    wrap.append(title, body);

    // When opened while the AI is still thinking, start on the newest line and follow from there.
    let startAtNewest = getSettings().thinking.follow && isThinking(source() ?? mes);
    const copy = () => {
        const from = source();
        if (!from) return;
        const scroller = scrollerOf(body);
        const follow = startAtNewest || (getSettings().thinking.follow && isThinking(from) && (!scroller || atBottom(scroller)));
        title.textContent = titleOf();
        body.replaceChildren(...Array.from(from.cloneNode(true).childNodes));
        if (follow) {
            const s = scrollerOf(body);
            if (s) s.scrollTop = s.scrollHeight;
        }
    };
    copy();

    const observer = new MutationObserver(copy);
    observer.observe(mes, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-reasoning-state'] });
    try {
        await c.callGenericPopup(wrap, c.POPUP_TYPE.TEXT, '', {
            large: true,
            allowVerticalScrolling: true,
            leftAlign: true,
            okButton: 'Close',
            onOpen: () => { copy(); startAtNewest = false; },
        });
    } finally {
        observer.disconnect();
    }
}

/** Tapping inside the thoughts opens them, unless the tap was on a link or ended a text selection. */
function onThoughtsTap(event) {
    if (!thinkingActive() || !getSettings().thinking.tapToOpen) return;
    const box = event.target.closest?.(THOUGHTS);
    if (!box || event.target.closest('a')) return;
    if (String(window.getSelection?.() ?? '').length > 0) return;
    openThoughts(box.closest('.mes'));
}

/** The expand button beside copy and edit. */
function onExpandButton(event) {
    const button = event.target.closest?.('.mut-th-open');
    if (!button) return;
    // The button sits in the <summary>, so stop the tap from also opening or closing the thoughts.
    event.preventDefault();
    event.stopPropagation();
    openThoughts(button.closest('.mes'));
}

const EXPAND_BUTTON = '<div class="mut-th-open mes_button fa-solid fa-up-right-and-down-left-from-center" title="Open thoughts full screen"></div>';

/** Adds the expand button to the message template (for new messages) and to messages already shown. */
function addExpandButtons(scope = document) {
    scope.querySelectorAll('#message_template .mes_reasoning_actions, #chat .mes_reasoning_actions').forEach(actions => {
        if (actions.querySelector('.mut-th-open')) return;
        const copyButton = actions.querySelector('.mes_reasoning_copy');
        if (copyButton) copyButton.insertAdjacentHTML('beforebegin', EXPAND_BUTTON);
        else actions.insertAdjacentHTML('beforeend', EXPAND_BUTTON);
    });
}

function startThinkingWindow() {
    addExpandButtons();
    document.addEventListener('scroll', onAnyScroll, true);
    document.addEventListener('click', onExpandButton, true);
    document.addEventListener('click', onThoughtsTap);

    const chat = document.getElementById('chat');
    if (chat) {
        new MutationObserver(onChatMutations).observe(chat, { childList: true, subtree: true, characterData: true });
        // Messages rendered from an older template copy may lack the button.
        new MutationObserver(() => addExpandButtons()).observe(chat, { childList: true });
    }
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
 * Three looks: Space Age (the default), Cosmic Arcade, and Classic, which follows your
 * SillyTavern theme. This extension draws nothing of its own outside its settings, and its
 * tweaks never change colours, so it has one choice: its settings panel. The choice is saved in
 * extensionSettings.starkit.ships.mut. The Starkit Hangar's choices are saved at the top of
 * extensionSettings.starkit and set every Starkit extension at once: they clear each extension's
 * own choice, and a choice left unset here follows the Hangar.
 * Cosmic Arcade is built on Space Age: both put the Space Age class on <body>, and Arcade adds
 * its own class, which recolours and reshapes the Space Age rules.
 * Every copy of the controls listens for "starkit:look" to stay in step. */
const STARKIT_ID = 'mut';
const STARKIT_LOOKS = [
    { key: 'panelStyle', cls: 'mut-space-age-panels', arcade: 'mut-arcade-panels', label: 'Settings panel', hint: 'These settings' },
];
const STARKIT_THEMES = [
    { value: 'space-age', name: 'Space Age', note: "Retro '72 sunset stripes" },
    { value: 'arcade', name: 'Cosmic Arcade', note: 'Neon, pixel type and scanlines' },
    { value: 'classic', name: 'Classic', note: 'Follows your SillyTavern theme' },
];

function normalizeStarkitLook(value) {
    return value === 'classic' || value === 'arcade' ? value : 'space-age';
}

function getStarkitLook(key) {
    const all = ctx().extensionSettings?.starkit ?? {};
    const own = all.ships?.[STARKIT_ID] ?? {};
    // Before there were two switches, "style" set both; the panels follow it until set on their own.
    const value = own[key] ?? (key === 'panelStyle' ? (all.panelStyle ?? all.style) : all.style);
    return normalizeStarkitLook(value);
}

function applyStarkitStyle() {
    try {
        for (const look of STARKIT_LOOKS) {
            const value = getStarkitLook(look.key);
            document.body.classList.toggle(look.cls, value !== 'classic');
            document.body.classList.toggle(look.arcade, value === 'arcade');
        }
    } catch { /* keep the current look */ }
}

// The Hangar, or this extension's own controls, changed a look.
document.addEventListener('starkit:look', applyStarkitStyle);

function setStarkitLook(key, value) {
    const c = ctx();
    if (!isObject(c.extensionSettings.starkit)) c.extensionSettings.starkit = {};
    const all = c.extensionSettings.starkit;
    if (!isObject(all.ships)) all.ships = {};
    if (!isObject(all.ships[STARKIT_ID])) all.ships[STARKIT_ID] = {};
    all.ships[STARKIT_ID][key] = normalizeStarkitLook(value);
    c.saveSettingsDebounced();
    document.dispatchEvent(new CustomEvent('starkit:look'));
}

/** Three colour dots that preview a look. */
function starkitSwatch(value) {
    return `<span class="starkit-sw starkit-sw-${value}" aria-hidden="true"><i></i><i></i><i></i></span>`;
}

/** The Look dropdown, ready to drop into a settings drawer. */
function buildStarkitLookControls() {
    const box = document.createElement('div');
    box.className = 'starkit-look';
    let openKey = null;
    const paint = () => {
        box.innerHTML = '<div class="starkit-look-title">Look <small>this extension only</small></div>' + STARKIT_LOOKS.map(look => {
            const current = getStarkitLook(look.key);
            const theme = STARKIT_THEMES.find(t => t.value === current);
            const open = openKey === look.key;
            const options = STARKIT_THEMES.map(t => `
                <button type="button" role="option" class="starkit-dd-opt${t.value === current ? ' is-on' : ''}" data-key="${look.key}" data-value="${t.value}" aria-selected="${t.value === current}">
                    ${starkitSwatch(t.value)}<span class="starkit-dd-text"><b>${t.name}</b><small>${t.note}</small></span><i class="fa-solid fa-check starkit-dd-check" aria-hidden="true"></i>
                </button>`).join('');
            return `<div class="starkit-look-row">
                <div class="starkit-look-text"><span>${look.label}</span><small>${look.hint}</small></div>
                <div class="starkit-dd${open ? ' is-open' : ''}">
                    <button type="button" class="starkit-dd-btn" data-toggle="${look.key}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${look.label}: ${theme.name}">
                        ${starkitSwatch(current)}<span class="starkit-dd-name">${theme.name}</span><i class="fa-solid fa-chevron-down starkit-dd-chev" aria-hidden="true"></i>
                    </button>
                    <div class="starkit-dd-menu" role="listbox" aria-label="${look.label}"${open ? '' : ' hidden'}>${options}</div>
                </div>
            </div>`;
        }).join('');
    };
    box.addEventListener('click', event => {
        const toggle = event.target.closest('.starkit-dd-btn');
        if (toggle) {
            openKey = openKey === toggle.dataset.toggle ? null : toggle.dataset.toggle;
            paint();
            box.querySelector('.starkit-dd.is-open .starkit-dd-opt.is-on')?.focus();
            return;
        }
        const option = event.target.closest('.starkit-dd-opt');
        if (option) {
            openKey = null;
            setStarkitLook(option.dataset.key, option.dataset.value);
            box.querySelector(`.starkit-dd-btn[data-toggle="${option.dataset.key}"]`)?.focus();
        }
    });
    box.addEventListener('keydown', event => {
        if (event.key === 'Escape' && openKey) {
            const key = openKey;
            openKey = null;
            paint();
            box.querySelector(`.starkit-dd-btn[data-toggle="${key}"]`)?.focus();
            event.stopPropagation();
        }
    });
    // A tap anywhere else closes an open list. The tap that opened it redraws the button, so
    // a target no longer in the page is that same tap.
    document.addEventListener('click', event => {
        if (openKey && event.target.isConnected && !box.contains(event.target)) { openKey = null; paint(); }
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
        startThinkingWindow();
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
