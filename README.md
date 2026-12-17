<img src="branding/app-icon.svg" alt="YouTube Customizer logo" width="72" />

# YouTube Customizer

![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![Chrome 111+](https://img.shields.io/badge/Chrome-111%2B-informational)
![JavaScript](https://img.shields.io/badge/code-JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No build step](https://img.shields.io/badge/build%20step-none-success)
![Dependencies](https://img.shields.io/badge/dependencies-none-success)
![Tests](https://img.shields.io/badge/tests-node%3Atest-339933?logo=nodedotjs&logoColor=white)
![Privacy](https://img.shields.io/badge/data%20collected-none-success)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

A Chrome extension that tunes YouTube to how you watch it. Pick how many videos
and Shorts sit in a row, remove Shorts and other clutter, set a default speed and
quality, boost the volume, loop a section, save a screenshot and restyle the
page. Plain JavaScript, no build step and no dependencies. Everything runs in
your browser and nothing is sent anywhere.

- **Layout**: 1 to 8 videos per row on the home and subscription pages and on channels, and its own count for Shorts, each one defaulting to YouTube's layout
- **Hide Shorts everywhere**: the home shelf, Shorts mixed into feeds, search and the watch sidebar, the sidebar entry, the channel tab and the search filter. What is left is a clean long-video feed with no gaps
- **Open Shorts in the normal player**: a Short opens as a regular video, with the seekbar and speed controls
- **Hide the rest**: the channel Releases tab, live chat, comments, end screens and info cards, related videos beside the player, and the topic chips on the home page
- **Player defaults**: a speed from 0.25x to 4x and a quality from 144p to 4K for every video, and autoplay turned off. They apply again on each new video, and ads are skipped
- **Speed badge**: a translucent label above the seekbar shows the speed whenever it is not 1x, and fades with the player controls
- **Keyboard shortcuts**: step the speed from 0.25x up to 16x, loop the video, loop a section (A-B) and save a PNG of the current frame
- **Volume boost** up to 10x
- **Look**: cinema mode that dims the page while a video plays, a wide player that fills the window in theater mode, three dark themes (pure black, dim blue-grey, midnight blue), a custom progress bar colour, and video brightness, contrast and saturation
- Changes apply at once to every open YouTube tab, and your settings sync with your Chrome profile

Not affiliated with or endorsed by YouTube or Google. YouTube is a trademark of Google LLC.

## How it fits together

```mermaid
flowchart LR
    subgraph Browser["Chrome"]
        Opts["Settings page<br/>options/"]
        Store[("chrome.storage.sync")]
        subgraph Tab["youtube.com tab"]
            Content["content.js<br/>isolated world"]
            Player["player.js<br/>page world"]
            Page["YouTube page<br/>styles and DOM"]
            API["#movie_player API"]
        end
    end
    Shared["settings.js<br/>schema, validation, CSS builder"]

    Opts -->|save| Store
    Store -->|change event| Content
    Content -->|"one injected style,<br/>theme, Shorts redirect"| Page
    Content -->|"settings as JSON<br/>in a DOM event"| Player
    Player --> API
    Shared -.-> Opts
    Shared -.-> Content
```

`settings.js` holds one typed schema, so the settings page, the content script and
the tests all validate a setting the same way. `content.js` turns the settings into
a single injected stylesheet. `player.js` runs in the page's own JavaScript world,
where it can call YouTube's player, and gets its settings from `content.js` as a
string in a DOM event.

## Screenshots

<p align="center">
  <img src="docs/screenshots/settings.png" alt="The settings page" width="360" />
</p>

The settings page opens from the toolbar icon and from the extension's options.

## Install

The extension is not on the Chrome Web Store yet, so it is installed locally in Chrome's developer mode.

### From a release

1. Download `youtube-customizer-vX.Y.Z.zip` from the [latest release](https://github.com/aiyu-ayaan/youtube-customizer/releases/latest) and unzip it. Keep the folder: Chrome loads the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder, the one with `manifest.json`.
4. Click the puzzle icon in the toolbar, pin **YouTube Customizer** and click it for the settings.

To update, unzip the new release over the old folder, click the reload icon on the extension's card in `chrome://extensions`, and refresh your YouTube tabs. Your settings stay.

### From source

1. Clone this repository.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the clone.

After pulling changes, click the reload icon on the extension card and refresh your YouTube tabs.

## Requirements

- Chrome 111 or newer, or another Chromium browser with Manifest V3 support.
- Node 18 or newer, only to run the tests.

## Settings

**Layout**

| Setting | Range |
|---|---|
| Videos per row | YouTube default, 1 to 8 |
| Videos per row (channel pages) | YouTube default, 1 to 8 |
| Shorts per row | YouTube default, 1 to 6 |
| Shorts per row (channel pages) | YouTube default, 1 to 8 |

**Hide**

| Setting | What it removes |
|---|---|
| Hide Shorts everywhere | Shelves, Shorts in feeds, search and the watch sidebar, the sidebar entry, the channel tab, the search filter |
| Open Shorts in the normal video player | Nothing; `/shorts/<id>` opens as `/watch?v=<id>` |
| Hide channel Releases tab | The Releases tab on channels |
| Hide live chat | Chat beside a live stream |
| Hide comments | The comments section |
| Hide end screens and info cards | The cards that cover the end of a video |
| Hide related videos | The video list beside the player |
| Hide topic chips | The topic filter row on the home page |

**Player**

| Setting | Range |
|---|---|
| Default speed | YouTube default, 0.25x to 4x |
| Default quality | YouTube default, 144p to 4K (the best lower one when a video has no such level) |
| Turn off autoplay | On or off |
| Volume boost | 1x to 10x |
| Keyboard shortcuts | On or off |

**Appearance**

| Setting | Range |
|---|---|
| Cinema mode | On or off |
| Wide player | On or off |
| Dark theme | YouTube default, pure black (OLED), dim blue-grey, midnight blue |
| Custom progress bar colour | Any colour |
| Brightness, contrast, saturation | 0% to 200% each |

The dark themes need YouTube's dark appearance.

## Keyboard shortcuts

They work on the watch page, can be turned off in the settings, and are ignored while you type.

| Keys | Action |
|---|---|
| `[` / `]` | Speed down / up by 0.25x (0.25x to 16x) |
| `\` | Reset to the default speed |
| `Shift` + `L` | Loop the whole video |
| `Shift` + `A` | A-B loop: set the start, set the end, turn it off |
| `Shift` + `S` | Save a PNG of the current frame |

## Privacy

- The only permission is `storage`, and the extension runs only on `https://www.youtube.com/*`.
- Settings live in `chrome.storage.sync`, so Chrome syncs them with your Google account like any other extension's settings.
- No analytics, no tracking, no network requests of its own.
- Full text: [Privacy Policy](https://me.aiyu.co.in/youtube-customizer/privacy-policy) and [Terms and Conditions](https://me.aiyu.co.in/youtube-customizer/terms-and-conditions).

## Run in development

```sh
npm test   # unit tests for the settings, the player helpers and the release scripts
```

There is nothing to build. Load the folder as described in [Install](#install), edit a file, reload the extension and refresh YouTube.

- `src/settings.js`: the settings schema, validation, the CSS builder and the dark-theme palette swap. Shared by every script and the tests.
- `src/content.js`: the isolated-world content script. Injects the generated style, applies the theme, redirects Shorts and forwards the settings to `player.js`.
- `src/player-helpers.js`: pure helpers for `player.js`. Chrome injects a file only once per page, so no file may be listed for both worlds; a test checks that.
- `src/player.js`: the page-world (`"world": "MAIN"`) script for speed, quality, autoplay, volume boost, loop, screenshots, shortcuts and the speed badge.
- `options/`: the settings page, also used as the toolbar popup.
- `branding/` and `icons/`: the logo files and the extension's PNG icons.
- `scripts/` and `.github/workflows/release.yml`: the release automation, see [Releases](#releases).

## Known limits

- The home page's Shorts shelf loads at most 6 items, so "Shorts per row" tops out at 6 there.
- With a custom videos-per-row on the home page, the row just before a section (news, playlists) can end short, because YouTube places sections by its own per-row count.
- The Releases tab, the sidebar Shorts entry and the search Shorts filter match English labels, so they stay visible when YouTube is set to another language.
- Volume boost sends the video's sound through Web Audio. Chrome may keep it silent until you click or press a key on the page, and the routing stays until the tab is reloaded.
- The dark themes swap YouTube's dark colours by value. A YouTube redesign with new colours needs a palette update in `src/settings.js`.
- Speeds above 4x work, but YouTube's own speed menu does not list them.

## Releases

A release is a zip of the extension on the [Releases](https://github.com/aiyu-ayaan/youtube-customizer/releases) page. A commit subject on `master` that starts with `!fix`, `!feat` or `!major` opens a release PR that bumps the version and writes the CHANGELOG entry. Merging that PR builds the zip, tags the version and publishes the release. The marker rules, the manual steps and the one repository setting it needs are in [`docs/RELEASE.md`](docs/RELEASE.md). The history of changes is in [`CHANGELOG.md`](CHANGELOG.md).

## Branding

The logo is a grid of tiles in which one tile plays. Indigo `#4F46E5` and amber `#FBBF24` are the brand colours. `branding/` holds the colour, reversed, black and white logos, the app icon, and a heavier cut of the app icon for 16 and 32 px.

## License

MIT, see [LICENSE](LICENSE). Use of the extension is also covered by the [Terms and Conditions](https://me.aiyu.co.in/youtube-customizer/terms-and-conditions).

## Tests

```sh
npm test
```

The tests cover the settings schema and its limits, every CSS rule the builder produces, the theme swap, the Shorts redirect path, the speed and quality helpers, the release version rules and scripts, and that the manifest never lists a file for both worlds and only references files that exist.
