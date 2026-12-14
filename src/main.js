// Entry point. Acode loads this file, as named by "main" in plugin.json.
// Everything Acode calls is registered inside the window.acode guard, so the
// same bundle can be loaded outside Acode (tests, a plain browser) without throwing.
import plugin from '../plugin.json';
import { initPlugin, destroyPlugin } from './initPlugin.js';
import { getSettingsList, onSettingsChange } from './settings.js';

if (window.acode) {
  acode.setPluginInit(
    plugin.id,
    // baseUrl is the URL of this plugin's folder. It may not end with "/", so
    // add one before you append a file name to it.
    async (baseUrl, $page, { cacheFileUrl, cacheFile }) => {
      await initPlugin(baseUrl, $page, cacheFile, cacheFileUrl);
    },
    {
      list: getSettingsList(),
      cb: onSettingsChange,
    },
  );

  acode.setPluginUnmount(plugin.id, () => destroyPlugin());
}
