export class AudioPlayerQueue {
  private context: AudioContext;
  private queue: Float32Array[] = [];
  private isPlaying = false;
  private nextStartTime = 0;

  constructor() {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.context = new AudioContextClass({ sampleRate: 16000 });
  }

  private leftoverByte: number | null = null;

  public enqueuePcm16(buffer: ArrayBuffer) {
    if (!this.isPlaying && this.queue.length === 0) {
      const startT = (window as any).callStartTime || Date.now();
      console.log(`[PERF] frontend first audio received (+${Date.now() - startT}ms)`);
    }
    console.log(`[AUDIO] received binary chunk: ${buffer.byteLength} bytes`);
    let uint8Array = new Uint8Array(buffer);
    
    if (this.leftoverByte !== null) {
      const merged = new Uint8Array(uint8Array.length + 1);
      merged[0] = this.leftoverByte;
      merged.set(uint8Array, 1);
      uint8Array = merged;
      this.leftoverByte = null;
    }

    if (uint8Array.length % 2 !== 0) {
      this.leftoverByte = uint8Array[uint8Array.length - 1];
      uint8Array = uint8Array.slice(0, uint8Array.length - 1);
    }

    const dataView = new DataView(uint8Array.buffer, uint8Array.byteOffset, uint8Array.byteLength);
    const float32Array = new Float32Array(uint8Array.length / 2);
    
    for (let i = 0; i < float32Array.length; i++) {
      const int16 = dataView.getInt16(i * 2, true); // true = little-endian
      float32Array[i] = int16 / 32768.0;
    }

    console.log(`[AUDIO] decoded samples: ${float32Array.length}`);
    this.queue.push(float32Array);
    console.log(`[AUDIO] queue length: ${this.queue.length}`);
    
    this.scheduleQueue();
  }

  private scheduleQueue() {
    if (this.context.state === 'suspended') {
      this.context.resume().catch(console.error);
    }

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.nextStartTime = this.context.currentTime;
    }

    while (this.queue.length > 0) {
      const chunk = this.queue.shift();
      if (!chunk) continue;

      const audioBuffer = this.context.createBuffer(1, chunk.length, 16000);
      audioBuffer.getChannelData(0).set(chunk);

      const source = this.context.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.context.destination);

      // If we've fallen behind, reset nextStartTime to current time to avoid overlapping/rushing
      if (this.nextStartTime < this.context.currentTime) {
        this.nextStartTime = this.context.currentTime;
      }

      const startT = (window as any).callStartTime || Date.now();
      console.log(`[PERF] playback started (+${Date.now() - startT}ms)`);
      source.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;
      console.log(`[AUDIO] playback scheduled until: ${this.nextStartTime}`);

      source.onended = () => {
        console.log(`[AUDIO] playback ended`);
        // If nothing is left and we've reached the end of the scheduled time
        if (this.queue.length === 0 && this.context.currentTime >= this.nextStartTime) {
           this.isPlaying = false;
        }
      };
    }
  }

  public stop() {
    this.queue = [];
    this.isPlaying = false;
    this.nextStartTime = 0;
    this.leftoverByte = null;
    if (this.context.state !== 'closed') {
      // Re-create the context to forcefully stop all currently playing nodes
      this.context.close().catch(console.error);
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.context = new AudioContextClass({ sampleRate: 16000 });
    }
  }
}
