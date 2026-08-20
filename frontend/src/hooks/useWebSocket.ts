import { useState, useEffect, useCallback, useRef } from 'react';
import type { ClientMessage, ServerMessage, ConnectionStatus, MedicalReport } from '../types/socket';
import { AudioPlayerQueue } from '../audio/AudioPlayerQueue';

const WS_URL = import.meta.env.VITE_WS_URL || 'wss://healthcare-ai-ade8.onrender.com';

export const useWebSocket = () => {
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const audioQueueRef = useRef<AudioPlayerQueue | null>(null);
  const [transcript, setTranscript] = useState<{ speaker: string; text: string; isFinal: boolean } | null>(null);
  const [report, setReport] = useState<MedicalReport | null>(null);

  const connect = useCallback(() => {
    console.log('[WS] connect() called. Current wsRef:', !!wsRef.current);
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      console.log('[WS] already open or connecting, returning');
      return;
    }

    console.log('[WS] connecting to', WS_URL);
    const startT = (window as any).callStartTime || Date.now();
    console.log(`[PERF] WebSocket connecting (+${Date.now() - startT}ms)`);
    setStatus('connecting');
    setError(null);
    setSessionId(null);
    setTranscript(null);
    
    // Instantiate Audio queue on user gesture
    audioQueueRef.current = new AudioPlayerQueue();
    
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('[WS] connected');
      const startT = (window as any).callStartTime || Date.now();
      console.log(`[PERF] WebSocket connected (+${Date.now() - startT}ms)`);
      setStatus('connected');
    };

    ws.onmessage = async (event) => {
      if (event.data instanceof Blob) {
        if (!audioQueueRef.current) {
          audioQueueRef.current = new AudioPlayerQueue();
        }
        const arrayBuffer = await event.data.arrayBuffer();
        audioQueueRef.current.enqueuePcm16(arrayBuffer);
        return;
      }
      if (typeof event.data !== 'string') return;
      // Do not log every raw message to prevent spam (especially partial transcripts)
      // console.log('[WS] received raw message', event.data);
      try {
        const message = JSON.parse(event.data) as ServerMessage;
        
        switch (message.type) {
          case 'call_started':
            setSessionId(message.sessionId);
            setStatus('active');
            console.log('[CALL] state changed to active, NEW sessionId:', message.sessionId);
            break;
          case 'call_ended':
            if (audioQueueRef.current) {
              audioQueueRef.current.stop();
            }
            setStatus('ended');
            console.log('[CALL] state changed to ended');
            break;
          case 'status':
            break;
          case 'error':
            setError(message.message);
            setStatus('error');
            console.error('[CALL] error:', message.message);
            break;
          case 'transcript':
            if (message.speaker === 'ai') {
              console.log(`\n[UI DEBUG] received AI transcript: {\n  turnId: '${message.turnId || 'unknown'}',\n  response: '${message.text}'\n}`);
            }
            setTranscript({ speaker: message.speaker, text: message.text, isFinal: message.isFinal });
            break;
          case 'medical_report':
            setReport(message.report);
            break;
        }
      } catch (e) {
        console.error('[WS] Failed to parse WebSocket message', e);
      }
    };

    ws.onclose = (event) => {
      console.log(`[WS] closed with code ${event.code} reason: ${event.reason || 'No reason provided'}`);
      if (event.code === 1006) {
        console.error('[WS] Abnormal closure (1006). The server might have crashed or the connection dropped unexpectedly.');
      }
      setStatus((prev) => (prev === 'active' || prev === 'connecting' ? 'error' : 'disconnected'));
      setSessionId(null);
      wsRef.current = null;
    };

    ws.onerror = (error) => {
      console.error('[WS] WebSocket connection error', error);
      setError('WebSocket connection error');
      setStatus('error');
    };

    wsRef.current = ws;
  }, []);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      if (audioQueueRef.current) {
        audioQueueRef.current.stop();
      }
      setStatus('disconnected');
      setSessionId(null);
    }
  }, []);

  const chunkCountRef = useRef(0);

  const sendMessage = useCallback((message: ClientMessage | ArrayBuffer) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      if (message instanceof ArrayBuffer) {
        chunkCountRef.current++;
        if (chunkCountRef.current % 50 === 0) {
          console.log(`[Audio] sending PCM chunk: ${message.byteLength} bytes (chunk #${chunkCountRef.current})`);
        }
        wsRef.current.send(message);
      } else {
        wsRef.current.send(JSON.stringify(message));
      }
    } else {
      console.error('Cannot send message, WebSocket is not open');
    }
  }, []);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    status,
    sessionId,
    error,
    transcript,
    report,
    connect,
    disconnect,
    sendMessage,
  };
};
