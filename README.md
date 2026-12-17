# YouTube Customizer

Chrome extension (Manifest V3, Chrome 111+) that tunes YouTube's layout and player.

## Settings

**Layout**

| Setting | Range |
|---|---|
| Videos per row | YouTube default, 1–8 |
| Videos per row (channel pages) | YouTube default, 1–8 |
| Shorts per row | YouTube default, 1–6 |
| Shorts per row (channel pages) | YouTube default, 1–8 |

**Hide**

- Shorts everywhere: shelves, Shorts in feeds/search/watch sidebar, sidebar entry, channel Shorts tab, search filter chip.
- Open Shorts in the normal video player (`/shorts/<id>` goes to `/watch?v=<id>`).
- Channel Releases tab, live chat, comments.
- End screens and info cards, related videos next to the player, topic chips on the home page.

**Player**

- Default speed (0.25x–4x) and default quality (144p–4K, falls back to the best lower one).
- Turn off autoplay.
- Volume boost, 1x–10x.
- Speed badge: a translucent label above the seekbar shows the current speed whenever it is not 1x, and hides with the player controls.
- Keyboard shortcuts on the watch page (can be turned off):

| Keys | Action |
|---|---|
| `[` / `]` | Speed down / up by 0.25x (0.25x–16x) |
| `\` | Reset to the default speed |
| `Shift`+`L` | Loop the whole video |
| `Shift`+`A` | A-B loop: set start, set end, turn off |
| `Shift`+`S` | Save a PNG screenshot of the current frame |

**Appearance**

- Cinema mode: dims the page while a video plays.
- Wide player: theater mode fills the window height.
- Dark theme variants: pure black (OLED), dim blue-grey, midnight blue. Needs YouTube's dark appearance.
- Custom progress bar colour.
- Video brightness, contrast and saturation.

Changes apply immediately to open YouTube tabs.

## Install (unpacked)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Click the extension icon (or its **Details > Extension options**) to change settings.

After pulling changes, click the reload icon on the extension card and refresh YouTube tabs.

## Development

```sh
npm test   # unit tests for src/settings.js (Node 18+, no dependencies)
```

- `src/settings.js`: settings schema, validation, CSS builder and small pure helpers. Shared by every script and the tests.
- `src/content.js`: isolated-world content script. Injects the generated `<style>`, applies the theme, redirects Shorts, and forwards settings to `player.js`.
- `src/player-helpers.js`: pure helpers for `player.js` (page world only; Chrome injects a file once per page, so no file may be listed for both worlds).
- `src/player.js`: page-world (`"world": "MAIN"`) script that uses YouTube's player API for speed, quality, autoplay, volume boost, loop and screenshots.
- `options/`: settings page, also used as the toolbar popup.

## Known limits

- Home shelves of Shorts render at most 6 items, so "Shorts per row" on the home page tops out there.
- With a custom videos-per-row on the home page, the row just before a section (news, playlists) can end short, because YouTube places sections by its own per-row count.
- The Releases tab, the sidebar Shorts entry and the search Shorts chip match English UI labels.
- Volume boost routes the video's sound through Web Audio. Chrome may keep that silent until you click or press a key on the page, and the routing stays until the tab is reloaded.
- Dark theme variants swap YouTube's dark colours by value; a YouTube redesign with new colours needs a palette update in `src/settings.js`.
