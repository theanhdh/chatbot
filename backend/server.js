const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const http = require('http');

const app = express();
const port = process.env.PORT || 8080;

// Middleware
app.use(cors({
  origin: ['http://localhost:4200', 'http://127.0.0.1:4200'],
  credentials: true
}));
app.use(express.json());

// Create HTTP server
const server = http.createServer(app);

// WebSocket server
const wss = new WebSocket.Server({ 
  server,
  path: '/chat'
});

// Store active SSE connections
const sseClients = new Map();

// Mock responses for the chatbot
const mockResponses = [
  "Hello! How can I help you today?",
  "That's an interesting question! Let me think about that...",
  "I understand what you're saying. Here's my perspective:",
  "Thanks for sharing that with me!",
  "Could you tell me more about that?",
  "I'm here to help! What else would you like to know?",
  "That makes sense. Let me provide some additional information:",
  "Great question! I'd be happy to help with that.",
  "I appreciate you asking. Here's what I think:",
  "Let me help you with that right away!",
  "That's a good point you've raised.",
  "I'm processing your request. Please give me a moment...",
  "Based on what you've told me, I'd suggest:",
  "I see what you mean. Here's my take on it:",
  "Excellent! I'm glad we're having this conversation."
];

// Function to get random mock response
function getRandomResponse() {
  return mockResponses[Math.floor(Math.random() * mockResponses.length)];
}

// Function to simulate typing delay
function getRandomDelay() {
  return Math.random() * 2000 + 1000; // 1-3 seconds
}

// WebSocket connection handling
wss.on('connection', (ws, req) => {
  console.log('New WebSocket client connected');
  
  // Send welcome message
  const welcomeMessage = {
    type: 'system',
    content: 'Connected to WebSocket chat server',
    id: uuidv4(),
    timestamp: new Date().toISOString()
  };
  
  ws.send(JSON.stringify(welcomeMessage));

  // Handle incoming messages
  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log('Received WebSocket message:', message);

      // Echo the user message back (optional, for testing)
      // ws.send(JSON.stringify({
      //   type: 'echo',
      //   content: `Echo: ${message.content}`,
      //   id: uuidv4(),
      //   timestamp: new Date().toISOString()
      // }));

      // Send typing indicator
      ws.send(JSON.stringify({
        type: 'typing',
        isTyping: true,
        timestamp: new Date().toISOString()
      }));

      // Simulate bot response with delay
      setTimeout(() => {
        // Stop typing indicator
        ws.send(JSON.stringify({
          type: 'typing',
          isTyping: false,
          timestamp: new Date().toISOString()
        }));

        // Send bot response
        const botResponse = {
          type: 'message',
          content: getRandomResponse(),
          id: uuidv4(),
          timestamp: new Date().toISOString(),
          sender: 'bot'
        };

        ws.send(JSON.stringify(botResponse));
      }, getRandomDelay());

    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        content: 'Failed to process message',
        id: uuidv4(),
        timestamp: new Date().toISOString()
      }));
    }
  });

  // Handle connection close
  ws.on('close', () => {
    console.log('WebSocket client disconnected');
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// SSE endpoint for Server-Sent Events
app.get('/sse', (req, res) => {
  // Accept a clientId from query param (for per-client responses)
  let clientId = req.query.clientId;
  if (!clientId) {
    clientId = uuidv4();
  }
  console.log('New SSE client connected:', clientId);

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Store connection
  const clientData = {
    id: clientId,
    res: res,
    connected: true
  };
  sseClients.set(clientId, clientData);
  console.log(`SSE client ${clientId} connected. Total clients: ${sseClients.size}`);

  // Send initial connection message (include clientId)
  const welcomeData = {
    type: 'system',
    content: 'Connected to SSE chat server',
    id: uuidv4(),
    timestamp: new Date().toISOString(),
    clientId: clientId
  };
  res.write(`data: ${JSON.stringify(welcomeData)}\n\n`);

  // Keep connection alive with heartbeat
  const heartbeat = setInterval(() => {
    if (clientData.connected) {
      try {
        res.write(`data: ${JSON.stringify({
          type: 'heartbeat',
          timestamp: new Date().toISOString()
        })}\n\n`);
      } catch (error) {
        console.error(`Error sending heartbeat to client ${clientId}:`, error);
        clearInterval(heartbeat);
        sseClients.delete(clientId);
      }
    } else {
      clearInterval(heartbeat);
    }
  }, 30000); // Send heartbeat every 30 seconds

  // Handle client disconnect
  req.on('close', () => {
    console.log(`SSE client ${clientId} disconnected`);
    clientData.connected = false;
    sseClients.delete(clientId);
    clearInterval(heartbeat);
    console.log(`Total SSE clients: ${sseClients.size}`);
  });

  req.on('error', (error) => {
    console.error(`SSE client ${clientId} error:`, error);
    clientData.connected = false;
    sseClients.delete(clientId);
    clearInterval(heartbeat);
  });
});

// Function to broadcast message to all SSE clients
function broadcastToSSEClients(message) {
  const messageData = `data: ${JSON.stringify(message)}\n\n`;
  const disconnectedClients = [];

  sseClients.forEach((client, clientId) => {
    try {
      if (client.connected) {
        client.res.write(messageData);
      }
    } catch (error) {
      console.error(`Error broadcasting to SSE client ${clientId}:`, error);
      disconnectedClients.push(clientId);
    }
  });

  // Clean up disconnected clients
  disconnectedClients.forEach(clientId => {
    sseClients.delete(clientId);
  });

  console.log(`Broadcasted message to ${sseClients.size} SSE clients`);
}

// HTTP endpoint to send messages to SSE (for frontend to post messages)
app.post('/sse/message', async (req, res) => {
  try {
    const { content, clientId } = req.body;
    console.log('Received SSE message:', content, 'from client:', clientId);

    // Respond immediately to the HTTP request
    res.json({
      success: true,
      message: 'Message received and processing'
    });

    // Helper to send to a single client
    function sendToClient(id, message) {
      const client = sseClients.get(id);
      if (client && client.connected) {
        client.res.write(`data: ${JSON.stringify(message)}\n\n`);
      }
    }

    // Send typing indicator to this client only
    sendToClient(clientId, {
      type: 'typing',
      isTyping: true,
      timestamp: new Date().toISOString()
    });

    // Simulate bot response with delay
    setTimeout(() => {
      // Stop typing indicator
      sendToClient(clientId, {
        type: 'typing',
        isTyping: false,
        timestamp: new Date().toISOString()
      });

      // Send bot response to this client only
      const botResponse = {
        type: 'message',
        content: getRandomResponse(),
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        sender: 'bot'
      };
      sendToClient(clientId, botResponse);
    }, getRandomDelay());

  } catch (error) {
    console.error('Error processing SSE message:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process message'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    services: {
      websocket: 'running',
      sse: 'running'
    }
  });
});

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: 'Chatbot Backend Server',
    endpoints: {
      websocket: 'ws://localhost:8080/chat',
      sse: 'http://localhost:8080/sse',
      health: 'http://localhost:8080/health'
    }
  });
});

// Start server
server.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
  console.log(`📡 WebSocket endpoint: ws://localhost:${port}/chat`);
  console.log(`📡 SSE endpoint: http://localhost:${port}/sse`);
  console.log(`🏥 Health check: http://localhost:${port}/health`);
});