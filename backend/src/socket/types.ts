import { STTProvider } from '../services/assemblyai';

export type ClientMessage = 
  | { type: 'start_call'; startTime?: number }
  | { type: 'end_call' };

import { MedicalReport } from '../core/MedicalReport';

export type ServerMessage = 
  | { type: 'call_started'; sessionId: string }
  | { type: 'status'; status: 'connected' | 'ready' }
  | { type: 'call_ended' }
  | { type: 'error'; message: string }
  | { type: 'transcript'; speaker: string; text: string; isFinal: boolean; turnId?: string }
  | { type: 'medical_report'; report: MedicalReport };

export interface Session {
  sessionId: string;
  socket: any; // We'll type this as WebSocket later
  status: 'connecting' | 'connected' | 'active' | 'ending' | 'ended' | 'error';
  createdAt: Date;
  sttProvider?: STTProvider;
  startTime?: number;
}
