/* eslint-disable no-console */
// Serves the project folder over your local network so Acode can install the
// plugin straight from http://<your-ip>:5500/dist.zip while you work.
const path = require('path');
const liveServer = require('live-server');
const getNet = require('./getNet');

const PORT = 5500;

main();

async function main() {
  const { ip_addr: host } = await getNet();
  const root = path.resolve(__dirname, '..');

  liveServer.start({
    open: false,
    port: PORT,
    host,
    cors: true,
    root,
    ignore: 'node_modules',
    logLevel: 0,
  });

  console.log(`\n  Install from URL in Acode:  http://${host}:${PORT}/dist.zip`);
  console.log('  The phone and this computer must be on the same network.\n');

  if (process.send) process.send('OK');
}
