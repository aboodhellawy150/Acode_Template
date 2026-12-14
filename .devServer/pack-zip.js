/* eslint-disable no-console */
// Builds dist.zip: the file you install in Acode.
//
// Layout: plugin.json at the root, the built bundle at the path "main" names,
// plus the icon, the readme and anything listed in plugin.json's "files".
// The zip is written to a temporary name first, so a failure never leaves a
// half-written dist.zip behind.
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const zipPath = path.join(root, 'dist.zip');
const tmpPath = `${zipPath}.tmp`;
const MAX_ICON_BYTES = 50 * 1024;
// Set by the webpack hook, which only packs after a successful compile.
const FROM_BUILD = process.argv.includes('--built-now');

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

function readJson(file) {
  let raw;

  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    fail(`Cannot read ${path.basename(file)}: ${error.message}`);
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    fail(`${path.basename(file)} is not valid JSON: ${error.message}`);
  }
}

function newestMtime(dir) {
  let newest = 0;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      newest = Math.max(newest, newestMtime(full));
      continue;
    }

    newest = Math.max(newest, fs.statSync(full).mtimeMs);
  }

  return newest;
}

const plugin = readJson(path.join(root, 'plugin.json'));

for (const field of ['id', 'name', 'version', 'main']) {
  if (!plugin[field]) {
    fail(`plugin.json is missing the required "${field}" field.`);
  }
}

// webpack writes the bundle into dist/, so "main" names where the file sits
// inside the zip while the source of it lives in dist/.
const mainSource = path.join(distDir, path.basename(plugin.main));

if (!fs.existsSync(mainSource)) {
  fail(`The built bundle ${path.relative(root, mainSource)} is missing. Run the build first.`);
}

// A build records when it last packaged. If src/ is newer than that record,
// someone changed the code and ran the packer by hand without building, which
// would ship the previous bundle under a new version number.
const srcDir = path.join(root, 'src');
const stampPath = path.join(distDir, '.build-stamp');

if (!FROM_BUILD && fs.existsSync(srcDir) && fs.existsSync(stampPath)) {
  const stamped = Number(fs.readFileSync(stampPath, 'utf8'));
  const newestSrc = newestMtime(srcDir);

  if (Number.isFinite(stamped) && newestSrc > stamped) {
    fail('src/ changed after the last build. Run the build again instead of packaging the old bundle.');
  }
}

const entries = new Map();

function add(zipName, sourcePath, label) {
  if (entries.has(zipName)) {
    fail(`${label} and ${entries.get(zipName).label} would both be written to "${zipName}" in the zip.`);
  }

  if (!fs.existsSync(sourcePath)) {
    fail(`${label} is missing: ${path.relative(root, sourcePath)}`);
  }

  entries.set(zipName, { sourcePath, label });
}

add('plugin.json', path.join(root, 'plugin.json'), 'plugin.json');
add(plugin.main, mainSource, `the built bundle for "main": ${plugin.main}`);

const icon = plugin.icon || 'icon.png';
add(icon, path.join(root, icon), 'the icon');

const iconSize = fs.statSync(path.join(root, icon)).size;

if (iconSize > MAX_ICON_BYTES) {
  fail(`The icon is ${Math.round(iconSize / 1024)} KB. Acode only shows icons up to 50 KB.`);
}

const readme = plugin.readme || 'readme.md';
add(readme, path.join(root, readme), 'the readme');

if (plugin.changelogs) {
  add(plugin.changelogs, path.join(root, plugin.changelogs), 'the changelog');
}

for (const extra of plugin.files || []) {
  add(extra, path.join(root, extra), `"${extra}" from plugin.json "files"`);
}

const zip = new JSZip();

for (const [zipName, entry] of entries) {
  zip.file(zipName, fs.readFileSync(entry.sourcePath));
}

zip
  .generateNodeStream({ type: 'nodebuffer', streamFiles: true })
  .pipe(fs.createWriteStream(tmpPath))
  .on('error', (error) => {
    fail(`Could not write dist.zip: ${error.message}`);
  })
  .on('finish', () => {
    fs.renameSync(tmpPath, zipPath);
    fs.writeFileSync(stampPath, String(Date.now()));
    console.log(`\n✅ dist.zip written: ${[...entries.keys()].join(', ')}`);
  });
