import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { ChatWindow } from '../chat-window/chat-window';
import { WebSocketChatService } from '../../services/websocket-chat.service';
import { SSEChatService } from '../../services/sse-chat.service';
import { ChatState, ConnectionStatus } from '../../models/chat.models';

@Component({
  selector: 'app-chat-container',
  imports: [CommonModule, ChatWindow],
  templateUrl: './chat-container.html',
  styleUrl: './chat-container.scss'
})
export class ChatContainer implements OnInit, OnDestroy {
  webSocketChatState: ChatState | null = null;
  sseChatState: ChatState | null = null;
  webSocketConnectionStatus: ConnectionStatus = ConnectionStatus.DISCONNECTED;
  sseConnectionStatus: ConnectionStatus = ConnectionStatus.DISCONNECTED;

  webSocketMessageCount = 0;
  sseMessageCount = 0;

  private subscriptions: Subscription[] = [];

  constructor(
    private webSocketService: WebSocketChatService,
    private sseService: SSEChatService
  ) {}

  ngOnInit(): void {
    this.initializeWebSocketSubscriptions();
    this.initializeSSESubscriptions();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());

    // Clean up connections
    this.webSocketService.disconnect();
    this.sseService.disconnect();
  }

  private initializeWebSocketSubscriptions(): void {
    // Subscribe to WebSocket chat state
    const wsStateSubscription = this.webSocketService.chatState$.subscribe(state => {
      this.webSocketChatState = state;
      this.webSocketMessageCount = state.messages?.length || 0;
    });

    // Subscribe to WebSocket connection status
    const wsConnectionSubscription = this.webSocketService.connectionInfo$.subscribe(info => {
      this.webSocketConnectionStatus = info.status;
    });

    this.subscriptions.push(wsStateSubscription, wsConnectionSubscription);
  }

  private initializeSSESubscriptions(): void {
    // Subscribe to SSE chat state
    const sseStateSubscription = this.sseService.chatState$.subscribe(state => {
      this.sseChatState = state;
      this.sseMessageCount = state.messages?.length || 0;
    });

    // Subscribe to SSE connection status
    const sseConnectionSubscription = this.sseService.connectionInfo$.subscribe(info => {
      this.sseConnectionStatus = info.status;
    });

    this.subscriptions.push(sseStateSubscription, sseConnectionSubscription);
  }

  // WebSocket event handlers
  onWebSocketMessage(message: string): void {
    this.webSocketService.sendMessage(message);
  }

  onWebSocketConnectionToggle(): void {
    if (this.webSocketService.isConnected()) {
      this.webSocketService.disconnect();
    } else {
      this.webSocketService.connect();
    }
  }

  onWebSocketClear(): void {
    this.webSocketService.clearMessages();
  }

  // SSE event handlers
  onSSEMessage(message: string): void {
    this.sseService.sendMessageAndHandle(message);
  }

  onSSEConnectionToggle(): void {
    if (this.sseService.isConnected()) {
      this.sseService.disconnect();
    } else {
      this.sseService.connect();
    }
  }

  onSSEClear(): void {
    this.sseService.clearMessages();
  }

  // Utility methods for template
  getStatusClass(status: ConnectionStatus): string {
    return status.toLowerCase();
  }

  getStatusText(status: ConnectionStatus): string {
    switch (status) {
      case ConnectionStatus.CONNECTED:
        return 'Connected';
      case ConnectionStatus.CONNECTING:
        return 'Connecting...';
      case ConnectionStatus.RECONNECTING:
        return 'Reconnecting...';
      case ConnectionStatus.ERROR:
        return 'Error';
      case ConnectionStatus.DISCONNECTED:
      default:
        return 'Disconnected';
    }
  }

  // Expose enum to template
  get ConnectionStatus() {
    return ConnectionStatus;
  }
}
