#!/usr/bin/env node
// Works out the next version from the commit subjects of a push to master.
// A release is asked for by a marker at the START of a commit subject:
//
//   !fix    1.4.2 -> 1.4.3
//   !feat   1.4.2 -> 1.5.0
//   !major  1.4.2 -> 2.0.0
//   !patch  1.4.2 -> 1.4.2   no bump: rebuild that version in place
//
// Only X.Y.Z versions exist: Chrome's manifest "version" cannot carry a pre-release suffix.
// When several pushed commits carry markers the strongest wins, in the order of MARKERS.
// Full rules: docs/RELEASE.md.
//
//   node scripts/release-version.mjs --current 1.0.0 --subject "!fix: crash on load"

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const MARKERS = ['major', 'feat', 'fix', 'patch']
const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)$/
const MARKER_RE = /^\s*!(major|feat|fix|patch)(?![a-z0-9])(?:\([^)]*\))?/i

export function parseVersion(version) {
  const m = VERSION_RE.exec(String(version).trim())
  if (!m) throw new Error(`Invalid version '${version}'. Expected X.Y.Z.`)
  return { major: +m[1], minor: +m[2], patch: +m[3] }
}

// The release flow's own commits (chore(release): vX) never start with `!`, so they are not markers.
export function detectMarker(subjects) {
  const found = new Set(subjects.map((s) => MARKER_RE.exec(s)?.[1].toLowerCase()))
  return MARKERS.find((marker) => found.has(marker)) ?? ''
}

export function nextVersion(current, marker) {
  const { major, minor, patch } = parseVersion(current)
  switch (marker) {
    case 'major': return `${major + 1}.0.0`
    case 'feat': return `${major}.${minor + 1}.0`
    case 'fix': return `${major}.${minor}.${patch + 1}`
    case 'patch': return `${major}.${minor}.${patch}`
    default: throw new Error(`Unknown marker '${marker}'.`)
  }
}

function main(argv) {
  const arg = (name) => (argv.includes(name) ? (argv[argv.indexOf(name) + 1] ?? '') : '')
  const file = arg('--subjects-file')
  const subjects = (file ? readFileSync(file, 'utf8') : arg('--subject')).split('\n')
  const marker = detectMarker(subjects)
  if (!marker) return console.log('release=false')
  console.log(['release=true', `marker=${marker}`, `version=${nextVersion(arg('--current'), marker)}`].join('\n'))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2))
