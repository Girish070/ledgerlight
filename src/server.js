'use strict';

const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

let server;

async function start() {
  await connectDB();
  server = http.createServer(app);
  server.listen(env.port, () => {
    console.log(
      JSON.stringify({
        level: 'info',
        event: 'server_started',
        port: env.port,
        env: env.nodeEnv,
        timestamp: new Date().toISOString(),
      })
    );
  });
}

async function shutdown(signal) {
  console.log(JSON.stringify({ level: 'info', event: 'shutdown_initiated', signal }));
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch((err) => {
  console.error(JSON.stringify({ level: 'fatal', event: 'startup_failed', message: err.message }));
  process.exit(1);
});
