export class AudioCaptureAdapter {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private onAudioData: (data: ArrayBuffer) => void;

  constructor(onAudioData: (data: ArrayBuffer) => void) {
    this.onAudioData = onAudioData;
  }

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('[Audio] microphone permission granted');
      
      this.audioContext = new AudioContext({ sampleRate: 16000 });
      console.log(`[Audio] context created, input sample rate: ${this.audioContext.sampleRate}`);
      
      await this.audioContext.audioWorklet.addModule('/pcm-processor.js');
      
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.workletNode = new AudioWorkletNode(this.audioContext, 'pcm-processor');
      
      this.workletNode.port.onmessage = (event) => {
        const pcm16Buffer = event.data as ArrayBuffer;
        this.onAudioData(pcm16Buffer);
      };
      
      this.source.connect(this.workletNode);
      this.workletNode.connect(this.audioContext.destination);
      
      console.log('[Audio] capture started, output format: PCM16 mono 16000Hz');
    } catch (err) {
      console.error('[Audio] failed to start capture', err);
      throw err;
    }
  }

  stop() {
    console.log('[Audio] stopping capture');
    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode.port.close();
      this.workletNode = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
  }
}
