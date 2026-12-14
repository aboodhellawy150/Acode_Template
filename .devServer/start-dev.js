/* eslint-disable no-console */
// Runs the watcher and, once the first build has succeeded, the file server
// Acode installs the plugin from.
const { fork } = require('child_process');
const path = require('path');

let serverStarted = false;

console.log('\033[34m⊗ Starting Acode development server ⊗\033[0m\n');

const watcher = fork(path.resolve(__dirname, './run-webpack.js'));

watcher.on('message', (message) => {
  if (!message || message.type !== 'status') return;

  if (!message.ok) {
    console.log('\033[31m✖ Build failed: dist.zip still holds the last good build.\033[0m');
    return;
  }

  if (!serverStarted) {
    serverStarted = true;
    startServer();
    return;
  }

  console.log('\033[32m✔ Rebuilt. Tap reload in Acode to load the new dist.zip.\033[0m');
});

watcher.on('exit', (code) => {
  if (code) {
    console.log(`\u001b[31mWatcher stopped with code ${code}.\u001b[0m`);
    process.exit(code);
  }
});

function startServer() {
  const server = fork(path.resolve(__dirname, './start-server.js'));

  server.on('exit', (code) => {
    if (code) {
      console.log(`\u001b[31mDev server stopped with code ${code}.\u001b[0m`);
      process.exit(code);
    }
  });
}
