# Lorebook Mobile

A SillyTavern extension that rearranges the World Info / Lorebook editor so it is comfortable to use on a phone. It only changes layout and sizes. It sets no colours, backgrounds or fonts, so the editor keeps your theme exactly as it is.

## What changes

The lorebook picker gets its own full-width line with the Create, Import, Export, Rename, Duplicate and Delete buttons spread out underneath it. Search and sort share the next line, and the entry buttons (new entry, open all, close all, fill memos, apply sorting, refresh) sit evenly across the line below. Pagination wraps instead of running off the edge.

Each entry's header is laid out in three short rows instead of one squeezed row. The first holds the open/close chevron, the on/off switch, the title and the status picker, so the title has nearly the whole width of the screen. The second holds position, depth, order and trigger % as four even columns with their labels on top. The third holds the drag handle on the left and move, duplicate and delete on the right. A closed entry is about 140px tall on a 360px-wide phone, where SillyTavern's own phone layout makes it about 245px.

Inside an open entry, the primary keywords, logic and optional filter are stacked full width. The per-entry overrides (scan depth, case-sensitive, whole words, group scoring, automation ID and so on) sit two to a row. The content box is taller and the four recursion checkboxes wrap neatly above it. The inclusion group gets a full line, with weight, sticky, cooldown and delay two to a row under it, and the character filter and generation triggers each get a full line.

## Settings

The settings are under "Lorebook Mobile" in the Extensions panel. "Mobile lorebook layout" switches the whole thing on or off. "Use on every screen" applies it on wide screens too; without it, the layout only applies at 1000px wide or less, which is where SillyTavern switches to its own phone layout. "Bigger tap targets" makes the buttons, switches, checkboxes and drag handles larger. "Stop iPhone and iPad zooming in on fields" sets lorebook fields to 16px text, which is the size below which Safari zooms the page when you tap a field; it only does anything on iOS. "Open one entry at a time" closes the other entries when you open one and scrolls the one you opened to the top; it is off by default.

The choices are saved in your SillyTavern settings under `extensionSettings.lorebook_mobile`.

## Installing

In SillyTavern open Extensions, choose "Install extension", and paste this link:

https://github.com/aware-maybe/Sillytavern-Ui-tweaks

Alternatively, copy this folder into `data/<your-user>/extensions/` inside your SillyTavern folder (or `public/scripts/extensions/third-party/` to share it with every user) and reload.

## Files

`index.js` decides when the layout applies and draws the settings block. `style.css` holds all of the layout, scoped under `body.lbm-active` so it never touches anything outside the lorebook editor.
