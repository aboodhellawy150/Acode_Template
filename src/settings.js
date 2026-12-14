// Plugin settings page. Acode stores each plugin's settings under its id in
// the app settings, so the values live next to the editor's own settings.
import plugin from '../plugin.json';

// Required lazily: this module is evaluated before Acode has been handed the
// plugin, and requiring the settings module needs Acode to be up.
function appSettings() {
  return acode.require('settings');
}

// Every setting the plugin knows about, with its default value.
const defaultSettings = {
  enabled: true,
  message: 'Hello from Plugin Modded',
  toastDuration: '3000',
};

// Read the stored settings, filling in anything missing and dropping keys that
// are no longer declared above.
function getSettings() {
  const settings = appSettings();
  let pluginSettings = settings.value[plugin.id];

  if (!pluginSettings) {
    pluginSettings = { ...defaultSettings };
    settings.value[plugin.id] = pluginSettings;
    settings.update();
    return pluginSettings;
  }

  let changed = false;

  for (const key in defaultSettings) {
    if (!(key in pluginSettings)) {
      pluginSettings[key] = defaultSettings[key];
      changed = true;
    }
  }

  for (const key in pluginSettings) {
    if (!(key in defaultSettings)) {
      delete pluginSettings[key];
      changed = true;
    }
  }

  if (changed) settings.update();

  return pluginSettings;
}

// One entry per row on the settings page. `key` is the name the value is
// stored under, and the same key arrives in onSettingsChange().
function getSettingsList() {
  const current = getSettings();

  return [
    {
      key: 'enabled',
      text: 'Enable the example command',
      checkbox: current.enabled,
      value: current.enabled,
      info: 'When off, the command shows a toast saying the plugin is disabled.',
    },
    {
      key: 'message',
      text: 'Toast message',
      value: current.message,
      prompt: 'Message to show',
      promptType: 'text',
      info: 'The text the example command shows.',
    },
    {
      key: 'toastDuration',
      text: 'Toast duration',
      value: current.toastDuration,
      select: [
        ['2000', '2 seconds'],
        ['3000', '3 seconds'],
        ['5000', '5 seconds'],
      ],
      info: 'How long the toast stays on screen.',
    },
  ];
}

// Called by Acode with the key and the new value when the user changes a setting.
function onSettingsChange(key, value) {
  const settings = getSettings();
  settings[key] = value;
  appSettings().update();
}

export { getSettings, getSettingsList, onSettingsChange };
