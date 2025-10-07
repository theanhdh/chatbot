#!/usr/bin/env node

// Simple test script to verify backend endpoints
const WebSocket = require('ws');
const { EventSource } = require('eventsource'); // npm install eventsource

console.log('🧪 Testing Chatbot Backend Endpoints...\n');

// Test HTTP endpoints first
const baseUrl = 'http://localhost:8080';

async function testHTTPEndpoints() {
  console.log('📡 Testing HTTP endpoints...');
  
  try {
    // Test health endpoint
    const healthResponse = await fetch(`${baseUrl}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health check:', healthData.status);
    
    // Test root endpoint
    const rootResponse = await fetch(`${baseUrl}/`);
    const rootData = await rootResponse.json();
    console.log('✅ Root endpoint:', rootData.message);
    
  } catch (error) {
    console.error('❌ HTTP endpoints failed:', error.message);
  }
}

function testWebSocket() {
  console.log('\n🔌 Testing WebSocket...');
  
  const ws = new WebSocket('ws://localhost:8080/chat');
  
  ws.on('open', () => {
    console.log('✅ WebSocket connected');
    
    // Send test message after a short delay
    setTimeout(() => {
      ws.send(JSON.stringify({
        type: 'message',
        content: 'Hello WebSocket!',
        id: 'test-' + Date.now(),
        timestamp: new Date().toISOString()
      }));
    }, 1000);
  });
  
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log('📨 WebSocket message:', message.type, '-', message.content);
      
      // Close after receiving bot response
      if (message.type === 'message' && message.sender === 'bot') {
        setTimeout(() => {
          ws.close();
          testSSE();
        }, 1000);
      }
    } catch (error) {
      console.log('📨 WebSocket raw message:', data.toString());
    }
  });
  
  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error.message);
    testSSE();
  });
}

function testSSE() {
  console.log('\n📡 Testing SSE...');
  
  const eventSource = new EventSource('http://localhost:8080/sse');
  
  eventSource.onopen = () => {
    console.log('✅ SSE connected');
    
    // Send test message after connection
    setTimeout(async () => {
      try {
        const response = await fetch('http://localhost:8080/sse/message', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content: 'Hello SSE!' })
        });
        
        const result = await response.json();
        console.log('📤 SSE message sent:', result.success);
      } catch (error) {
        console.error('❌ Failed to send SSE message:', error.message);
      }
    }, 1000);
  };
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type !== 'heartbeat') {
        console.log('📨 SSE message:', data.type, '-', data.content);
      }
      
      // Close after receiving bot response
      if (data.type === 'message' && data.sender === 'bot') {
        setTimeout(() => {
          eventSource.close();
          console.log('\n🎉 All tests completed!');
          process.exit(0);
        }, 1000);
      }
    } catch (error) {
      console.log('📨 SSE raw message:', event.data);
    }
  };
  
  eventSource.onerror = (error) => {
    console.error('❌ SSE error:', error);
    eventSource.close();
    console.log('\n🏁 Tests completed with errors');
    process.exit(1);
  };
}

// Run tests
async function runTests() {
  await testHTTPEndpoints();
  testWebSocket();
}

// Give server time to start if just launched
setTimeout(runTests, 2000);