import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app';
import { initializeWebSocketServer } from './socket/websocketServer';

import { connectToDatabase, closeDatabase } from './database/mongodb';

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);

// Initialize WebSocket server attached to the HTTP server
initializeWebSocketServer(server);

async function startServer() {
  await connectToDatabase();
  
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
});
