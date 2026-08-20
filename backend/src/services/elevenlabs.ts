import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { ITTSProvider } from './interfaces/ITTSProvider';

export class ElevenLabsProvider implements ITTSProvider {
  private client: ElevenLabsClient;
  private voiceId: string;

  constructor() {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID;

    if (!apiKey) {
      throw new Error('ELEVENLABS_API_KEY is not defined in environment');
    }
    if (!voiceId) {
      throw new Error('ELEVENLABS_VOICE_ID is not defined in environment');
    }

    this.client = new ElevenLabsClient({ apiKey });
    this.voiceId = voiceId;
  }

  async *generateStream(text: string): AsyncGenerator<Buffer, void, unknown> {
    console.log(`[TTS] request started`);
    const startTime = Date.now();
    let firstChunkReceived = false;

    try {
      const response = await this.client.textToSpeech.convert(this.voiceId, {
        text,
        modelId: 'eleven_flash_v2_5',
        outputFormat: 'pcm_16000'
      });

      for await (const chunk of response) {
        if (!firstChunkReceived) {
          firstChunkReceived = true;
          const ttfa = Date.now() - startTime;
          console.log(`[TTS] first audio received`);
          console.log(`[TTS] TTFA: ${ttfa} ms`);
        }
        yield Buffer.from(chunk);
      }

      const totalLatency = Date.now() - startTime;
      console.log(`[TTS] stream completed`);
      console.log(`[TTS] total latency: ${totalLatency} ms`);
    } catch (error) {
      console.error('[TTS] Error generating stream:', error);
      throw error;
    }
  }
}
