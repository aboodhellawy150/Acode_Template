// The address Acode on the phone should use to reach this computer.
const ip = require('ip');

module.exports = async () => {
  return { ip_addr: ip.address(), port: 5500 };
};
