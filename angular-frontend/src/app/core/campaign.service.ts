import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, Subject, BehaviorSubject } from 'rxjs';
import { io, Socket } from 'socket.io-client';

export type CampaignStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface CampaignDto {
  campaignId: string;
  userId: string;
  prompt: string;
  status: string;
  textOutput?: string;
  imagePath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignUpdate {
  campaignId: string;
  status: CampaignStatus;
  textOutput?: string;
  imagePath?: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class CampaignService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000/campaigns';
  
  private socket: Socket | null = null;
  private campaignUpdates$ = new Subject<CampaignUpdate>();
  private isConnected$ = new BehaviorSubject<boolean>(false);

  constructor() {
    this.initializeSocketIO();
  }

  getCampaignUpdates(): Observable<CampaignUpdate> {
    return this.campaignUpdates$.asObservable();
  } 

  getConnectionStatus(): Observable<boolean> {
    return this.isConnected$.asObservable();
  }

  private initializeSocketIO(): void {
    try {
      this.socket = io('http://localhost:3000', {
        transports: ['websocket'],
        withCredentials: true
      });
      
      this.socket.on('connect', () => {
        console.log('Socket.IO connected');
        this.isConnected$.next(true);
      });

      this.socket.on('disconnect', () => {
        console.log('Socket.IO disconnected');
        this.isConnected$.next(false);
      });

      this.socket.on('campaign_update', (message: any) => {
        console.log('Raw Socket.IO message received:', message);
        try {
          const update: CampaignUpdate = (message && message.data) ? message.data : message;
          console.log('Parsed campaign update:', update);
          console.log('Campaign ID type:', typeof update.campaignId, 'Value:', update.campaignId);
          this.campaignUpdates$.next(update);
        } catch (e) {
          console.error('Failed to handle campaign_update message', message, e);
        }
      });

      this.socket.on('connected', (data) => {
        console.log('Connected message:', data);
      });

      this.socket.on('error', (error) => {
        console.error('Socket.IO error:', error);
        this.isConnected$.next(false);
      });
    } catch (error) {
      console.error('Failed to initialize Socket.IO:', error);
      this.isConnected$.next(false);
    }
  }

  refreshCampaign(campaignId: string): Observable<CampaignDto> {
    return this.getCampaignById(campaignId);
  }

  ngOnDestroy(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  createCampaign(prompt: string): Observable<{ campaignId: string; status: string }> {
    return this.http.post<{ campaignId: string; status: string }>(this.baseUrl, { prompt });
  }

  getCampaignById(id: string): Observable<CampaignDto> {
    return this.http.get<CampaignDto>(`${this.baseUrl}/${id}`);
  }

  deleteCampaign(id: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }

  listCampaigns(params?: {
    limit?: number;
    offset?: number;
    status?: CampaignStatus;
    q?: string;
  }): Observable<CampaignDto[]> {
    return this.http
      .get<{ total: number; items: CampaignDto[] }>(this.baseUrl, { params: params as any })
      .pipe(map((res) => res.items));
  }
}