# YouTube Customizer

Chrome extension (Manifest V3) that tunes YouTube's layout.

## Settings

| Setting | Range |
|---|---|
| Videos per row | YouTube default, 1–6 |
| Videos per row (channel pages) | YouTube default, 1–8 |
| Shorts per row | YouTube default, 1–6 |
| Shorts per row (channel pages) | YouTube default, 1–8 |
| Hide Shorts | Shelves, Shorts in feeds/search/watch sidebar, sidebar entry, channel Shorts tab, search filter chip |
| Hide Releases | Channel "Releases" tab |
| Hide live chat | Watch page chat |
| Hide comments | Watch page comments |

Changes apply immediately to open YouTube tabs.

## Install (unpacked)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Click the extension icon (or its **Details > Extension options**) to change settings.

## Development

```sh
npm test   # unit tests for src/settings.js (Node 18+, no dependencies)
```

- `src/settings.js`: defaults, limits, and the CSS builder. Shared by the content script, the options page and the tests.
- `src/content.js`: injects the generated `<style>` on youtube.com and updates it when settings change.
- `options/`: settings page, also used as the toolbar popup.

## Known limits

- Home shelves of Shorts render at most 6 items, so "Shorts per row" on the home page tops out there.
- With a custom videos-per-row on the home page, the row just before a section (news, playlists) can end short, because YouTube places sections by its own per-row count.
- The Releases tab, the sidebar Shorts entry and the search Shorts chip match English UI labels.
