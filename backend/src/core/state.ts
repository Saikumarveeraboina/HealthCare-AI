export interface TranscriptEntry {
  speaker: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export interface ConversationState {
  patientName: string | null;
  age: number | null;
  weight: number | null;
  chiefConcern: string | null;
  symptoms: string[];
  associatedSymptoms: string[];
  duration: string | null;
  severity: string | null;
  medicalHistory: string[];
  medications: string[];
  allergies: string[];
  redFlags: string[];
  askedQuestions: string[];
  collectedFields: string[];
  conversationHistory: TranscriptEntry[];
  processedEventIds: string[];
  status: 'active' | 'interrupted' | 'completed' | 'error';
}

export const createInitialState = (): ConversationState => ({
  patientName: null,
  age: null,
  weight: null,
  chiefConcern: null,
  symptoms: [],
  associatedSymptoms: [],
  duration: null,
  severity: null,
  medicalHistory: [],
  medications: [],
  allergies: [],
  redFlags: [],
  askedQuestions: [],
  collectedFields: [],
  conversationHistory: [],
  processedEventIds: [],
  status: 'active'
});
