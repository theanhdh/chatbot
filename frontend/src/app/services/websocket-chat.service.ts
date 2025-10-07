import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, timer } from 'rxjs';
import { ChatMessage, ConnectionStatus, ConnectionInfo, ChatState } from '../models/chat.models';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
  providedIn: 'root'
})
export class WebSocketChatService {
  private websocket?: WebSocket;
  private messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
  private connectionInfoSubject = new BehaviorSubject<ConnectionInfo>({
    status: ConnectionStatus.DISCONNECTED
  });
  private chatStateSubject = new BehaviorSubject<ChatState>({
    messages: [],
    isConnected: false,
    isTyping: false,
    connectionType: 'websocket'
  });

  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 3000;
  private reconnectTimer?: any;

  public messages$ = this.messagesSubject.asObservable();
  public connectionInfo$ = this.connectionInfoSubject.asObservable();
  public chatState$ = this.chatStateSubject.asObservable();

  constructor() {}

  connect(url: string = 'ws://localhost:8080/chat'): void {
    if (this.websocket?.readyState === WebSocket.OPEN) {
      return;
    }

    this.updateConnectionInfo({
      status: ConnectionStatus.CONNECTING,
      url: url
    });

    try {
      this.websocket = new WebSocket(url);
      this.setupWebSocketEventHandlers();
    } catch (error) {
      this.handleConnectionError(error);
    }
  }

  private setupWebSocketEventHandlers(): void {
    if (!this.websocket) return;

    this.websocket.onopen = (event) => {
      console.log('WebSocket connected:', event);
      this.reconnectAttempts = 0;
      this.clearReconnectTimer();

      this.updateConnectionInfo({
        status: ConnectionStatus.CONNECTED,
        url: this.websocket?.url,
        lastConnected: new Date(),
        reconnectAttempts: 0
      });

      this.updateChatState({
        isConnected: true,
        error: undefined
      });

      // Send a welcome message from the system
      this.addSystemMessage('Connected to WebSocket chat');
    };

    this.websocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleIncomingMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        // Handle plain text messages
        this.addBotMessage(event.data);
      }
    };

    this.websocket.onclose = (event) => {
      console.log('WebSocket disconnected:', event);
      this.updateConnectionInfo({
        status: ConnectionStatus.DISCONNECTED
      });

      this.updateChatState({
        isConnected: false
      });

      this.addSystemMessage('Disconnected from WebSocket chat');

      // Attempt to reconnect if not a normal closure
      if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.attemptReconnect();
      }
    };

    this.websocket.onerror = (event) => {
      console.error('WebSocket error:', event);
      this.handleConnectionError(event);
    };
  }

  private handleIncomingMessage(data: any): void {
    if (data.type === 'message') {
      this.addBotMessage(data.content, data.id);
    } else if (data.type === 'typing') {
      this.updateChatState({ isTyping: data.isTyping });
    } else if (data.type === 'system') {
      this.addSystemMessage(data.content);
    } else {
      // Fallback for simple string messages
      this.addBotMessage(data.toString());
    }
  }

  private handleConnectionError(error: any): void {
    console.error('WebSocket connection error:', error);

    this.updateConnectionInfo({
      status: ConnectionStatus.ERROR,
      error: error.message || 'Connection failed'
    });

    this.updateChatState({
      isConnected: false,
      error: error.message || 'Connection failed'
    });

    this.addSystemMessage('Connection error occurred');
    this.attemptReconnect();
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.addSystemMessage('Maximum reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    this.updateConnectionInfo({
      status: ConnectionStatus.RECONNECTING,
      reconnectAttempts: this.reconnectAttempts
    });

    this.addSystemMessage(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    this.reconnectTimer = setTimeout(() => {
      const currentUrl = this.connectionInfoSubject.value.url;
      if (currentUrl) {
        this.connect(currentUrl);
      }
    }, this.reconnectInterval);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
  }

  sendMessage(content: string): void {
    if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
      this.addSystemMessage('Cannot send message: Not connected');
      return;
    }

    const message: ChatMessage = {
      id: uuidv4(),
      content: content,
      timestamp: new Date(),
      sender: 'user',
      type: 'text'
    };

    // Add user message to chat immediately
    this.addMessage(message);

    // Send to server
    try {
      const payload = {
        type: 'message',
        content: content,
        id: message.id,
        timestamp: message.timestamp.toISOString()
      };
      this.websocket.send(JSON.stringify(payload));
    } catch (error) {
      console.error('Error sending message:', error);
      this.addSystemMessage('Failed to send message');
    }
  }

  private addMessage(message: ChatMessage): void {
    const currentMessages = this.messagesSubject.value;
    const updatedMessages = [...currentMessages, message];
    this.messagesSubject.next(updatedMessages);
    this.updateChatState({ messages: updatedMessages });
  }

  private addBotMessage(content: string, id?: string): void {
    const message: ChatMessage = {
      id: id || uuidv4(),
      content: content,
      timestamp: new Date(),
      sender: 'bot',
      type: 'text'
    };
    this.addMessage(message);
  }

  private addSystemMessage(content: string): void {
    const message: ChatMessage = {
      id: uuidv4(),
      content: content,
      timestamp: new Date(),
      sender: 'bot',
      type: 'system'
    };
    this.addMessage(message);
  }

  private updateConnectionInfo(info: Partial<ConnectionInfo>): void {
    const currentInfo = this.connectionInfoSubject.value;
    this.connectionInfoSubject.next({ ...currentInfo, ...info });
  }

  private updateChatState(state: Partial<ChatState>): void {
    const currentState = this.chatStateSubject.value;
    this.chatStateSubject.next({ ...currentState, ...state });
  }

  disconnect(): void {
    this.clearReconnectTimer();

    if (this.websocket) {
      this.websocket.close(1000, 'User initiated disconnect');
      this.websocket = undefined;
    }

    this.updateConnectionInfo({
      status: ConnectionStatus.DISCONNECTED
    });

    this.updateChatState({
      isConnected: false
    });
  }

  clearMessages(): void {
    this.messagesSubject.next([]);
    this.updateChatState({ messages: [] });
  }

  getConnectionStatus(): ConnectionStatus {
    return this.connectionInfoSubject.value.status;
  }

  isConnected(): boolean {
    return this.websocket?.readyState === WebSocket.OPEN;
  }
}
