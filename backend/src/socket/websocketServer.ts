import { Server as HttpServer } from 'http';
import { WebSocketServer as WSServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { connectionManager } from './connectionManager';
import { handleMessage } from './messageHandler';
import { conversationManager } from '../core/ConversationManager';

export const initializeWebSocketServer = (server: HttpServer) => {
  const wss = new WSServer({ server });

  wss.on('connection', (socket: WebSocket) => {
    const sessionId = uuidv4();
    console.log(`[WS] client connected, session created ${sessionId}`);
    connectionManager.addSession(sessionId, socket);
    conversationManager.createNewSession(sessionId);

    // Initial connection established, wait for start_call
    if (socket.readyState === WebSocket.OPEN) {
      console.log(`[WS] sending status: connected for session ${sessionId}`);
      socket.send(JSON.stringify({ type: 'status', status: 'connected' }));
    }

    socket.on('message', (message, isBinary) => {
      handleMessage(sessionId, socket, message, isBinary);
    });

    socket.on('close', () => {
      console.log(`WebSocket closed for session: ${sessionId}`);
      connectionManager.removeSession(sessionId);
      conversationManager.removeSession(sessionId);
    });

    socket.on('error', (error) => {
      console.error(`WebSocket error for session: ${sessionId}`, error);
      connectionManager.removeSession(sessionId);
      conversationManager.removeSession(sessionId);
    });
  });

  return wss;
};
