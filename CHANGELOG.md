# Changelog

## 1.0.1

Compatibility fix: the plugin now loads on Acode builds older than about 1.12.

- On those builds `acode.require("commands")` returns `undefined`, because the
  commands API only exists from Acode 1.12 onward. `initPlugin()` called
  `.addCommand()` on it unconditionally, so the plugin threw
  "Cannot read properties of undefined (reading 'addCommand')" at load time.
- The commands API is now looked up in one helper, `getCommandsApi()`, and is
  only used when `typeof api.addCommand === "function"`. On a recent Acode
  nothing changes: `plugin-modded.show-message` is registered on init and
  removed in `destroyPlugin()`.
- On an older build the plugin loads cleanly and shows one toast with the
  configured message (the `enabled` setting still applies), so the settings path
  is visible without the palette command. `destroyPlugin()` removes nothing
  there instead of throwing.
- `acode.require("settings")` is guarded the same way: when the module is
  missing the plugin runs on its built-in defaults instead of crashing.
- The test now loads the built bundle against three hosts: a recent Acode, one
  without the commands module, and one with neither module.

## 1.0.0

First release of this template.

- Builds with webpack: `npm run build` writes `dist/main.js` and `dist.zip`.
- One working example: the command **Plugin Modded: show the message** reads the
  plugin settings and shows a toast, so the path from a setting to behaviour is
  visible end to end.
- Settings page with a checkbox, a text field and a select, all stored under the
  plugin id.
- `destroyPlugin()` removes the command when the plugin is disabled or reloaded,
  so reloading no longer leaves duplicate commands behind.
- `dist.zip` is only written after a successful build, and it is written
  atomically, so a broken build can never ship the previous bundle.
- `npm run dev` watches `src/`, rebuilds on save, and serves the project at
  `http://<your-ip>:5500/dist.zip` for installing in Acode. It reports build
  errors instead of starting silently.
- The zip contains `plugin.json` at its root with `main` matching the bundled
  file, plus the icon, readme and changelog.
