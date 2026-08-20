const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:3000');
ws.on('open', () => {
  console.log('Opened, sending start_call');
  ws.send(JSON.stringify({type: 'start_call'}));
});
ws.on('message', msg => console.log('RCV:', msg.toString()));
ws.on('close', () => console.log('Closed'));
