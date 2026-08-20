import React from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { AudioCaptureAdapter } from '../audio/AudioCaptureAdapter';

interface Props {
  ws: ReturnType<typeof useWebSocket>;
}

export const CallInterface: React.FC<Props> = ({ ws }) => {
  const { status, sessionId, error, transcript, connect, sendMessage } = ws;
  const [currentText, setCurrentText] = React.useState<string>('');

  React.useEffect(() => {
    if (transcript) {
      setCurrentText(transcript.text);
    }
  }, [transcript]);

  const handleStartCall = () => {
    const now = Date.now();
    (window as any).callStartTime = now;
    console.log(`[PERF] Start button clicked (+0ms)`);
    console.log('[UI] Start Call button clicked');
    connect();
  };

  const handleEndCall = () => {
    console.log('[UI] End Call button clicked');
    sendMessage({ type: 'end_call' });
  };

  const audioAdapterRef = React.useRef<AudioCaptureAdapter | null>(null);

  const startCallSentRef = React.useRef(false);

  React.useEffect(() => {
    console.log(`[UI] useEffect triggered. status: ${status}, sessionId: ${sessionId}`);
    
    // Reset start_call flag if we are disconnected or reconnecting
    if (status !== 'connected' && status !== 'active') {
      startCallSentRef.current = false;
    }

    if (status === 'connected' && !sessionId && !startCallSentRef.current) {
      console.log('[WS] sending start_call');
      const startT = (window as any).callStartTime || Date.now();
      console.log(`[PERF] start_call sent (+${Date.now() - startT}ms)`);
      startCallSentRef.current = true;
      sendMessage({ type: 'start_call', startTime: startT });
    }

    if (status === 'active' && !audioAdapterRef.current) {
      let firstChunkSent = false;
      const adapter = new AudioCaptureAdapter((data) => {
        if (!firstChunkSent) {
          const startT = (window as any).callStartTime || Date.now();
          console.log(`[PERF] first audio chunk sent (+${Date.now() - startT}ms)`);
          firstChunkSent = true;
        }
        sendMessage(data);
      });
      audioAdapterRef.current = adapter;
      adapter.start().then(() => {
        const startT = (window as any).callStartTime || Date.now();
        console.log(`[PERF] microphone started (+${Date.now() - startT}ms)`);
      }).catch(err => {
        console.error('Failed to start audio', err);
      });
    }

    if (status === 'ended' || status === 'disconnected' || status === 'error') {
      if (audioAdapterRef.current) {
        audioAdapterRef.current.stop();
        audioAdapterRef.current = null;
      }
    }
  }, [status, sessionId, sendMessage]);

  React.useEffect(() => {
    return () => {
      if (audioAdapterRef.current) {
        audioAdapterRef.current.stop();
      }
    };
  }, []);

  let uiState = 'IDLE';
  if (status === 'connecting' || status === 'connected') uiState = 'CONNECTING';
  if (status === 'active') uiState = 'ACTIVE';
  if (status === 'ended' || status === 'disconnected') uiState = 'ENDED';
  if (status === 'error') uiState = 'ERROR';

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[500px] p-10 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl transition-all duration-500">
      
      {/* Icon / Status Indicator */}
      <div className="relative flex items-center justify-center w-32 h-32 mb-8">
        <div className={`absolute inset-0 rounded-full transition-all duration-1000 ${uiState === 'ACTIVE' ? 'bg-blue-500/20 animate-ping' : 'bg-white/5'}`}></div>
        <div className={`relative flex items-center justify-center w-24 h-24 rounded-full border-2 transition-colors duration-500 ${
          uiState === 'ACTIVE' ? 'border-blue-500 bg-blue-500/10' : 
          uiState === 'CONNECTING' ? 'border-indigo-400 border-t-transparent animate-spin' : 
          uiState === 'ERROR' ? 'border-red-500 bg-red-500/10' : 
          'border-slate-700 bg-slate-800'
        }`}>
          {uiState === 'ACTIVE' ? (
            <svg className="w-10 h-10 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          ) : uiState === 'ERROR' ? (
            <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          ) : (
            <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          )}
        </div>
      </div>

      <h2 className="text-3xl font-semibold mb-4 tracking-tight">AI Intake Specialist</h2>
      
      <div className="h-24 mb-8 text-center flex flex-col items-center justify-center">
        {uiState === 'IDLE' && <p className="text-slate-400 text-lg">Click start to begin.</p>}
        {uiState === 'CONNECTING' && <p className="text-indigo-400 text-lg animate-pulse">Establishing secure connection...</p>}
        {uiState === 'ACTIVE' && (
          <>
            <p className="text-emerald-400 text-lg font-medium mb-1">Call Active</p>
            <p className="text-slate-400 text-sm mb-2">{currentText || 'Waiting for microphone...'}</p>
            <p className="text-xs text-slate-500 font-mono">Session: {sessionId}</p>
          </>
        )}
        {uiState === 'ENDED' && <p className="text-slate-400 text-lg">{status === 'disconnected' ? 'Call disconnected.' : 'Call ended.'}</p>}
        {uiState === 'ERROR' && <p className="text-red-400 text-lg">Connection error: {error || 'Please try again.'}</p>}
      </div>

      <div className="flex gap-6 mt-4">
        {(uiState === 'IDLE' || uiState === 'ENDED' || uiState === 'ERROR') && (
          <button 
            onClick={handleStartCall}
            className="px-8 py-4 bg-white text-black hover:bg-slate-200 rounded-full font-semibold transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] transform hover:scale-105"
          >
            Start Call
          </button>
        )}
        
        {uiState === 'ACTIVE' && (
          <button 
            onClick={handleEndCall}
            className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-full font-semibold transition-all shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] transform hover:scale-105"
          >
            End Call
          </button>
        )}
      </div>
    </div>
  );
};
