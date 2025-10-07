import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, OnChanges, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule, UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ChatMessage, ConnectionStatus, ChatState } from '../../models/chat.models';

@Component({
  selector: 'app-chat-window',
  imports: [CommonModule, FormsModule, UpperCasePipe],
  templateUrl: './chat-window.html',
  styleUrl: './chat-window.scss'
})
export class ChatWindow implements OnInit, OnDestroy, OnChanges, AfterViewChecked {
  @Input() title: string = 'Chat';
  @Input() connectionType: 'websocket' | 'sse' = 'websocket';
  @Input() chatState: ChatState | null = null;
  @Input() connectionStatus: ConnectionStatus = ConnectionStatus.DISCONNECTED;

  @Output() messagesSent = new EventEmitter<string>();
  @Output() connectionToggled = new EventEmitter<void>();
  @Output() messagesCleared = new EventEmitter<void>();

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;

  currentMessage: string = '';
  messages: ChatMessage[] = [];
  isConnected: boolean = false;
  isTyping: boolean = false;

  private subscriptions: Subscription[] = [];
  private shouldScrollToBottom = true;

  ngOnInit(): void {
    if (this.chatState) {
      this.updateFromChatState(this.chatState);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private updateFromChatState(state: ChatState): void {
    this.messages = state.messages || [];
    this.isConnected = state.isConnected;
    this.isTyping = state.isTyping;
    this.shouldScrollToBottom = true;
  }

  // Update the component when chatState input changes
  ngOnChanges(): void {
    if (this.chatState) {
      this.updateFromChatState(this.chatState);
    }
  }

  sendMessage(): void {
    if (this.currentMessage.trim() && this.isConnected) {
      this.messagesSent.emit(this.currentMessage.trim());
      this.currentMessage = '';
      this.shouldScrollToBottom = true;

      // Focus back to input after sending
      setTimeout(() => {
        if (this.messageInput) {
          this.messageInput.nativeElement.focus();
        }
      }, 100);
    }
  }

  toggleConnection(): void {
    this.connectionToggled.emit();
  }

  clearMessages(): void {
    this.messagesCleared.emit();
  }

  trackByMessageId(index: number, message: ChatMessage): string {
    return message.id;
  }

  formatTime(timestamp: Date): string {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  getStatusText(): string {
    switch (this.connectionStatus) {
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

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        const element = this.messagesContainer.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    } catch (err) {
      console.error('Error scrolling to bottom:', err);
    }
  }

  // Expose ConnectionStatus enum to template
  get ConnectionStatus() {
    return ConnectionStatus;
  }
}
