import { ConversationState, createInitialState, TranscriptEntry } from './state';
import { GeminiProvider } from '../services/gemini';
import { AIResponse } from '../services/interfaces/ILLMProvider';

export class ConversationManager {
  private sessions = new Map<string, ConversationState>();
  private llmProvider = new GeminiProvider();

  // Valid keys that can be updated by the LLM
  private readonly VALID_STATE_KEYS = new Set([
    'patientName', 'age', 'weight', 'chiefConcern', 'symptoms', 'associatedSymptoms',
    'duration', 'severity', 'medicalHistory', 'medications', 'allergies', 'redFlags'
  ]);

  createNewSession(sessionId: string): ConversationState {
    const state = createInitialState();
    this.sessions.set(sessionId, state);
    return state;
  }

  getSession(sessionId: string): ConversationState | undefined {
    return this.sessions.get(sessionId);
  }

  removeSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  async processUserMessage(sessionId: string, text: string, turnId: string): Promise<AIResponse | null> {
    const state = this.sessions.get(sessionId);
    if (!state) return null;

    if (state.processedEventIds.includes(turnId)) {
      console.log(`[TURN] duplicate ignored: turnId=${turnId}`);
      return null;
    }

    // Synchronously mark as processed to prevent race conditions
    state.processedEventIds.push(turnId);
    console.log(`\n[TURN] ConversationManager received: {\n  turnId: '${turnId}',\n  transcript: '${text}'\n}`);

    const entry: TranscriptEntry = {
      speaker: 'user',
      text,
      timestamp: new Date()
    };
    state.conversationHistory.push(entry);
    
    try {
      console.log(`\n[TURN] Gemini request: {\n  turnId: '${turnId}'\n}`);
      console.log(`[LLM DEBUG] calling GeminiProvider.generateResponse`);
      const aiResponse = await this.llmProvider.generateResponse(state.conversationHistory, state);
      console.log(`\n[TURN] Gemini response: {\n  turnId: '${turnId}'\n}`);
      
      console.log(`\n[STATE DEBUG] FINAL USER TRANSCRIPT:\n${text}`);
      console.log(`\n[STATE DEBUG] GEMINI STATE UPDATES:\n${JSON.stringify(aiResponse.stateUpdates, null, 2)}`);
      
      this.mergeStateUpdates(state, aiResponse.stateUpdates);
      
      console.log(`\n[STATE DEBUG] STATE AFTER MERGE:\n${JSON.stringify(state, null, 2)}\n`);

      this.addAiMessage(sessionId, aiResponse.response);

      if (!aiResponse.shouldContinue) {
        this.updateStatus(sessionId, 'completed');
      }

      return aiResponse;
    } catch (error) {
      console.error(`[ConversationManager] LLM processing failed for session ${sessionId}:`, error);
      throw error;
    }
  }

  private mergeStateUpdates(state: ConversationState, updates: Partial<ConversationState>): void {
    if (!updates || typeof updates !== 'object') return;

    for (const [key, value] of Object.entries(updates)) {
      if (!this.VALID_STATE_KEYS.has(key)) {
        continue; // Ignore unknown fields
      }

      // Ignore explicit "NOT COLLECTED" strings so we don't overwrite known values
      if (value === "NOT COLLECTED") {
        continue;
      }

      if (Array.isArray(value)) {
        // Only update if array is not empty and doesn't just contain "NOT COLLECTED"
        const validValues = value.filter(v => typeof v === 'string' && v !== "NOT COLLECTED") as string[];
        if (validValues.length > 0) {
          const currentArray = (state as any)[key] as string[];
          const newUniqueValues = validValues.filter(v => !currentArray.includes(v));
          if (newUniqueValues.length > 0) {
            (state as any)[key] = [...currentArray, ...newUniqueValues];
            if (!state.collectedFields.includes(key)) {
              state.collectedFields.push(key);
            }
          }
        }
      } else if (typeof value === 'string' && value.trim() !== '') {
        (state as any)[key] = value;
        if (!state.collectedFields.includes(key)) {
          state.collectedFields.push(key);
        }
      } else if (typeof value === 'number') {
        (state as any)[key] = value;
        if (!state.collectedFields.includes(key)) {
          state.collectedFields.push(key);
        }
      }
    }
  }

  addAiMessage(sessionId: string, text: string): void {
    const state = this.sessions.get(sessionId);
    if (!state) return;

    const entry: TranscriptEntry = {
      speaker: 'ai',
      text,
      timestamp: new Date()
    };
    state.conversationHistory.push(entry);
  }

  updateStatus(sessionId: string, status: ConversationState['status']): void {
    const state = this.sessions.get(sessionId);
    if (state) {
      state.status = status;
    }
  }
}

export const conversationManager = new ConversationManager();
