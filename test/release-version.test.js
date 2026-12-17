const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const load = () => import('../scripts/release-version.mjs');

test('nextVersion: fix, feat, major and patch', async () => {
  const { nextVersion } = await load();
  assert.equal(nextVersion('1.4.2', 'fix'), '1.4.3');
  assert.equal(nextVersion('1.4.2', 'feat'), '1.5.0');
  assert.equal(nextVersion('1.4.2', 'major'), '2.0.0');
  assert.equal(nextVersion('1.4.2', 'patch'), '1.4.2');
  assert.equal(nextVersion('0.0.0', 'fix'), '0.0.1');
  assert.throws(() => nextVersion('1.4.2', 'alpha'), /Unknown marker/);
});

test('parseVersion: only X.Y.Z, because Chrome manifest versions cannot carry a suffix', async () => {
  const { parseVersion } = await load();
  assert.deepEqual(parseVersion(' 1.2.3 '), { major: 1, minor: 2, patch: 3 });
  assert.throws(() => parseVersion('1.2.3-alpha.1'), /Invalid version/);
  assert.throws(() => parseVersion('1.2'), /Invalid version/);
});

test('detectMarker: only a marker at the start of a subject counts, strongest wins', async () => {
  const { detectMarker } = await load();
  assert.equal(detectMarker(['docs: nothing']), '');
  assert.equal(detectMarker(['!fix: y', '!feat: x']), 'feat');
  assert.equal(detectMarker(['!patch: rebuild', '!fix: y']), 'fix');
  assert.equal(detectMarker(['chore(release): v1.0.1']), '');
  assert.equal(detectMarker(['fix: mentions !feat in passing']), '');
  assert.equal(detectMarker(['!feature: not a marker']), '');
  assert.equal(detectMarker(['!fix(player): scoped']), 'fix');
  assert.equal(detectMarker(['!FIX : upper case']), 'fix');
});

test('CLI: prints the plan for a subject', () => {
  const script = path.join(__dirname, '..', 'scripts', 'release-version.mjs');
  const run = (...args) => execFileSync('node', [script, ...args], { encoding: 'utf8' }).trim();
  assert.equal(run('--current', '1.0.0', '--subject', 'docs: x'), 'release=false');
  assert.equal(run('--current', '1.0.0', '--subject', '!feat: x'), 'release=true\nmarker=feat\nversion=1.1.0');
});

test('set-version.mjs: writes manifest.json and package.json and refuses junk', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ytc-version-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.copyFileSync(path.join(__dirname, '..', 'scripts', 'set-version.mjs'), path.join(dir, 'scripts', 'set-version.mjs'));
  for (const name of ['manifest.json', 'package.json']) fs.writeFileSync(path.join(dir, name), '{\n  "version": "1.0.0",\n  "name": "x"\n}\n');
  const script = path.join(dir, 'scripts', 'set-version.mjs');
  execFileSync('node', [script, '2.3.4']);
  for (const name of ['manifest.json', 'package.json']) {
    assert.equal(fs.readFileSync(path.join(dir, name), 'utf8'), '{\n  "version": "2.3.4",\n  "name": "x"\n}\n');
  }
  assert.throws(() => execFileSync('node', [script, '2.3'], { stdio: 'pipe' }));
});
