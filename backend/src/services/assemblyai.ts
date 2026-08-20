import WebSocket from 'ws';

export interface STTProvider {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  sendAudio(audio: Buffer): void;
  isReady(): boolean;
}

export type TranscriptCallback = (transcript: { speaker: string; text: string; isFinal: boolean; turnId?: string }) => void;
export type ErrorCallback = (error: Error) => void;

export class AssemblyAIProvider implements STTProvider {
  private ws: WebSocket | null = null;
  private onTranscript: TranscriptCallback;
  private onError: ErrorCallback;
  
  private connected = false;
  private failed = false;
  
  private audioBuffer: Buffer = Buffer.alloc(0);
  private readonly CHUNK_SIZE = 3200; // 100ms at 16kHz PCM16 mono
  private readonly MIN_CHUNK_SIZE = 1600; // 50ms at 16kHz PCM16 mono

  constructor(onTranscript: TranscriptCallback, onError: ErrorCallback) {
    this.onTranscript = onTranscript;
    this.onError = onError;
  }

  async connect(): Promise<void> {
    const apiKey = process.env.ASSEMBLYAI_API_KEY;
    if (!apiKey) {
      throw new Error('ASSEMBLYAI_API_KEY is not defined in environment');
    }

    return new Promise((resolve, reject) => {
      // Added encoding=pcm_s16le which is required for raw binary frames
      // Added language_code=en to enforce English-only screening
      const url = `wss://streaming.assemblyai.com/v3/ws?sample_rate=16000&speech_model=universal-3-5-pro&encoding=pcm_s16le&language_code=en`;
      
      this.ws = new WebSocket(url, {
        headers: {
          Authorization: apiKey
        }
      });

      this.ws.on('open', () => {
        this.connected = true;
        this.failed = false;
      });

      this.ws.on('message', (data: WebSocket.RawData) => {
        try {
          const msg = JSON.parse(data.toString());
          console.log('[STT] AssemblyAI message:\n', JSON.stringify(msg, null, 2));

          switch (msg.type) {
            case 'Begin':
              console.log('[STT] AssemblyAI connected');
              resolve();
              break;
            case 'Turn':
              if (msg.end_of_turn === true) {
                console.log(`[STT] final: ${msg.transcript}`);
                const turnId = msg.id || msg.turn_id || (msg.start !== undefined ? `${msg.start}-${msg.end}` : null) || require('crypto').randomUUID();
                this.onTranscript({ speaker: 'user', text: msg.transcript, isFinal: true, turnId });
              } else {
                console.log(`[STT] partial: ${msg.transcript}`);
                this.onTranscript({ speaker: 'user', text: msg.transcript, isFinal: false });
              }
              break;
            case 'Termination':
              break;
            case 'SpeechStarted':
              break;
            case 'Error':
              console.error(`[STT] AssemblyAI error: ${msg.error_message || msg.error || JSON.stringify(msg)}`);
              this.failed = true;
              this.connected = false;
              if (msg.error_message) {
                this.onError(new Error(msg.error_message));
              } else if (msg.error) {
                this.onError(new Error(msg.error));
              } else {
                this.onError(new Error('AssemblyAI Error'));
              }
              break;
            default:
              if (msg.error) {
                console.error(`[STT] AssemblyAI error: ${msg.error}`);
                this.failed = true;
                this.connected = false;
                this.onError(new Error(msg.error));
              }
              break;
          }
        } catch (error) {
          console.error('[STT] AssemblyAI error: Failed to parse message', error);
        }
      });

      this.ws.on('error', (error) => {
        console.error(`[STT] AssemblyAI error:`, error);
        this.failed = true;
        this.connected = false;
        reject(error);
        this.onError(error);
      });

      this.ws.on('close', (code, reason) => {
        console.log(`[STT] AssemblyAI disconnected`);
        this.connected = false;
        this.ws = null;
      });
    });
  }

  sendAudio(audio: Buffer): void {
    if (!this.isReady()) {
      return; 
    }

    this.audioBuffer = Buffer.concat([this.audioBuffer, audio]);

    while (this.audioBuffer.length >= this.CHUNK_SIZE) {
      const chunkToSend = this.audioBuffer.subarray(0, this.CHUNK_SIZE);
      this.audioBuffer = this.audioBuffer.subarray(this.CHUNK_SIZE);
      
      console.log(`[STT] sending ${this.CHUNK_SIZE} bytes (~100ms) to AssemblyAI`);
      this.ws?.send(chunkToSend);
    }
  }

  isReady(): boolean {
    return this.connected && !this.failed && this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  async disconnect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      // Flush remaining buffered audio if >= minimum required duration (50ms)
      if (!this.failed && this.connected && this.audioBuffer.length >= this.MIN_CHUNK_SIZE) {
        console.log(`[STT] sending remaining ${this.audioBuffer.length} bytes to AssemblyAI`);
        this.ws.send(this.audioBuffer);
      }
      this.audioBuffer = Buffer.alloc(0);

      // Send the required AssemblyAI termination operation so final transcripts flush
      this.ws.send(JSON.stringify({ type: 'Terminate' }));
      
      // Wait a moment for final Turn to arrive before closing completely
      setTimeout(() => {
        if (this.ws) {
          this.ws.close();
        }
      }, 1000);
    }
  }
}
