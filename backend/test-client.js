const WebSocket = require('ws');

const testSession = (name) => {
  return new Promise((resolve) => {
    const ws = new WebSocket('ws://localhost:3000');
    
    ws.on('open', () => {
      console.log(`[${name}] Connected`);
    });

    ws.on('message', (data) => {
      const msg = JSON.parse(data);
      console.log(`[${name}] Received:`, msg);
      
      if (msg.type === 'status' && msg.status === 'connected') {
        ws.send(JSON.stringify({ type: 'start_call' }));
      }
      
      if (msg.type === 'call_started') {
        setTimeout(() => {
          ws.send(JSON.stringify({ type: 'end_call' }));
        }, 500);
      }

      if (msg.type === 'call_ended') {
        resolve();
      }
    });
  });
};

const run = async () => {
  console.log('Testing two simultaneous sessions...');
  await Promise.all([testSession('Client A'), testSession('Client B')]);
  console.log('Tests completed successfully.');
  process.exit(0);
};

run();
