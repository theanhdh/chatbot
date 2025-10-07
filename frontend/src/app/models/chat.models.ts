export interface ChatMessage {
  id: string;
  content: string;
  timestamp: Date;
  sender: 'user' | 'bot';
  type: 'text' | 'typing' | 'system';
}

export interface ChatState {
  messages: ChatMessage[];
  isConnected: boolean;
  isTyping: boolean;
  connectionType: 'websocket' | 'sse';
  error?: string;
}

export enum ConnectionStatus {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error',
  RECONNECTING = 'reconnecting'
}

export interface ConnectionInfo {
  status: ConnectionStatus;
  url?: string;
  lastConnected?: Date;
  reconnectAttempts?: number;
  error?: string;
}

export interface ChatConfig {
  websocketUrl: string;
  sseUrl: string;
  reconnectInterval: number;
  maxReconnectAttempts: number;
}

export interface TypingIndicator {
  isTyping: boolean;
  user?: string;
  timestamp?: Date;
}
