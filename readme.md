# Plugin Modded: an Acode plugin template

A small, working Acode plugin template built with webpack. Plain JavaScript, no
class wrapper, no TypeScript: `src/main.js` registers the plugin, `src/initPlugin.js`
holds the code, `src/settings.js` holds the settings page.

It ships one real example so it is not an empty shell: a command that reads two
plugin settings and shows a toast. Change a setting in
Settings → Plugins → Plugin Modded, run the command, and you see the new value.
That is the whole path a plugin takes, from a stored setting to visible behaviour.

A fork of the Acode plugin template. The MIT copyright line in [LICENSE](LICENSE)
is kept because the licence requires it.

## Requirements

- Node.js 18 or newer, with npm
- Acode on the phone. The plugin declares `minVersionCode` 290.

### Older Acode builds

The palette command needs a recent Acode: the `commands` module the plugin
registers into only exists from about Acode 1.12. On an older build
`acode.require("commands")` returns `undefined`, so the plugin does not try to
register anything. It still installs and loads, and shows the configured message
once as a toast on load, so the settings path is visible there too. Disabling the
plugin in its settings still applies to that toast.

That is why `initPlugin()` asks for the API through one helper, `getCommandsApi()`,
and only uses it when `typeof api.addCommand === "function"`. The same helper
keeps `destroyPlugin()` from calling `removeCommand()` on an API that is not
there. Do the same for any command you add: a bare `acode.require("commands").addCommand(...)`
throws on those builds and the plugin fails to load.

## Install the build tools

```sh
npm install
```

## Build

```sh
npm run build       # production build: minified dist/main.js, then dist.zip
npm run build:dev   # development build: readable code, inline source map, then dist.zip
```

Both write `dist.zip` in the project root. That file is the plugin: install it in
Acode from Extensions → install → local file.

## Test

```sh
npm test
```

This builds, then loads the bundle three times, each against its own stub of the
Acode app:

1. A recent Acode, with the commands module: the plugin registers under the id in
   `plugin.json`, init adds the command, the command reaches the toast with the
   value from the settings, changing a setting changes what the command does, and
   unmount removes the command it added.
2. An older Acode without the commands module: init does not throw, it shows one
   toast with the configured message, the `enabled` setting is respected, and
   unmount does not throw.
3. No modules at all: the plugin runs on its built-in defaults instead of
   throwing.

No phone and no Acode install are needed. The stubs are in `test/plugin.test.js`.

## Develop on the phone

```sh
npm run dev
```

This watches `src/`, rebuilds on every save, regenerates `dist.zip`, and prints a
URL like `http://192.168.1.5:5500/dist.zip`. In Acode open Extensions, choose
install from URL, and enter that URL. After a rebuild, tap the reload icon on the
plugin instead of installing it again.

The phone and the computer must be on the same network. If the URL does not open
on the phone, a firewall on the computer is the usual reason.

## Files

| Path | What it is |
| --- | --- |
| `plugin.json` | The manifest Acode reads: id, name, version, `main`, icon, readme. |
| `src/main.js` | Entry point. Registers the init and unmount functions. |
| `src/initPlugin.js` | The plugin body: registers the example command, cleans it up on unmount. |
| `src/settings.js` | Defaults, the settings page rows, and the change handler. |
| `webpack.config.js` | Bundler config, plus the hook that packages the zip after a good build. |
| `.devServer/` | The dev server: watcher, file server, and `pack-zip.js`. |
| `test/plugin.test.js` | Runs the built bundle against a stubbed Acode app. |
| `typings/` | Hand-written Acode API types, for editor autocomplete. Not compiled. |

## What the zip looks like

Acode installs a zip that has `plugin.json` at its root and the file named by
`main` at the path it declares. This repo does not commit build output, so
`dist/main.js` is created by the build and `pack-zip.js` places it at the root of
the zip as `main.js`, which is what `plugin.json` names:

```
plugin.json
main.js          <- built from dist/main.js
icon.png
readme.md
CHANGELOG.md
```

If you move the bundle somewhere else in the zip, change `main` in `plugin.json`
to match. A wrong `main` does not fail loudly: Acode falls back to `main.js` and
then refuses to install.

## Adding behaviour

Register a command in `src/initPlugin.js` and remove it in `destroyPlugin()`.
Anything you add in init has to come out in destroy, or every reload leaves a
duplicate behind.

```js
const commands = getCommandsApi();

if (commands) {
  commands.addCommand({
    name: 'my-plugin.do-something',
    description: 'Do something',
    exec: () => {
      window.toast('Done', 3000);
      return true;
    },
  });
}
```

Use the helper rather than `acode.require('commands')` directly: on an Acode
older than about 1.12 that call returns `undefined` and `.addCommand()` throws
while the plugin loads.

Adding a setting means adding a default in `defaultSettings`, a row in
`getSettingsList()`, and reading it with `getSettings()`. Removing a key from
`defaultSettings` removes it from the stored settings on the next load.

## Styling

There is no CSS loader in this template, so a `.css` import will not build. Either
inject a style tag from your code:

```js
const style = document.createElement('style');
style.textContent = '.my-panel { padding: 8px; }';
document.head.append(style);
```

or add `css-loader` and `style-loader` back as devDependencies and a
`{ test: /\.css$/, use: ['style-loader', 'css-loader'] }` rule in
`webpack.config.js`, then import your CSS file from `src/main.js`.

## Licence

MIT. The copyright line keeps the original template author, as the MIT licence
requires.
