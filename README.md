# Mobile UI Tweaks

A SillyTavern extension that makes parts of SillyTavern easier to use on a phone. It is part of the Starkit family, alongside Selective Chat Export, Preset & Chat Search and Mobile Text Shortcuts, and the Starkit Hangar (https://github.com/aware-maybe/Starkit-Hangar) can install and update it for you.

There are three tweaks, each with its own switch. All three only change layout and sizes. They never set a colour, background or font, so SillyTavern keeps your theme exactly as it is. Normally they only apply on screens 1000px wide or less, which is where SillyTavern switches to its own phone layout; turn on "Use on every screen" to have them everywhere.

## Lorebook editor

This rearranges the World Info / Lorebook editor. The lorebook picker gets its own full-width line with the Create, Import, Export, Rename, Duplicate and Delete buttons spread out underneath it. Search and sort share the next line, and the entry buttons sit evenly across the line below. Pagination wraps instead of running off the edge.

Each entry's header is laid out in three short rows instead of one squeezed row. The first holds the open/close chevron, the on/off switch, the title and the status picker, so the title has nearly the whole width of the screen. The second holds position, depth, order and trigger % as four even columns with their labels on top. The third holds the drag handle on the left and move, duplicate and delete on the right. A closed entry is about 140px tall on a 360px-wide phone, where SillyTavern's own phone layout makes it about 245px.

Inside an open entry, the primary keywords, logic and optional filter are stacked full width, the per-entry overrides sit two to a row, the content box is taller, and the inclusion group, timing fields and filters are arranged so nothing runs off the side.

While the lorebook tweak is on, a "Lorebook options" submenu under its switch opens and closes. "Bigger tap targets" makes the buttons, switches, checkboxes and drag handles larger. "Stop iPhone and iPad zooming in on fields" sets lorebook fields to 16px text, which is the size below which Safari zooms the page when you tap a field; it only does anything on iOS. "Open one entry at a time" closes the other entries when you open one and scrolls the one you opened to the top.

## Chat box

On screens 450px wide or less, SillyTavern squeezes the buttons on each side of the chat box into a column one icon wide, so the ☰ button and the extensions wand stack on top of each other, and so do impersonate, continue and send. That makes the bar about 104px tall with buttons about 31 by 35px. This tweak puts each group of buttons in a row instead.

While the chat box tweak is on, a "Chat box options" submenu under its switch opens and closes. "Buttons" chooses the layout: "In one row under the text box" (the default) gives the text box the full width and puts ☰ and the wand on the left and the send buttons on the right underneath it; "In one row on each side of the text box" keeps everything on one line; "Where SillyTavern puts them" leaves the layout alone. "Bigger buttons" makes those buttons at least 44px square. "Roomier menus" gives the rows of the ☰ menu and the wand menu a 44px height so they are easier to tap, and keeps both menus inside the screen. "Stop iPhone and iPad zooming in on the chat box" sets the chat box text to 16px so Safari does not zoom the page when you tap it; it only does anything on iOS.

## Thinking window

When a model thinks before it answers, SillyTavern shows the thoughts in a block above the reply that grows longer with every line. To read them you scroll down after them, and to reach the reply or close the block you scroll back up or all the way down. This tweak keeps the thoughts in a box that stays the same height while they come in and scrolls inside itself, so the reply below it stays in the same place.

While the AI is thinking, the box keeps scrolling to the newest line. Scroll up in the box to read something earlier and it stops following; scroll back to the bottom and it follows again. Tap the box, or the expand button beside the copy button, to open the thoughts in a full-screen window. That window keeps updating while the AI is still thinking, starts on the newest line, and has a Close button at the bottom. A tap that selects text or lands on a link does not open it.

While the thinking tweak is on, a "Thinking options" submenu under its switch opens and closes. "Box height" chooses Short (about 5 lines), Medium (about 9 lines, the default) or Tall (about 14 lines). "Follow the newest thoughts" turns the following on or off, in the box and in the full-screen window. "Tap the thoughts to open them" can be turned off if you would rather only the expand button opened the window.

## Look

Like every Starkit extension, the settings panel has three looks. Space Age, the default, is a retro '72 style with sunset stripes and the Righteous and Space Mono fonts. Cosmic Arcade is neon mint, magenta and yellow on near-black, with Silkscreen pixel type, Space Grotesk text, square corners, hard drop shadows and faint CRT scanlines. Classic follows your SillyTavern theme. The fonts are bundled in `fonts/` so they work offline (SIL Open Font License, see `fonts/OFL.txt`). The Look dropdown at the bottom of the settings changes this extension only; the same dropdown in the Starkit Hangar changes every Starkit extension at once and replaces the choice made here.

Other Starkit extensions also have a second dropdown, "Outside the panel", for things they draw elsewhere in SillyTavern, such as a search bar or a shortcut bar. This extension draws nothing of its own outside its settings, and its tweaks keep your theme, so it only has the settings panel dropdown.

## Installing

In SillyTavern open Extensions, choose "Install extension", and paste this link:

https://github.com/aware-maybe/Sillytavern-Ui-tweaks

Alternatively, install it from the Starkit Hangar, or copy this folder into `data/<your-user>/extensions/` inside your SillyTavern folder (or `public/scripts/extensions/third-party/` to share it with every user) and reload.

This extension used to be called Lorebook Mobile. If you had it installed under that name, your lorebook choices carry over the first time Mobile UI Tweaks loads.

## Settings

The choices are saved in your SillyTavern settings under `extensionSettings.mobile_ui_tweaks`, and the look under `extensionSettings.starkit.ships.mut`.

## Files

`index.js` decides when each tweak applies, draws the settings panel from `settings.html`, and handles the Look dropdown. `style.css` holds the settings panel's looks and the three tweaks; the tweaks are scoped under `body.mut-lb-active`, `body.mut-chat-active` and `body.mut-th-active` so they never touch anything else.
