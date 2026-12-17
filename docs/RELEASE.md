# Releasing

A release is a zip of the extension on a GitHub Release. For now the extension is
installed locally in Chrome's developer mode; it is not on the Chrome Web Store.

## Install a release (local, developer mode)

1. Open the [Releases](https://github.com/aiyu-ayaan/youtube-customizer/releases) page and download `youtube-customizer-vX.Y.Z.zip`.
2. Unzip it and keep the folder. Chrome loads the extension from that folder, so do not delete it.
3. Open `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and pick the unzipped folder, the one that contains `manifest.json`.
5. Open YouTube, click the puzzle icon in the toolbar, pin **YouTube Customizer** and click it for the settings.

Check the download with `sha256sum -c SHA256SUMS.txt` (the file is on the release).

### Update

1. Download the new zip and unzip it over the old folder, or into a new one.
2. On `chrome://extensions`, click the reload icon on the extension's card. If you used a new folder, remove the old card and **Load unpacked** again.
3. Refresh your YouTube tabs.

Your settings stay: they live in Chrome's synced storage, not in the folder.

## Cut a release

Put a marker at the **start** of a commit subject on `master`:

| Marker | Example | Meaning |
|---|---|---|
| `!fix` | `1.4.2` to `1.4.3` | Bug fixes |
| `!feat` | `1.4.2` to `1.5.0` | New features |
| `!major` | `1.4.2` to `2.0.0` | Breaking changes |
| `!patch` | stays `1.4.2` | Rebuild the released version in place |

```sh
git commit -m "!feat: add a pause-on-blur option"
git push
```

Only X.Y.Z versions exist: Chrome's manifest `version` cannot carry a pre-release suffix
like `-alpha.1`. A marker in the middle of a subject does nothing, and the strongest marker
wins when a push carries several.

The flow has two steps:

```mermaid
flowchart LR
    A["push to master<br/>with !fix, !feat or !major"] --> B["Release PR<br/>version + CHANGELOG"]
    B -->|merge| C["tests, zip, checksum"]
    C --> D["tag + GitHub Release"]
    E["push without a marker"] --> F["tests only"]
```

1. **Release PR.** The workflow bumps `manifest.json` and `package.json` and writes a `CHANGELOG.md` entry from the commit subjects since the last tag. Edit the entry in the PR branch if it reads badly. Nothing is built yet.
2. **Merge the PR.** That merge is the release: the tests run, `manifest.json` goes at the root of the zip with `src/`, `options/`, `icons/` and `LICENSE`, and the tag, the Release, the zip and `SHA256SUMS.txt` are published. The release notes are the CHANGELOG entry plus the install steps above.

Every other push to `master` only runs the tests.

### One-time repository setting

The release PR is opened by GitHub Actions. Turn on **Settings > Actions > General > Allow GitHub Actions to create and approve pull requests**, or add a `RELEASE_TOKEN` secret (a personal access token with `contents` and `pull requests` write access).

### By hand

Run the **Release** workflow from the Actions tab with mode `pr` (open the release PR), `release` (publish the version `master` carries, to retry a failed release) or `patch` (rebuild the released version).

To release without Actions, from the repository root:

```sh
node scripts/set-version.mjs 1.0.1                 # manifest.json and package.json
# add a "## v1.0.1 (YYYY-MM-DD)" entry to CHANGELOG.md, then commit and push
npm test
zip -r -X dist/youtube-customizer-v1.0.1.zip manifest.json src options icons LICENSE
(cd dist && sha256sum youtube-customizer-v1.0.1.zip > SHA256SUMS.txt)
gh release create v1.0.1 dist/youtube-customizer-v1.0.1.zip dist/SHA256SUMS.txt \
  --title v1.0.1 --notes-file notes.md --latest
```

Add `[skip ci]` to the version-bump commit message so the workflow does not also release it.
