// The plugin body. Acode calls initPlugin() when the plugin loads and
// destroyPlugin() when it is disabled, reloaded or uninstalled.
import { getSettings } from './settings.js';

const COMMAND_NAME = 'plugin-modded.show-message';

/**
 * @param {string} baseUrl       URL of the plugin folder, for loading bundled files.
 * @param {WCPage} $page         Page object Acode gives the plugin for its own UI.
 * @param {object} cacheFile     File handle for this plugin's cache file.
 * @param {string} cacheFileUrl  URL of that cache file.
 */
export async function initPlugin(baseUrl, $page, cacheFile, cacheFileUrl) {
  // "commands" is the command palette registry: anything registered here shows
  // up in the palette and can be bound to a key.
  const commands = acode.require('commands');

  commands.addCommand({
    name: COMMAND_NAME,
    description: 'Plugin Modded: show the message from the plugin settings',
    bindKey: { win: 'Ctrl-Alt-M', mac: 'Command-Alt-M' },
    exec: () => {
      // This is the whole settings path: read the value the user set in
      // Settings -> Plugins -> Plugin Modded, then act on it.
      const settings = getSettings();

      if (!settings.enabled) {
        window.toast('Plugin Modded is turned off in its settings', 3000);
        return true;
      }

      window.toast(settings.message, Number(settings.toastDuration));
      return true;
    },
  });
}

export function destroyPlugin() {
  // Anything added in initPlugin() must be removed here. Otherwise every
  // reload leaves a duplicate command behind.
  const commands = acode.require('commands');
  commands.removeCommand(COMMAND_NAME);
}
