// Loads the built bundle with stubbed Acode hosts and checks that it runs.
// Run it with: npm test  (which builds first, so the bundle is never stale)
//
// The bundle is loaded three times, each in its own fresh context, because the
// whole point of 1.0.1 is that it behaves on an Acode build without the
// "commands" module:
//
//   1. recent Acode  - commands API and settings module both present
//   2. older Acode   - no "commands" module (before about 1.12), settings present
//   3. no modules    - neither one, so the plugin must run on its defaults
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const bundlePath = path.join(root, 'dist', 'main.js');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));

if (!fs.existsSync(bundlePath)) {
  console.error('dist/main.js is missing. Run `npm run build` first, or use `npm test`.');
  process.exit(1);
}

const bundleSource = fs.readFileSync(bundlePath, 'utf8');

// A fresh Acode stand-in per run. `withCommands` and `withSettings` decide which
// modules the fake Acode hands back; a module the plugin asks for that this host
// does not have comes back undefined, which is exactly what an older Acode does.
function makeHost({ withCommands, withSettings, stored }) {
  const calls = { commands: [], removed: [], toasts: [], settingsUpdates: 0 };

  const appSettings = withSettings
    ? {
        value: stored ? { [manifest.id]: { ...stored } } : {},
        update() {
          calls.settingsUpdates++;
        },
      }
    : undefined;

  const commandsApi = withCommands
    ? {
        addCommand(descriptor) {
          calls.commands.push(descriptor);
        },
        removeCommand(name) {
          calls.removed.push(name);
        },
      }
    : undefined;

  const sandbox = {
    acode: {
      setPluginInit(id, init, settings) {
        calls.initId = id;
        calls.init = init;
        calls.settings = settings;
      },
      setPluginUnmount(id, unmount) {
        calls.unmountId = id;
        calls.unmount = unmount;
      },
      require(name) {
        if (name === 'settings') return appSettings;
        if (name === 'commands') return commandsApi;

        throw new Error(`The plugin asked for a module this test does not stub: ${name}`);
      },
    },
    console: { log() {}, warn() {}, error() {} },
    setTimeout,
    clearTimeout,
    toast(message, duration) {
      calls.toasts.push([message, duration]);
    },
  };

  const context = vm.createContext(sandbox);
  sandbox.window = sandbox;

  vm.runInContext(bundleSource, context, { filename: 'dist/main.js' });

  return { calls, appSettings };
}

const initArgs = [
  'https://example.test/plugin',
  { innerHTML: '' },
  { cacheFileUrl: 'https://example.test/plugin/cache', cacheFile: null },
];

const passed = [];
let checksRun = 0;

function ok(scenario, label) {
  checksRun++;
  passed.push(`${scenario}: ${label}`);
}

// 1. Recent Acode: the palette command is registered, runs and is removed.
async function recentAcode() {
  const name = 'recent Acode (commands + settings)';
  const { calls } = makeHost({ withCommands: true, withSettings: true });

  assert.strictEqual(calls.initId, manifest.id, 'init id matches plugin.json');
  assert.strictEqual(calls.unmountId, manifest.id, 'unmount id matches plugin.json');
  assert.strictEqual(typeof calls.init, 'function');
  assert.strictEqual(typeof calls.unmount, 'function');
  ok(name, 'registers init and unmount under the manifest id');

  // Array.from keeps this a comparison of values: the rows are built inside the
  // bundle's own context, so their arrays are from another realm.
  assert.deepStrictEqual(
    Array.from(calls.settings.list, (row) => row.key),
    ['enabled', 'message', 'toastDuration'],
  );
  ok(name, 'offers the settings page with the documented keys');

  await calls.init(...initArgs);
  assert.strictEqual(calls.commands.length, 1, 'exactly one command registered');
  assert.strictEqual(calls.commands[0].name, 'plugin-modded.show-message');
  assert.strictEqual(typeof calls.commands[0].exec, 'function');
  assert.strictEqual(calls.toasts.length, 0, 'init shows no toast when the command exists');
  ok(name, 'init registers plugin-modded.show-message and shows no toast');

  calls.commands[0].exec();
  assert.deepStrictEqual(calls.toasts.at(-1), ['Hello from Plugin Modded', 3000]);
  ok(name, 'the command shows the default message');

  calls.settings.cb('message', 'رسالة من الإعدادات');
  calls.settings.cb('toastDuration', '5000');
  calls.commands[0].exec();
  assert.deepStrictEqual(calls.toasts.at(-1), ['رسالة من الإعدادات', 5000]);
  ok(name, 'a changed message and duration reach the toast');

  calls.settings.cb('enabled', false);
  calls.commands[0].exec();
  assert.match(calls.toasts.at(-1)[0], /turned off/);
  ok(name, 'turning the plugin off short-circuits the command');

  calls.unmount();
  assert.deepStrictEqual(calls.removed, ['plugin-modded.show-message']);
  ok(name, 'unmount removes the command it added');
}

// 2. Older Acode: no "commands" module. Init must not throw, one toast with the
//    configured message, and destroy must not throw.
async function olderAcode() {
  const name = 'older Acode (no commands module)';
  const configured = { enabled: true, message: 'مرحبا من الإعدادات', toastDuration: '5000' };
  const { calls } = makeHost({ withCommands: false, withSettings: true, stored: configured });

  await calls.init(...initArgs);
  assert.strictEqual(calls.commands.length, 0, 'nothing could be registered');
  assert.deepStrictEqual(calls.toasts, [['مرحبا من الإعدادات', 5000]], 'one toast, configured values');
  ok(name, 'init does not throw and shows one toast with the configured message');

  // A reload on the same build: the disabled setting must be respected.
  calls.settings.cb('enabled', false);
  await calls.init(...initArgs);
  assert.match(calls.toasts.at(-1)[0], /turned off/);
  assert.strictEqual(calls.toasts.length, 2, 'still one toast per load');
  ok(name, 'the enabled setting is respected on that toast path');

  calls.unmount();
  assert.deepStrictEqual(calls.removed, [], 'no removeCommand call was possible');
  ok(name, 'destroy does not throw and removes nothing');
}

// 3. No settings module either: the plugin runs on its built-in defaults.
async function noModules() {
  const name = 'no commands and no settings module';
  const { calls } = makeHost({ withCommands: false, withSettings: false });

  await calls.init(...initArgs);
  assert.deepStrictEqual(calls.toasts, [['Hello from Plugin Modded', 3000]]);
  ok(name, 'init falls back to the default settings instead of throwing');

  calls.unmount();
  assert.deepStrictEqual(calls.removed, []);
  ok(name, 'destroy does not throw');
}

(async () => {
  // Static check on the built bundle: the 1.0.0 bug was a bare call on whatever
  // require("commands") returned. That shape must not survive the build.
  assert.doesNotMatch(
    bundleSource,
    /require\(\s*["']commands["']\s*\)\s*\.\s*(addCommand|removeCommand)/,
    'the bundle never calls .addCommand/.removeCommand straight on acode.require("commands")',
  );
  ok('bundle', 'no bare require("commands").addCommand call is left in dist/main.js');

  await recentAcode();
  await olderAcode();
  await noModules();

  console.log(`\n${checksRun} checks passed against the built bundle (3 host stubs):`);
  for (const label of passed) console.log(`  ✔ ${label}`);
  console.log('');
})().catch((error) => {
  console.error(`\n✖ Test failed: ${error.message}\n`);
  process.exit(1);
});
