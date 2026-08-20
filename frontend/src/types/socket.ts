export type ClientMessage = 
  | { type: 'start_call'; startTime?: number }
  | { type: 'end_call' };

export interface MedicalReport {
  patient: {
    name: string | null;
    age: number | null;
    weight: number | null;
  };
  chiefConcern: string | null;
  symptoms: Array<{
    name: string;
    duration: string | null;
    severity: string | null;
  }>;
  associatedSymptoms: string[];
  medicalHistory: string[];
  medications: string[];
  allergies: string[];
  redFlags: string[];
  summary: string;
  screeningAssessment: string;
  recommendations: string[];
  nextSteps: string[];
  disclaimer: string;
  generatedAt: string;
}

export type ServerMessage = 
  | { type: 'call_started'; sessionId: string }
  | { type: 'status'; status: 'connected' | 'ready' }
  | { type: 'call_ended' }
  | { type: 'error'; message: string }
  | { type: 'transcript'; speaker: string; text: string; isFinal: boolean; turnId?: string }
  | { type: 'medical_report'; report: MedicalReport };

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'active' | 'ending' | 'ended' | 'disconnected' | 'error';
