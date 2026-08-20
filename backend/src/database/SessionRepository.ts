import { getDatabase } from './mongodb';
import { ConversationState } from '../core/state';

export interface ScreeningSession {
  sessionId: string;
  patient: {
    name: string | null;
    age: number | null;
    weight: number | null;
  };
  conversationHistory: any[];
  conversationState: Partial<ConversationState>;
  startedAt: Date;
  endedAt?: Date;
  status: 'active' | 'completed' | 'error';
}

export class SessionRepository {
  private get collection() {
    const db = getDatabase();
    if (!db) return null;
    return db.collection<ScreeningSession>('screening_sessions');
  }

  async createSession(sessionId: string): Promise<void> {
    const col = this.collection;
    if (!col) return;

    try {
      await col.updateOne(
        { sessionId },
        {
          $setOnInsert: {
            sessionId,
            patient: { name: null, age: null, weight: null },
            conversationHistory: [],
            conversationState: {},
            startedAt: new Date(),
            status: 'active'
          }
        },
        { upsert: true }
      );
    } catch (err) {
      console.error(`[DB ERROR] Failed to create session ${sessionId}:`, err);
    }
  }

  async completeSession(sessionId: string, state: ConversationState): Promise<void> {
    const col = this.collection;
    if (!col) return;

    try {
      await col.updateOne(
        { sessionId },
        {
          $set: {
            patient: {
              name: state.patientName,
              age: state.age,
              weight: state.weight
            },
            conversationHistory: state.conversationHistory,
            conversationState: state,
            endedAt: new Date(),
            status: 'completed'
          }
        }
      );
    } catch (err) {
      console.error(`[DB ERROR] Failed to complete session ${sessionId}:`, err);
    }
  }

  async getSession(sessionId: string): Promise<ScreeningSession | null> {
    const col = this.collection;
    if (!col) return null;

    try {
      return await col.findOne({ sessionId });
    } catch (err) {
      console.error(`[DB ERROR] Failed to get session ${sessionId}:`, err);
      return null;
    }
  }
}

export const sessionRepository = new SessionRepository();
