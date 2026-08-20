import WebSocket from 'ws';
import { connectionManager } from './connectionManager';
import { ClientMessage, ServerMessage } from './types';
import { AssemblyAIProvider } from '../services/assemblyai';
import { conversationManager } from '../core/ConversationManager';
import { ReportGenerator } from '../core/ReportGenerator';
import { ElevenLabsProvider } from '../services/elevenlabs';
import { sessionRepository } from '../database/SessionRepository';
import { reportRepository } from '../database/ReportRepository';

const sendToClient = (socket: WebSocket, message: ServerMessage) => {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
};

export const handleMessage = async (sessionId: string, socket: WebSocket, rawMessage: WebSocket.RawData, isBinary: boolean) => {
  const session = connectionManager.getSession(sessionId);
  if (!session) return;

  if (isBinary) {
    if (session.status === 'active') {
      if (session.sttProvider && session.sttProvider.isReady()) {
        // Throttle logs: only log every 50th chunk to avoid spam
        const chunkCount = (session as any)._chunkCount || 0;
        if (chunkCount % 50 === 0) {
          console.log(`[STT] forwarding audio chunk: ${Buffer.byteLength(rawMessage as Buffer)} bytes (chunk #${chunkCount}) for session ${sessionId}`);
        }
        (session as any)._chunkCount = chunkCount + 1;
        
        session.sttProvider.sendAudio(rawMessage as Buffer);
      }
      return;
    } else {
      console.warn(`[WS] received audio chunk but session ${sessionId} is not active`);
      return;
    }
  }

  let message: ClientMessage;

  try {
    const parsed = JSON.parse(rawMessage.toString());
    
    // Basic validation
    if (typeof parsed !== 'object' || parsed === null || !('type' in parsed)) {
      throw new Error('Invalid message format');
    }
    
    message = parsed as ClientMessage;
  } catch (error) {
    sendToClient(socket, { type: 'error', message: 'Invalid WebSocket message' });
    return;
  }

  switch (message.type) {
    case 'start_call':
      const startTime = (message as any).startTime || Date.now();
      session.startTime = startTime;
      console.log(`[PERF] backend received start_call (+${Date.now() - startTime}ms)`);
      console.log(`[WS] processing start_call for session ${sessionId}`);
      if (session.status !== 'connected') {
        sendToClient(socket, { type: 'error', message: 'Call already started or ending' });
        return;
      }
      
      // Asynchronously create the session in MongoDB
      sessionRepository.createSession(sessionId).catch(err => {
        console.error(`[DB ERROR] Failed to create session on start_call:`, err);
      });
      
      try {
        console.log(`[PERF] AssemblyAI connection started (+${Date.now() - startTime}ms)`);
        console.log('[STT] connecting to AssemblyAI v3');
        let firstTranscriptReceived = false;
        const sttProvider = new AssemblyAIProvider(
          async (transcript) => {
              if (transcript.isFinal) {
              if (transcript.text.trim() === '') {
                console.log(`[STT] ignoring empty final transcript`);
                return;
              }
              if (!firstTranscriptReceived) {
                console.log(`[PERF] first AssemblyAI transcript (+${Date.now() - (session.startTime || Date.now())}ms)`);
                firstTranscriptReceived = true;
              }
              const currentEventId = transcript.turnId || 'unknown';
              console.log(`\n[TURN] final transcript event: {\n  turnId: '${currentEventId}',\n  transcript: '${transcript.text}'\n}`);
              
              // Emit user transcript first so frontend shows it immediately
              sendToClient(socket, { type: 'transcript', ...transcript });
              
              try {
                // Trigger Gemini integration asynchronously
                console.log(`[PERF] Gemini request started (+${Date.now() - (session.startTime || Date.now())}ms)`);
                const aiResponse = await conversationManager.processUserMessage(sessionId, transcript.text, currentEventId);
                
                if (aiResponse) {
                  console.log(`[PERF] Gemini response received (+${Date.now() - (session.startTime || Date.now())}ms)`);
                  console.log(`\n[WS DEBUG] sending AI response: {\n  turnId: '${currentEventId}',\n  response: '${aiResponse.response}'\n}`);
                  // Emit the AI response
                  sendToClient(socket, {
                    type: 'transcript',
                    speaker: 'ai',
                    text: aiResponse.response,
                    isFinal: true,
                    turnId: currentEventId
                  });

                  // Trigger TTS progressively
                  try {
                    console.log(`[PERF] ElevenLabs request started (+${Date.now() - (session.startTime || Date.now())}ms)`);
                    const ttsProvider = new ElevenLabsProvider();
                    const audioStream = ttsProvider.generateStream(aiResponse.response);
                    let firstAudioChunk = false;
                    for await (const chunk of audioStream) {
                      if (!firstAudioChunk) {
                        console.log(`[PERF] ElevenLabs first audio received (+${Date.now() - (session.startTime || Date.now())}ms)`);
                        firstAudioChunk = true;
                      }
                      if (socket.readyState === WebSocket.OPEN) {
                        socket.send(chunk, { binary: true });
                      } else {
                        break;
                      }
                    }
                  } catch (ttsError) {
                    console.error('[TTS] Error generating/sending stream', ttsError);
                    sendToClient(socket, { type: 'error', message: 'Voice service unavailable' });
                  }
                }
              } catch (error) {
                console.error(`[LLM DEBUG] ConversationManager caught error:`, error);
                // If Gemini fails, don't crash WebSocket, just send a safe error
                sendToClient(socket, { type: 'error', message: 'AI service unavailable' });
              }

            } else {
              // Emit partial transcript
              sendToClient(socket, { type: 'transcript', ...transcript });
            }
          },
          (error) => {
            console.error(`[STT Error] session ${sessionId}:`, error);
          }
        );
        await sttProvider.connect();
        session.sttProvider = sttProvider;
        console.log(`[PERF] AssemblyAI connected (+${Date.now() - startTime}ms)`);
        console.log('[STT] AssemblyAI connected');
        
        connectionManager.updateSessionStatus(sessionId, 'active');
        console.log(`[PERF] call_started sent (+${Date.now() - startTime}ms)`);
        console.log(`[WS] sending call_started for session ${sessionId}`);
        sendToClient(socket, { type: 'call_started', sessionId });

        // Deterministic Immediate Greeting
        const greeting = "Hello, I'm the HealthCare AI screening assistant. This service is for medical screening purposes only. How can I help you today?";
        const greetingTurnId = require('crypto').randomUUID();
        
        console.log(`\n[WS DEBUG] sending AI response (greeting): {\n  turnId: '${greetingTurnId}',\n  response: '${greeting}'\n}`);
        conversationManager.addAiMessage(sessionId, greeting);
        sendToClient(socket, {
          type: 'transcript',
          speaker: 'ai',
          text: greeting,
          isFinal: true,
          turnId: greetingTurnId
        });

        // Trigger TTS progressively for greeting
        try {
          console.log(`[PERF] ElevenLabs request started (greeting) (+${Date.now() - startTime}ms)`);
          const ttsProvider = new ElevenLabsProvider();
          const audioStream = ttsProvider.generateStream(greeting);
          let firstAudioChunk = false;
          for await (const chunk of audioStream) {
            if (!firstAudioChunk) {
              console.log(`[PERF] ElevenLabs first audio received (greeting) (+${Date.now() - startTime}ms)`);
              firstAudioChunk = true;
            }
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(chunk, { binary: true });
            } else {
              break;
            }
          }
        } catch (ttsError) {
          console.error('[TTS] Error generating/sending stream for greeting', ttsError);
          sendToClient(socket, { type: 'error', message: 'Voice service unavailable' });
        }
        
      } catch (err) {
        console.error(`[WS] failed to initialize STT for session ${sessionId}`, err);
        sendToClient(socket, { type: 'error', message: 'AssemblyAI connection failed' });
        // Cleanly terminate the session on backend
        connectionManager.updateSessionStatus(sessionId, 'ended');
        socket.close();
      }
      break;

    case 'end_call':
      console.log(`[WS] processing end_call for session ${sessionId}`);
      if (session.status !== 'active') {
        sendToClient(socket, { type: 'error', message: 'No active call to end' });
        return;
      }
      connectionManager.updateSessionStatus(sessionId, 'ending');
      
      if (session.sttProvider) {
        console.log('[STT] disconnecting');
        await session.sttProvider.disconnect();
        // Wait an extra moment to ensure any triggered LLM calls for the final transcript have finished
        await new Promise(resolve => setTimeout(resolve, 2000));
        session.sttProvider = undefined;
      }
      
      // Generate Medical Report
      try {
        const state = conversationManager.getSession(sessionId);
        if (state) {
          console.log(`\n[REPORT DEBUG] STATE BEFORE REPORT:\n${JSON.stringify(state, null, 2)}\n`);
          const report = ReportGenerator.generateReport(state);
          console.log(`[STATE DEBUG] FINAL MEDICAL REPORT:\n${JSON.stringify(report, null, 2)}\n`);
          sendToClient(socket, { type: 'medical_report', report });

          // Asynchronously persist to MongoDB
          try {
            await sessionRepository.completeSession(sessionId, state);
            await reportRepository.saveReport({
              sessionId,
              ...report,
              generatedAt: new Date()
            });
            console.log(`[DB] Successfully persisted session and report for ${sessionId}`);
          } catch (dbErr) {
            console.error(`[DB ERROR] Unable to persist report for session ${sessionId}:`, dbErr);
          }
        } else {
          throw new Error('State not found for session');
        }
      } catch (e) {
        console.error('[WS] failed to generate report:', e);
        sendToClient(socket, { type: 'error', message: 'Unable to generate medical report' });
      }

      connectionManager.updateSessionStatus(sessionId, 'ended');
      sendToClient(socket, { type: 'call_ended' });
      // Close after ending
      socket.close();
      break;

    default:
      // Unknown message type
      sendToClient(socket, { type: 'error', message: 'Unknown message type' });
      break;
  }
};
