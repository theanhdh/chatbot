# Dual Chat Interface - WebSocket vs SSE

A modern chatbot application demonstrating the differences between WebSocket and Server-Sent Events (SSE) for real-time communication. Built with Angular frontend and Node.js backend.

## 🚀 Features

- **Dual Chat Windows**: Side-by-side comparison of WebSocket and SSE
- **Real-time Communication**: Both WebSocket and SSE implementations
- **Mock Bot Responses**: Intelligent mock responses with typing indicators
- **Connection Status**: Visual indicators for connection state
- **Responsive Design**: Works on desktop and mobile devices
- **Auto-reconnection**: Automatic reconnection with retry logic
- **Modern UI**: Clean, professional chat interface

## 🏗️ Architecture

```
chatbot/
├── frontend/          # Angular 20+ application
│   ├── src/app/
│   │   ├── components/
│   │   │   ├── chat-window/      # Reusable chat component
│   │   │   └── chat-container/   # Main container
│   │   ├── services/
│   │   │   ├── websocket-chat.service.ts
│   │   │   └── sse-chat.service.ts
│   │   └── models/
│   │       └── chat.models.ts
│   └── ...
└── backend/           # Node.js server
    ├── server.js      # Main server file
    ├── package.json
    └── README.md
```

## 🛠️ Technologies

### Frontend
- **Angular 20+**: Latest Angular with standalone components
- **TypeScript**: Type-safe development
- **SCSS**: Modern styling with animations
- **RxJS**: Reactive programming for real-time updates
- **Angular Material**: UI components and theming

### Backend
- **Node.js**: JavaScript runtime
- **Express.js**: Web framework
- **ws**: WebSocket library
- **CORS**: Cross-origin resource sharing
- **UUID**: Unique identifier generation

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Angular CLI

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd chatbot
```

2. **Setup Backend**
```bash
cd backend
npm install
npm run dev
```
The backend server will start on `http://localhost:8080`

3. **Setup Frontend**
```bash
cd ../frontend
npm install
ng serve
```
The frontend will be available at `http://localhost:4200`

## 📡 API Endpoints

### WebSocket
- **Connection**: `ws://localhost:8080/chat`
- **Features**: Bidirectional real-time communication

### Server-Sent Events
- **Stream**: `GET http://localhost:8080/sse`
- **Send Message**: `POST http://localhost:8080/sse/message`

### HTTP
- **Health Check**: `GET http://localhost:8080/health`
- **Server Info**: `GET http://localhost:8080/`

## 💬 How It Works

### WebSocket Flow
1. Client connects to WebSocket server
2. User sends message through WebSocket
3. Server processes and responds via same WebSocket
4. Real-time bidirectional communication

### SSE Flow
1. Client opens SSE connection for receiving messages
2. User sends message via HTTP POST
3. Server responds immediately via HTTP
4. Future messages (if any) come through SSE stream

## 🎨 UI Features

- **Modern Chat Interface**: Professional chat bubbles and layout
- **Connection Indicators**: Visual status for both connections
- **Typing Indicators**: Shows when bot is "typing"
- **Message Timestamps**: Display when messages were sent
- **Responsive Design**: Works on all screen sizes
- **Clear Chat**: Option to clear conversation history

## 🔧 Configuration

### Backend Configuration
Edit `backend/server.js`:
```javascript
const port = process.env.PORT || 8080;
```

### Frontend Configuration
Edit service URLs in:
- `frontend/src/app/services/websocket-chat.service.ts`
- `frontend/src/app/services/sse-chat.service.ts`

## 🧪 Testing

### Manual Testing
1. Start both backend and frontend servers
2. Open `http://localhost:4200`
3. Test both chat windows:
   - Click "Connect" buttons
   - Send messages in both windows
   - Observe different behaviors
   - Test reconnection by stopping/starting backend

### Connection States
- **Disconnected**: Red indicator
- **Connecting**: Orange indicator with animation
- **Connected**: Green indicator
- **Reconnecting**: Orange indicator with retry count
- **Error**: Red indicator with error message

## 📝 Mock Responses

The backend includes 15+ different mock responses:
- Greetings and acknowledgments
- Follow-up questions
- Processing indicators
- Helpful responses
- Conversational replies

## 🚦 Development Status

- ✅ Angular frontend with dual chat windows
- ✅ WebSocket service with auto-reconnection
- ✅ SSE service with HTTP posting
- ✅ Node.js backend with both endpoints
- ✅ Mock bot responses with typing simulation
- ✅ Professional UI with connection indicators
- ✅ Responsive design
- ✅ Error handling and reconnection logic

## 🔮 Future Enhancements

- Database integration for message persistence
- User authentication and sessions
- Real AI chatbot integration
- File upload support
- Emoji and rich text support
- Multi-user chat rooms
- Message encryption
- Push notifications

## 📄 License

This project is for demonstration purposes. Feel free to use and modify as needed.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Note**: This is a demonstration project showing the architectural differences between WebSocket and SSE for real-time communication. Both implementations include proper error handling, reconnection logic, and modern UI patterns.