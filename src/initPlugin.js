// The plugin body. Acode calls initPlugin() when the plugin loads and
// destroyPlugin() when it is disabled, reloaded or uninstalled.
import { getSettings } from './settings.js';

const COMMAND_NAME = 'plugin-modded.show-message';

/**
 * The command palette registry lives in Acode's "commands" module, and that
 * module only exists from about Acode 1.12. On an older build require() hands
 * back undefined, so calling .addCommand on the result throws while the plugin
 * is loading. Ask for the module here, in this one place, and only treat it as
 * usable when it really can register a command.
 *
 * @returns {{addCommand: Function, removeCommand?: Function}|null}
 */
function getCommandsApi() {
  try {
    const api = typeof acode !== 'undefined' && acode.require ? acode.require('commands') : undefined;

    return api && typeof api.addCommand === 'function' ? api : null;
  } catch (error) {
    // Some builds throw for an unknown module instead of returning undefined.
    return null;
  }
}

/**
 * The whole settings path in one function: read what the user stored, then act
 * on it. The palette command and the older-build toast both go through here, so
 * they cannot drift apart.
 */
function showConfiguredMessage() {
  const settings = getSettings();

  if (!settings.enabled) {
    window.toast('Plugin Modded is turned off in its settings', 3000);
    return true;
  }

  window.toast(settings.message, Number(settings.toastDuration));
  return true;
}

/**
 * @param {string} baseUrl       URL of the plugin folder, for loading bundled files.
 * @param {WCPage} $page         Page object Acode gives the plugin for its own UI.
 * @param {object} cacheFile     File handle for this plugin's cache file.
 * @param {string} cacheFileUrl  URL of that cache file.
 */
export async function initPlugin(baseUrl, $page, cacheFile, cacheFileUrl) {
  // "commands" is the command palette registry: anything registered here shows
  // up in the palette and can be bound to a key.
  const commands = getCommandsApi();

  if (!commands) {
    // No command palette on this Acode build. Load cleanly anyway and show the
    // configured message once, so the settings path is still visible there.
    showConfiguredMessage();
    return;
  }

  commands.addCommand({
    name: COMMAND_NAME,
    description: 'Plugin Modded: show the message from the plugin settings',
    bindKey: { win: 'Ctrl-Alt-M', mac: 'Command-Alt-M' },
    exec: showConfiguredMessage,
  });
}

export function destroyPlugin() {
  // Anything added in initPlugin() must be removed here. Otherwise every
  // reload leaves a duplicate command behind. On a build with no command
  // registry there is nothing to remove, and asking for it would throw.
  const commands = getCommandsApi();

  if (!commands || typeof commands.removeCommand !== 'function') return;

  commands.removeCommand(COMMAND_NAME);
}
