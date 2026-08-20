const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:3000');

let sessionId = null;

ws.on('open', () => {
  console.log('Connected to WS');
  ws.send(JSON.stringify({ type: 'start_call' }));
});

ws.on('message', (data) => {
  if (data instanceof Buffer) {
    // ignore binary
    return;
  }
  const msg = JSON.parse(data.toString());
  console.log('Received:', msg);

  if (msg.type === 'call_started') {
    sessionId = msg.sessionId;
    
    // Send mock STT results by sending audio? No, we can't mock STT audio easily.
    // We can just trigger the message handler? No, STT is active and expects PCM.
    // Let's just mock AssemblyAI transcript by finding a way to inject it.
  }
});
