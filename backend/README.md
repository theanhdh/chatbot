# Chatbot Backend

A Node.js backend server that provides WebSocket and Server-Sent Events (SSE) endpoints for the chatbot frontend.

## Features

- **WebSocket Chat**: Real-time bidirectional communication
- **Server-Sent Events**: Unidirectional server-to-client messaging
- **Mock Bot Responses**: Simulated chatbot responses with typing indicators
- **CORS Support**: Configured for frontend development
- **Health Check**: Endpoint to verify server status

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Production

```bash
npm start
```

## Endpoints

### WebSocket
- **URL**: `ws://localhost:8080/chat`
- **Description**: Real-time chat with mock bot responses

### Server-Sent Events
- **GET** `http://localhost:8080/sse` - SSE stream
- **POST** `http://localhost:8080/sse/message` - Send message and get bot response

### HTTP
- **GET** `http://localhost:8080/` - Server information
- **GET** `http://localhost:8080/health` - Health check

## Message Format

### WebSocket Messages
```json
{
  "type": "message",
  "content": "Hello!",
  "id": "uuid",
  "timestamp": "2025-10-07T01:30:00.000Z",
  "sender": "user"
}
```

### SSE Message Post
```json
{
  "content": "Hello!"
}
```

## Mock Responses

The server includes a variety of mock responses to simulate a chatbot conversation. Responses include:
- Greeting messages
- Follow-up questions
- Helpful responses
- Thinking indicators
- Processing messages

## Configuration

- **Port**: 8080 (configurable via PORT environment variable)
- **CORS**: Configured for localhost:4200 (Angular dev server)
- **Reconnection**: Automatic reconnection support
- **Typing Delays**: 1-3 second random delays for realistic feel