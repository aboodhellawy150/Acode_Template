# Changelog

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
