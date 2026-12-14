// Loads the built bundle with a stubbed Acode host and checks that it runs.
// Run it with: npm test  (which builds first, so the bundle is never stale)
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const bundle = path.join(root, 'dist', 'main.js');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));

if (!fs.existsSync(bundle)) {
  console.error('dist/main.js is missing. Run `npm run build` first, or use `npm test`.');
  process.exit(1);
}

// Stand-in for the parts of the Acode app the plugin touches.
const calls = { commands: [], removed: [], toasts: [] };
const appSettings = {
  value: {},
  updates: 0,
  update() {
    this.updates++;
  },
};

global.window = global;
global.toast = (message, duration) => calls.toasts.push([message, duration]);
global.acode = {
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

    if (name === 'commands') {
      return {
        addCommand(descriptor) {
          calls.commands.push(descriptor);
        },
        removeCommand(name) {
          calls.removed.push(name);
        },
      };
    }

    throw new Error(`The plugin asked for a module this test does not stub: ${name}`);
  },
};

require(bundle);

const checks = [];

function check(label, fn) {
  fn();
  checks.push(label);
}

(async () => {
  // 1. The bundle registers itself under the id plugin.json declares.
  check('registers init and unmount under the manifest id', () => {
    assert.strictEqual(calls.initId, manifest.id, 'init id matches plugin.json');
    assert.strictEqual(calls.unmountId, manifest.id, 'unmount id matches plugin.json');
    assert.strictEqual(typeof calls.init, 'function');
    assert.strictEqual(typeof calls.unmount, 'function');
  });

  check('offers a settings page with the documented keys', () => {
    const list = calls.settings.list;
    assert.ok(Array.isArray(list) && list.length > 0, 'settings list exists');
    assert.deepStrictEqual(
      list.map((row) => row.key),
      ['enabled', 'message', 'toastDuration'],
    );
    assert.ok(appSettings.value[manifest.id], 'defaults stored under the plugin id');
  });

  // 2. The init callback runs with the arguments main.js receives from Acode.
  await check('init runs without throwing and registers one command', async () => {
    const $page = { innerHTML: '' };
    await calls.init('https://example.test/plugin', $page, {
      cacheFileUrl: 'https://example.test/plugin/cache',
      cacheFile: null,
    });
    assert.strictEqual(calls.commands.length, 1, 'exactly one command registered');
    assert.strictEqual(typeof calls.commands[0].exec, 'function');
  });

  // 3. The example command works end to end: it reaches the toast.
  check('the example command shows the toast from the settings', () => {
    calls.commands[0].exec();
    assert.deepStrictEqual(calls.toasts.at(-1), ['Hello from Plugin Modded', 3000]);
  });

  // 5. Changing a setting changes what the command does.
  check('a changed message and duration reach the toast', () => {
    calls.settings.cb('message', 'رسالة من الإعدادات');
    calls.settings.cb('toastDuration', '5000');
    calls.commands[0].exec();
    assert.deepStrictEqual(calls.toasts.at(-1), ['رسالة من الإعدادات', 5000]);
  });

  check('turning the plugin off short-circuits the command', () => {
    calls.settings.cb('enabled', false);
    calls.commands[0].exec();
    assert.match(calls.toasts.at(-1)[0], /turned off/);
  });

  // 4. The unmount path runs and removes what init added.
  check('unmount removes the command without throwing', () => {
    calls.unmount();
    assert.deepStrictEqual(calls.removed, [calls.commands[0].name]);
  });

  console.log(`\n${checks.length} checks passed against the built bundle:`);
  for (const label of checks) console.log(`  ✔ ${label}`);
  console.log(`\nToasts seen: ${JSON.stringify(calls.toasts)}\n`);
})().catch((error) => {
  console.error(`\n✖ Test failed: ${error.message}\n`);
  process.exit(1);
});
