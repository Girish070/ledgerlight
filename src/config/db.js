'use strict';

const mongoose = require('mongoose');
const env = require('./env');

mongoose.set('strictQuery', true);

async function connectDB(maxRetries = 5, retryDelayMs = 3000) {
  let attempt = 0;

  while (attempt < maxRetries) {
    attempt += 1;
    try {
      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 20,
      });
      console.log(
        JSON.stringify({
          level: 'info',
          event: 'mongodb_connected',
          host: mongoose.connection.host,
          database: mongoose.connection.name,
          timestamp: new Date().toISOString(),
        })
      );
      return mongoose.connection;
    } catch (err) {
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'mongodb_connect_failed',
          attempt,
          maxRetries,
          message: err.message,
          timestamp: new Date().toISOString(),
        })
      );
      if (attempt >= maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = { connectDB, disconnectDB };
