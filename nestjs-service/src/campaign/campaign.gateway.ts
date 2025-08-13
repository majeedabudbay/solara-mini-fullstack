import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

export type CampaignStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface CampaignUpdate {
  campaignId: string;
  status: CampaignStatus;
  textOutput?: string;
  imagePath?: string;
  updatedAt: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
    credentials: true,
  },
})
export class CampaignGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(CampaignGateway.name);
  private clients: Set<Socket> = new Set();

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    this.clients.add(client);
    this.logger.log(`Client connected. Total clients: ${this.clients.size}`);
    
    client.emit('connected', {
      type: 'connection',
      message: 'Connected to campaign updates',
      timestamp: new Date().toISOString()
    });
  }

  handleDisconnect(client: Socket) {
    this.clients.delete(client);
    this.logger.log(`Client disconnected. Total clients: ${this.clients.size}`);
  }

  broadcastCampaignUpdate(update: CampaignUpdate) {
    this.logger.log(`Broadcasting campaign update: ${update.campaignId} - ${update.status}`);
    
    this.server.emit('campaign_update', {
      type: 'campaign_update',
      data: update,
      timestamp: new Date().toISOString()
    });
  }

  broadcastCampaignCreated(campaignId: string, status: CampaignStatus) {
    const update: CampaignUpdate = {
      campaignId,
      status,
      updatedAt: new Date().toISOString()
    };
    
    this.broadcastCampaignUpdate(update);
  }

  broadcastStatusChange(campaignId: string, status: CampaignStatus) {
    const update: CampaignUpdate = {
      campaignId,
      status,
      updatedAt: new Date().toISOString()
    };
    
    this.broadcastCampaignUpdate(update);
  }

  broadcastTextGenerated(campaignId: string, textOutput: string) {
    const update: CampaignUpdate = {
      campaignId,
      status: 'processing' as CampaignStatus,
      textOutput,
      updatedAt: new Date().toISOString()
    };
    
    this.broadcastCampaignUpdate(update);
  }

  broadcastImageGenerated(campaignId: string, imagePath: string) {
    const update: CampaignUpdate = {
      campaignId,
      status: 'completed' as CampaignStatus,
      imagePath,
      updatedAt: new Date().toISOString()
    };
    
    this.broadcastCampaignUpdate(update);
  }

  broadcastCampaignCompleted(campaignId: string, textOutput: string, imagePath: string) {
    const update: CampaignUpdate = {
      campaignId,
      status: 'completed' as CampaignStatus,
      textOutput,
      imagePath,
      updatedAt: new Date().toISOString()
    };
    
    this.broadcastCampaignUpdate(update);
  }

  broadcastCampaignFailed(campaignId: string, error?: string) {
    const update: CampaignUpdate = {
      campaignId,
      status: 'failed' as CampaignStatus,
      updatedAt: new Date().toISOString()
    };
    
    this.broadcastCampaignUpdate(update);
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket, payload: any) {
    client.emit('pong', {
      type: 'pong',
      timestamp: new Date().toISOString()
    });
  }

  @SubscribeMessage('subscribe')
  handleSubscribe(client: Socket, payload: any) {
    this.logger.log(`Client subscribed to campaign updates`);
    client.emit('subscribed', {
      type: 'subscribed',
      message: 'Subscribed to campaign updates',
      timestamp: new Date().toISOString()
    });
  }
}