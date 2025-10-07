import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { ChatMessage, ConnectionStatus, ConnectionInfo, ChatState } from '../models/chat.models';
import { v4 as uuidv4 } from 'uuid';
import { getOrCreateSSEClientId } from '../models/sse-client-id';

@Injectable({
  providedIn: 'root'
})
export class SSEChatService {
  private eventSource?: EventSource;
  private messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
  private connectionInfoSubject = new BehaviorSubject<ConnectionInfo>({
    status: ConnectionStatus.DISCONNECTED
  });
  private chatStateSubject = new BehaviorSubject<ChatState>({
    messages: [],
    isConnected: false,
    isTyping: false,
    connectionType: 'sse'
  });

  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 3000;
  private reconnectTimer?: any;
  private baseUrl = 'http://localhost:8080';

  public messages$ = this.messagesSubject.asObservable();
  public connectionInfo$ = this.connectionInfoSubject.asObservable();
  public chatState$ = this.chatStateSubject.asObservable();

  constructor(private http: HttpClient, private ngZone: NgZone) {}

  connect(url?: string): void {
    if (this.eventSource?.readyState === EventSource.OPEN) {
      return;
    }

    const clientId = getOrCreateSSEClientId();
    const sseUrl = url || `${this.baseUrl}/sse?clientId=${clientId}`;

    console.log('SSE: Starting connection with clientId', clientId);

    // Clear any existing connection
    this.disconnect();

    // Update state immediately to show connecting
    this.updateConnectionInfo({
      status: ConnectionStatus.CONNECTING,
      url: sseUrl
    });

    this.updateChatState({
      isConnected: false,
      error: undefined
    });

    try {
      this.eventSource = new EventSource(sseUrl);
      this.setupEventSourceHandlers();
    } catch (error) {
      this.handleConnectionError(error);
    }
  }

  private setupEventSourceHandlers(): void {
    if (!this.eventSource) return;

    this.eventSource.onopen = (event) => {
      this.ngZone.run(() => {
        console.log('SSE: Connection opened successfully');
        this.reconnectAttempts = 0;
        this.clearReconnectTimer();

        // Update connection info immediately
        this.updateConnectionInfo({
          status: ConnectionStatus.CONNECTED,
          url: this.eventSource?.url,
          lastConnected: new Date(),
          reconnectAttempts: 0
        });

        // Update chat state immediately
        this.updateChatState({
          isConnected: true,
          error: undefined
        });

        console.log('SSE: State updated to connected');
        // Welcome message will come from the server
      });
    };

    this.eventSource.onmessage = (event) => {
      this.ngZone.run(() => {
        console.log('SSE: Received message:', event.data);
        try {
          const data = JSON.parse(event.data);
          this.handleIncomingMessage(data);
        } catch (error) {
          console.error('SSE: Error parsing message:', error);
          // Handle plain text messages
          this.addBotMessage(event.data);
        }
      });
    };

    this.eventSource.onerror = (event) => {
      this.ngZone.run(() => {
        console.error('SSE error:', event);

        if (this.eventSource?.readyState === EventSource.CLOSED) {
          this.updateConnectionInfo({
            status: ConnectionStatus.DISCONNECTED
          });

          this.updateChatState({
            isConnected: false
          });

          this.addSystemMessage('Disconnected from SSE chat');

          // Attempt to reconnect
          if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.attemptReconnect();
          }
        } else {
          this.handleConnectionError(event);
        }
      });
    };

    // Note: onmessage handler above already processes all SSE messages
    // No need for additional event listeners as SSE sends all data through the default message event
  }

  private handleIncomingMessage(data: any): void {
    console.log('SSE: Processing message type:', data.type, data);

    if (data.type === 'message') {
      console.log('SSE: Adding bot message:', data.content);
      this.addBotMessage(data.content, data.id);
    } else if (data.type === 'typing') {
      console.log('SSE: Updating typing status:', data.isTyping);
      this.updateChatState({ isTyping: data.isTyping });
    } else if (data.type === 'system') {
      console.log('SSE: Adding system message:', data.content);
      this.addSystemMessage(data.content);
    } else if (data.type === 'heartbeat') {
      // Handle heartbeat silently
      console.log('SSE: Heartbeat received');
    } else if (typeof data === 'string') {
      this.addBotMessage(data);
    } else if (data.content) {
      this.addBotMessage(data.content, data.id);
    }
  }

  private handleConnectionError(error: any): void {
    console.error('SSE connection error:', error);

    this.updateConnectionInfo({
      status: ConnectionStatus.ERROR,
      error: 'Connection failed'
    });

    this.updateChatState({
      isConnected: false,
      error: 'Connection failed'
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

  sendMessage(content: string): Observable<any> {
    if (!this.isConnected()) {
      this.addSystemMessage('Cannot send message: Not connected');
      return new Observable(observer => {
        observer.error('Not connected');
      });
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

    // Send to server via HTTP POST (since SSE is unidirectional)
    const clientId = getOrCreateSSEClientId();
    const payload = {
      type: 'message',
      content: content,
      id: message.id,
      timestamp: message.timestamp.toISOString(),
      clientId: clientId
    };

    return this.http.post(`${this.baseUrl}/sse/message`, payload);
  }

  // Convenience method that handles the HTTP response
  sendMessageAndHandle(content: string): void {
    console.log('SSE: Sending message:', content);
    this.sendMessage(content).subscribe({
      next: (response) => {
        console.log('SSE: Message sent successfully to server:', response);
        // Bot response will come through SSE stream, not HTTP response
      },
      error: (error) => {
        console.error('SSE: Error sending message:', error);
        this.addSystemMessage('Failed to send message');
      }
    });
  }

  private addMessage(message: ChatMessage): void {
    this.ngZone.run(() => {
      const currentMessages = this.messagesSubject.value;
      const updatedMessages = [...currentMessages, message];
      this.messagesSubject.next(updatedMessages);
      this.updateChatState({ messages: updatedMessages });
    });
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
    this.ngZone.run(() => {
      const currentInfo = this.connectionInfoSubject.value;
      const newInfo = { ...currentInfo, ...info };
      console.log('SSE: Updating connection info:', info, 'New info:', newInfo);
      this.connectionInfoSubject.next(newInfo);
    });
  }

  private updateChatState(state: Partial<ChatState>): void {
    this.ngZone.run(() => {
      const currentState = this.chatStateSubject.value;
      const newState = { ...currentState, ...state };
      console.log('SSE: Updating chat state:', state, 'New state:', newState);
      this.chatStateSubject.next(newState);
    });
  }

  disconnect(): void {
    console.log('SSE: Disconnecting...');
    this.clearReconnectTimer();

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = undefined;
    }

    this.updateConnectionInfo({
      status: ConnectionStatus.DISCONNECTED
    });

    this.updateChatState({
      isConnected: false
    });

    console.log('SSE: Disconnected and state updated');
  }

  clearMessages(): void {
    console.log('SSE: Clearing messages and refreshing state');
    this.ngZone.run(() => {
      this.messagesSubject.next([]);
      this.updateChatState({
        messages: [],
        isConnected: this.isConnected() // Refresh the connection state
      });
    });
  }

  getConnectionStatus(): ConnectionStatus {
    return this.connectionInfoSubject.value.status;
  }

  isConnected(): boolean {
    const connected = this.eventSource?.readyState === EventSource.OPEN;
    console.log('SSE: isConnected check - EventSource state:', this.eventSource?.readyState, 'Connected:', connected);
    return connected;
  }

  // Method to simulate receiving a message (for testing without backend)
  simulateIncomingMessage(content: string): void {
    this.addBotMessage(content);
  }
}
