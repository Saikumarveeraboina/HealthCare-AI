import { ConversationState, TranscriptEntry } from '../../core/state';

export interface AIResponse {
  response: string;
  stateUpdates: Partial<ConversationState>;
  nextGoal: string;
  shouldContinue: boolean;
}

export interface ILLMProvider {
  generateResponse(
    conversationHistory: TranscriptEntry[],
    currentState: ConversationState
  ): Promise<AIResponse>;
}
