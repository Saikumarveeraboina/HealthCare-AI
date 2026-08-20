export interface ITTSProvider {
  /**
   * Generates a streaming response for the given text.
   * Yields binary audio buffers.
   */
  generateStream(text: string): AsyncGenerator<Buffer, void, unknown>;
}
