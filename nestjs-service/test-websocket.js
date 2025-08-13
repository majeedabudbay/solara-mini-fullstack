const WebSocket = require('ws');

console.log('🧪 Testing WebSocket connection...');

const ws = new WebSocket('ws://localhost:3000');

ws.on('open', function open() {
  console.log('WebSocket connected successfully!');
  
  ws.send(JSON.stringify({ type: 'ping' }));
  
  ws.send(JSON.stringify({ type: 'subscribe' }));
});

ws.on('message', function message(data) {
  try {
    const parsed = JSON.parse(data.toString());
    console.log('Received message:', parsed);
  } catch (error) {
    console.log('Received raw message:', data.toString());
  }
});

ws.on('error', function error(err) {
  console.error('WebSocket error:', err.message);
});

ws.on('close', function close() {
  console.log('WebSocket connection closed');
});

setTimeout(() => {
  console.log('Closing test connection...');
  ws.close();
  process.exit(0);
}, 5000);