import WebSocket from 'ws';
import { Session } from './types';

class ConnectionManager {
  private sessions = new Map<string, Session>();

  addSession(sessionId: string, socket: WebSocket): Session {
    const session: Session = {
      sessionId,
      socket,
      status: 'connected',
      createdAt: new Date(),
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  getSession(sessionId: string): Session | undefined {
    return this.sessions.get(sessionId);
  }

  removeSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  updateSessionStatus(sessionId: string, status: Session['status']): void {
    const session = this.getSession(sessionId);
    if (session) {
      session.status = status;
    }
  }

  getAllSessions(): Session[] {
    return Array.from(this.sessions.values());
  }
}

export const connectionManager = new ConnectionManager();
