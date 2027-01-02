const {Agent} = require('node:https');

module.exports = {
  '/api': {
    target: 'https://127.0.0.1:23726',
    secure: false,
    ws: true,
    // without an agent, the proxy opens a new TLS connection for every request
    agent: new Agent({keepAlive: true}),
    pathRewrite: {
      '^/api': ''
    }
  }
};
