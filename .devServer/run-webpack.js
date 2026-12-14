/* eslint-disable no-console */
// Rebuilds on every save while the dev server runs, and tells start-dev.js
// whether the last build succeeded so the zip is never served stale.
const readline = require('readline');
const webpack = require('webpack');
const config = require('../webpack.config.js');

const compiler = webpack(config({}, { mode: 'development' }));

compiler.watch({ aggregateTimeout: 200 }, (error, stats) => {
  if (error) {
    console.error('\n############## Webpack error ##############');
    console.error(error);
    sendStatus(false);
    return;
  }

  console.log(stats.toString({ colors: true, modules: false, entrypoints: false }));

  const failed = stats.hasErrors();
  console.log(
    failed
      ? '\n❌ Build failed. Fix the error above and save again.'
      : '\n✅ Build finished. dist.zip is up to date.',
  );
  sendStatus(!failed);
});

function sendStatus(ok) {
  if (process.send) process.send({ type: 'status', ok });
}

// One listener for the whole session: "x" clears the log, Ctrl+C quits.
readline.emitKeypressEvents(process.stdin);

if (process.stdin.isTTY) {
  process.stdin.setRawMode(true);
  process.stdin.on('keypress', (str, key) => {
    if (key && key.sequence === '\u0003') {
      process.exit();
    }

    if (key && key.name === 'x') {
      clearConsole();
    }
  });
}

function clearConsole() {
  process.stdout.write('\x1B[2J\x1B[3J\x1B[H');
  console.log('\033[36m⊗ Acode dev server running ⊗\033[0m\n');
  console.log(" \033[34mPress 'x' :\033[0m clear logs");
  console.log(" \033[34mPress 'Ctrl + C' :\033[0m quit serving\n");
}
