import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { BehaviorSubject, Observable } from 'rxjs';

export interface CampaignUpdate {
  type: 'campaign-created' | 'campaign-updated' | 'campaign-deleted';
  data: any;
  timestamp: string;
}

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private socket: Socket | null = null;
  private connected$ = new BehaviorSubject<boolean>(false);
  private campaignUpdates$ = new BehaviorSubject<CampaignUpdate | null>(null);

  constructor() {}

  connect(): void {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io('http://localhost:3000', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.connected$.next(true);
      
      this.socket?.emit('join-campaigns');
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      this.connected$.next(false);
    });

    this.socket.on('connected', (data) => {
      console.log('WebSocket message:', data);
    });

    this.socket.on('campaign-update', (update: CampaignUpdate) => {
      console.log('Campaign update received:', update);
      this.campaignUpdates$.next(update);
    });

    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.emit('leave-campaigns');
      this.socket.disconnect();
      this.socket = null;
      this.connected$.next(false);
    }
  }

  get connected(): Observable<boolean> {
    return this.connected$.asObservable();
  }

  get campaignUpdates(): Observable<CampaignUpdate | null> {
    return this.campaignUpdates$.asObservable();
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  emit(event: string, data: any): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    }
  }
}