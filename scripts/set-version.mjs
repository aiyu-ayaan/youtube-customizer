#!/usr/bin/env node
// Writes one version into manifest.json and package.json, keeping their formatting.
//
//   node scripts/set-version.mjs 1.0.1

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const version = process.argv[2]

if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('Usage: node scripts/set-version.mjs X.Y.Z')
  process.exit(1)
}

for (const name of ['manifest.json', 'package.json']) {
  const file = join(root, name)
  const json = JSON.parse(readFileSync(file, 'utf8'))
  json.version = version
  writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
  console.log(`${name} -> ${version}`)
}
