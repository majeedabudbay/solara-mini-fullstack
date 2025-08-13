import { Component, OnInit, inject, Inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatDividerModule } from '@angular/material/divider';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CampaignService, CampaignDto } from '../../../core/campaign.service';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { WebSocketService, CampaignUpdate } from '../../../core/websocket.service';


@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, CommonModule],
  template: `
    <div class="confirmation-dialog">
      <div class="dialog-header">
        <h2 mat-dialog-title class="dialog-title">
          <span class="warning-text">warning</span>
        </h2>
      </div>
      
      <mat-dialog-content class="dialog-content">
        <p class="dialog-message">{{ data.message }}</p>
      </mat-dialog-content>
      
      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button mat-dialog-close class="cancel-button">
          Cancel
        </button>
        <button mat-raised-button color="warn" [mat-dialog-close]="true" class="delete-button">
          <mat-icon>delete</mat-icon>
          Delete
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .confirmation-dialog {
      padding: 0;
      overflow: hidden;
    }
    
    .dialog-header {
      background: var(--card-bg);
      border-bottom: 1px solid var(--border-color);
      padding: 20px 24px 16px 24px;
      margin: -24px -24px 0 -24px;
      overflow: hidden;
    }
    
    .dialog-title {
      margin: 0;
      text-align: center;
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--text-primary);
      overflow: hidden;
    }
    
    .warning-text {
      color: #ff9800;
      text-transform: lowercase;
      font-size: 1.25rem;
      font-weight: 600;
    }
    
    .dialog-content {
      padding: 24px 0;
      min-height: 80px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    
    .dialog-message {
      margin: 0;
      font-size: 1rem;
      line-height: 1.5;
      color: var(--text-secondary);
      text-align: center;
      max-width: 320px;
      overflow: hidden;
    }
    
    .dialog-actions {
      padding: 8px 0 0 0;
      margin: 0;
      gap: 12px;
      justify-content: center;
      overflow: hidden;
    }
    
    .cancel-button {
      color: var(--text-secondary);
      border: 1px solid var(--border-color);
      padding: 8px 20px;
      border-radius: 8px;
      transition: all 0.2s ease;
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.04);
        border-color: var(--text-secondary);
      }
    }
    
    .delete-button {
      background-color: #f44336 !important;
      color: white !important;
      padding: 8px 20px;
      border-radius: 8px;
      transition: all 0.2s ease;
      
      &:hover {
        background-color: #d32f2f !important;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(244, 67, 54, 0.3);
      }
      
      .mat-icon {
        margin-right: 8px;
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    }
    
    /* Dark mode specific hover states */
    :host-context(.dark-theme) .cancel-button:hover {
      background-color: rgba(255, 255, 255, 0.08);
    }
    
    :host-context(.light-theme) .cancel-button:hover {
      background-color: rgba(0, 0, 0, 0.04);
    }
  `]
})
export class ConfirmationDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: { message: string }) {}
}

@Component({
  selector: 'app-campaign-list',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatGridListModule,
    MatDividerModule,
    MatToolbarModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTooltipModule,
  ],
  template: `
    <div class="campaign-list-container">
      <!-- Header Section -->
      <div class="page-header">
        <div class="header-content">
          <div class="header-text">
            <h1>My Campaigns</h1>
            <p class="header-subtitle">AI-powered content generation</p>
          </div>
        </div>
      </div>

      <!-- Filters Section -->
      <div class="filter-section" *ngIf="campaigns.length > 0">
        <div class="filters-row">
          <mat-form-field appearance="outline" class="status-filter">
            <mat-label>Filter by status</mat-label>
            <mat-select [(value)]="statusFilter" (selectionChange)="onStatusFilterChange($event.value)">
              <mat-option value="">All campaigns</mat-option>
              <mat-option value="pending">Pending</mat-option>
              <mat-option value="processing">Processing</mat-option>
              <mat-option value="completed">Completed</mat-option>
              <mat-option value="failed">Failed</mat-option>
            </mat-select>
          </mat-form-field>
          
          <button mat-raised-button color="primary" (click)="createCampaign()" class="create-campaign-button">
            <mat-icon>add</mat-icon>
            New Campaign
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div class="loading-container" *ngIf="loading && campaigns.length === 0">
        <mat-spinner diameter="32"></mat-spinner>
        <p>Loading your campaigns...</p>
      </div>

      <!-- Empty State - Only show when no campaigns exist AND no filter is applied -->
      <div *ngIf="!loading && campaigns.length === 0 && !statusFilter" class="empty-state-content">
                 <div class="empty-icon-wrapper">
           <mat-icon class="empty-icon">campaign</mat-icon>
         </div>
        <h2 class="empty-state-title">You haven't created a campaign yet</h2>
        <p class="empty-state-description">Get started by creating your first campaign to generate AI-powered content</p>
        <button mat-raised-button color="primary" (click)="createCampaign()" class="create-first-campaign-button">
          <mat-icon>add</mat-icon>
          Create Your First Campaign
        </button>
      </div>

      <!-- Filter No Results State - Show when filter is applied but returns no results -->
      <div *ngIf="!loading && campaigns.length === 0 && statusFilter" class="filter-no-results">
        <div class="no-results-icon-wrapper">
          <mat-icon class="no-results-icon">search_off</mat-icon>
        </div>
        <h2 class="no-results-title">No campaigns found</h2>
        <p class="no-results-description">No campaigns match the selected status "{{ statusFilter | titlecase }}". Try a different filter or clear the filter to see all campaigns.</p>
        <button mat-button color="primary" (click)="clearStatusFilter()" class="clear-filter-button">
          <mat-icon>clear</mat-icon>
          Clear Filter
        </button>
      </div>

      <!-- Campaigns Grid -->
      <div class="campaign-grid" *ngIf="campaigns.length > 0">
        <mat-card 
          class="campaign-card" 
          *ngFor="let campaign of campaigns; trackBy: trackById"
          (click)="viewCampaignDetails(campaign.campaignId)">
          
          <!-- Campaign Header -->
          <div class="card-header">
            <h3 class="campaign-title">{{ campaign.prompt }}</h3>
            <div class="campaign-meta">
              <span class="campaign-date">{{ campaign.createdAt | date:'short' }}</span>
              <div class="status-and-actions">
                <mat-chip 
                  [class]="'status-badge ' + campaign.status"
                  class="status-chip">
                  {{ campaign.status | titlecase }}
                </mat-chip>
                <button 
                  mat-icon-button 
                  class="delete-button"
                  (click)="deleteCampaign(campaign.campaignId); $event.stopPropagation()"
                  aria-label="Delete campaign">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>
          </div>
          
          <!-- Generated Text Preview - Now Above Image -->
          <div class="card-text-preview" *ngIf="campaign.textOutput">
            <p class="text-preview">{{ campaign.textOutput | slice:0:150 }}{{ campaign.textOutput.length > 150 ? '...' : '' }}</p>
          </div>
          
          <!-- Campaign Image -->
          <div class="card-image">
            <img 
              *ngIf="campaign.imagePath && campaign.status === 'completed'" 
              [src]="getImageUrl(campaign.imagePath)" 
              [alt]="campaign.prompt"
              (error)="onImageError($event)"
              loading="lazy">
            
            <!-- Loading state for pending/processing campaigns -->
            <div *ngIf="campaign.status === 'pending' || campaign.status === 'processing'" class="image-loading">
              <mat-spinner diameter="32" class="loading-spinner"></mat-spinner>
              <p class="loading-text">Generating...</p>
            </div>
            
            <!-- No image state for failed campaigns -->
            <div *ngIf="!campaign.imagePath && campaign.status === 'failed'" class="image-placeholder">
              No image generated
            </div>
          </div>
          
          <!-- Card Actions - Only Delete Button (moved to header) -->
          <div class="card-actions" *ngIf="false">
            <!-- Hidden - delete button moved to header -->
          </div>
        </mat-card>
      </div>
      
      <!-- Mobile Infinite Scroll Loading Indicator -->
      <div *ngIf="loadingMore" class="loading-more-indicator">
        <mat-spinner diameter="32"></mat-spinner>
        <p>Loading more campaigns...</p>
      </div>
    </div>
  `,
  styles: [
    `
    .campaign-list-container {
      max-width: 1200px;
      margin: 0 auto;
      width: 100%;
      min-height: calc(100vh - 200px);
      display: flex;
      flex-direction: column;
      justify-content: flex-start; /* Changed from center to flex-start */
      overflow-y: auto; /* Ensure scrolling works */
    }
    
    .page-header {
      margin-bottom: 64px;
      text-align: center;
      padding-top: 24px;
      
      /* Mobile breathing room below header */
      @media (max-width: 600px) {
        padding-top: 36px; /* +12px extra padding */
      }
    }
    
    .header-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
    }
    
    .header-text h1 {
      margin: 0;
      font-size: 2.75rem;
      font-weight: 600;
      color: var(--text-primary);
      letter-spacing: -0.025em;
      line-height: 1.05;
    }
    
    .header-subtitle {
      margin: 0;
      font-size: 1.125rem;
      color: var(--text-secondary);
      font-weight: 400;
      line-height: 1.3;
    }
    
    .filter-section {
      margin-bottom: 40px;
    }

    .filters-row {
      display: flex;
      gap: 20px;
      
      /* Better alignment for web/desktop */
      @media (min-width: 601px) {
        justify-content: center;
        flex-direction: row;
        gap: 24px;
      }
    }
    
    .status-filter {
      min-width: 220px;
      
      /* Simple height matching */
      ::ng-deep .mat-mdc-form-field {
        height: 56px;
      }
      
      ::ng-deep .mat-mdc-form-field-flex {
        height: 56px;
      }
      
      ::ng-deep .mat-mdc-text-field-wrapper {
        height: 56px;
      }
      
      ::ng-deep .mat-mdc-form-field-infix {
        padding: 16px 0;
        min-height: 24px;
      }
    }
    
    .create-campaign-button {
      padding: 14px 28px;
      font-size: 1rem;
      font-weight: 500;
      border-radius: 12px;
      background-color: #ff6b35 !important;
      color: white !important;
      transition: all 0.2s ease;
      white-space: nowrap;
      height: 56px; /* Match the form field height */
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      
      &:hover {
        background-color: #e55a2b !important;
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
      }
      
      .mat-icon {
        margin-right: 8px;
        vertical-align: middle;
      }
    }
    
    .campaign-grid {
      margin-top: 40px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 24px;
      padding: 0 20px;
    }
    
    .campaign-card {
      width: 100%;
      min-height: 300px;
      cursor: pointer;
      transition: all 0.2s ease;
      background-color: var(--card-bg);
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid var(--border-color);
      
      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12) !important;
        border-color: var(--border-color);
      }
    }
    
    .card-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-color);
    }
    
    .campaign-title {
      margin: 0 0 8px 0;
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--text-primary);
      letter-spacing: -0.01em;
    }
    
    .campaign-meta {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 8px;
    }
    
    .campaign-date {
      font-size: 0.875rem;
      color: #6b6b6b;
      font-weight: 500;
    }
    
    .status-chip {
      margin: 0;
    }

    .status-and-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    
    .card-text-preview {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-color);
      background-color: var(--card-bg);
    }

    .text-preview {
      margin: 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
      line-height: 1.4;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
    }
    
    .card-image {
      position: relative;
      width: calc(100% - 40px);
      height: 160px;
      overflow: hidden;
      border-radius: 8px;
      background-color: var(--card-bg);
      margin: 0 20px 20px 20px;
    }
    
    .card-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .image-placeholder {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--card-bg);
      color: var(--text-secondary);
      font-size: 1rem;
      font-weight: 500;
    }

    .image-loading {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background-color: rgba(255, 255, 255, 0.8);
      border-radius: 8px;
      z-index: 1;
    }

    .loading-spinner {
      color: #ff6b35;
    }

    .loading-text {
      margin-top: 10px;
      color: #6b6b6b;
      font-size: 0.875rem;
      font-weight: 500;
    }
    
    .card-actions {
      padding: 16px 20px;
      border-top: 1px solid var(--border-color);
      display: flex;
      justify-content: space-between;
      gap: 10px;
    }
    
    .delete-button {
      padding: 8px;
      line-height: 1;
      background-color: transparent !important;
      border-radius: 8px;
      transition: all 0.2s ease;
      
      &:hover {
        background-color: rgba(244, 67, 54, 0.1) !important;
        transform: scale(1.05);
      }
      
      .mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
        line-height: 20px;
        color: #f44336; /* Red color for delete */
      }
    }
    
    .empty-state-content {
      text-align: center;
      padding: 80px 24px;
      max-width: 520px;
      margin: 0 auto;
    }
    
    .empty-icon-wrapper {
      margin-bottom: 32px;
      
      .empty-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 120px;
        height: 120px;
        background: linear-gradient(135deg, rgba(255, 107, 53, 0.1) 0%, rgba(255, 107, 53, 0.05) 100%);
        border-radius: 50%;
        margin: 0 auto;
        
        .mat-icon {
          font-size: 4rem;
          width: 4rem;
          height: 4rem;
          color: #ff6b35 !important;
          opacity: 0.9;
        }
      }
      
      
      @media (max-width: 600px) {
        margin-bottom: 24px;
      }
    }
    
    .empty-state-title {
      margin: 0 0 20px 0;
      font-size: 1.875rem;
      font-weight: 600;
      color: var(--text-primary);
      line-height: 1.2;
      letter-spacing: -0.01em;
    }
    
    .empty-state-description {
      margin: 0 0 40px 0;
      font-size: 1.125rem;
      color: var(--text-secondary);
      line-height: 1.5;
      font-weight: 400;
    }
    
    .create-first-campaign-button {
      padding: 18px 36px;
      font-size: 1.125rem;
      font-weight: 500;
      border-radius: 12px;
      background-color: #ff6b35 !important;
      color: white !important;
      transition: all 0.2s ease;
      white-space: nowrap;
      
      &:hover {
        background-color: #e55a2b !important;
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
      }
      
      .mat-icon {
        margin-right: 8px;
        vertical-align: middle;
      }
    }
    
    /* Filter No Results State */
    .filter-no-results {
      text-align: center;
      padding: 80px 24px;
      max-width: 520px;
      margin: 0 auto;
    }
    
    .no-results-icon-wrapper {
      margin-bottom: 32px;
      
      .no-results-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 120px;
        height: 120px;
        background: linear-gradient(135deg, rgba(255, 107, 53, 0.1) 0%, rgba(255, 107, 53, 0.05) 100%);
        border-radius: 50%;
        margin: 0 auto;
        
        .mat-icon {
          font-size: 4rem;
          width: 4rem;
          height: 4rem;
          color: #ff6b35 !important;
          opacity: 0.9;
        }
      }
    }
    
    .no-results-title {
      margin: 0 0 20px 0;
      font-size: 1.875rem;
      font-weight: 600;
      color: var(--text-primary);
      line-height: 1.2;
      letter-spacing: -0.01em;
    }
    
    .no-results-description {
      margin: 0 0 40px 0;
      font-size: 1.125rem;
      color: var(--text-secondary);
      line-height: 1.5;
      font-weight: 400;
    }
    
    .clear-filter-button {
      padding: 14px 28px;
      font-size: 1rem;
      font-weight: 500;
      border-radius: 12px;
      color: #ff6b35 !important;
      border: 2px solid #ff6b35 !important;
      background-color: transparent !important;
      transition: all 0.2s ease;
      
      &:hover {
        background-color: #ff6b35 !important;
        color: white !important;
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
      }
      
      .mat-icon {
        margin-right: 8px;
        vertical-align: middle;
      }
    }
    
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      padding: 120px 24px;
      
      p {
        margin: 0;
        color: #6b6b6b;
        font-size: 1.125rem;
        font-weight: 500;
      }
    }
    
    .loading-more-indicator {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      padding: 120px 24px;
      
      p {
        margin: 0;
        color: #6b6b6b;
        font-size: 1.125rem;
        font-weight: 500;
      }
    }
    
    /* Mobile-first responsive design */
    @media (max-width: 600px) {
      .campaign-list-container {
        min-height: calc(100vh - 120px);
        padding-top: 24px;
        overflow-y: visible;
      }
      
      .page-header {
        margin-bottom: 32px;
        padding-top: 16px;
      }
      
      .header-text h1 {
        font-size: 2.25rem;
      }
      
      .header-subtitle {
        font-size: 1rem;
      }
      
      .filter-section {
        padding: 0 16px;
      }

      .filters-row {
        flex-direction: column;
        gap: 16px;
        align-items: stretch;
      }
      
      .status-filter {
        min-width: auto;
        width: 100%;
      }
      
      .create-campaign-button {
        width: 100%;
        padding: 16px 24px;
      }
      
      .campaign-grid {
        margin-top: 32px;
        gap: 16px;
        padding: 0 16px;
        grid-template-columns: 1fr;
        margin-bottom: 80px;
      }
      
      .campaign-card {
        min-height: 280px;
      }
      
      .card-image {
        width: calc(100% - 32px);
        height: 140px;
        margin: 0 16px 16px 16px;
      }
      
      .empty-state-content {
        padding: 60px 24px;
      }
      
      .empty-icon-wrapper {
        margin-bottom: 20px;
        
        .empty-icon {
          width: 100px;
          height: 100px;
          
          .mat-icon {
            font-size: 3.5rem;
            width: 3.5rem;
            height: 3.5rem;
          }
        }
      }
      
      .empty-state-title {
        font-size: 1.5rem;
        margin-bottom: 16px;
      }
      
      .empty-state-description {
        font-size: 1rem;
        margin-bottom: 32px;
      }
      
      .create-first-campaign-button {
        font-size: 1rem;
        padding: 16px 28px;
      }
      
      .filter-no-results {
        padding: 60px 24px;
      }
      
      .no-results-icon-wrapper {
        margin-bottom: 20px;
        
        .no-results-icon {
          width: 100px;
          height: 100px;
          
          .mat-icon {
            font-size: 3.5rem;
            width: 3.5rem;
            height: 3.5rem;
          }
        }
      }
      
      .no-results-title {
        font-size: 1.5rem;
        margin-bottom: 16px;
      }
      
      .no-results-description {
        font-size: 1rem;
        margin-bottom: 32px;
      }
      
      .clear-filter-button {
        font-size: 1rem;
        padding: 16px 28px;
      }
    }
    
    @media (max-width: 960px) {
      .campaign-list-container {
        padding: 0;
      }
      
      .page-header {
        margin-bottom: 48px;
      }
    }
    `,
  ],
})
export class CampaignListComponent implements OnInit, OnDestroy {
  private readonly campaignService = inject(CampaignService);
  private readonly webSocketService = inject(WebSocketService);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroy$ = new Subject<void>();

  campaigns: CampaignDto[] = [];
  loading = false;
  loadingMore = false;
  
  pageSize = 10;
  currentPage = 1;
  hasMore = true;
  
  statusFilter = '';

  ngOnInit(): void {
    this.loadCampaigns();
    
    window.addEventListener('scroll', () => this.onScroll());
    
    this.subscribeToCampaignUpdates();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    window.removeEventListener('scroll', () => this.onScroll());
  }

  loadCampaigns(): void {
    if (this.loading) return;
    
    this.loading = true;
    
    this.loadCampaignsForInfiniteScroll();
  }
  
  private loadCampaignsForInfiniteScroll(): void {
    console.log('Loading campaigns for infinite scroll:', {
      limit: this.pageSize,
      offset: (this.currentPage - 1) * this.pageSize,
      status: this.statusFilter
    });
    
    const params: any = {
      limit: this.pageSize,
      offset: (this.currentPage - 1) * this.pageSize
    };
    
    if (this.statusFilter && this.statusFilter.trim() !== '') {
      params.status = this.statusFilter;
    }
    
    this.campaignService.listCampaigns(params).subscribe({
      next: (campaigns: CampaignDto[]) => {
        console.log('Campaigns loaded for infinite scroll:', campaigns.length);
        
        if (this.currentPage === 1) {
          this.campaigns = campaigns;
        } else {
          this.campaigns = [...this.campaigns, ...campaigns];
        }
        
        this.loading = false;
        
        this.hasMore = campaigns.length === this.pageSize;
      },
      error: (error: any) => {
        console.error('Error loading campaigns for infinite scroll:', error);
        this.snack.open('Failed to load campaigns', 'Close', { duration: 3000 });
        this.loading = false;
      }
    });
  }
  
  loadMoreCampaigns(): void {
    if (this.loadingMore || !this.hasMore) return;
    
    this.loadingMore = true;
    this.currentPage++;
    
    const params: any = {
      limit: this.pageSize,
      offset: (this.currentPage - 1) * this.pageSize
    };
    
    if (this.statusFilter && this.statusFilter.trim() !== '') {
      params.status = this.statusFilter;
    }
    
    this.campaignService.listCampaigns(params).subscribe({
      next: (campaigns: CampaignDto[]) => {
        this.campaigns = [...this.campaigns, ...campaigns];
        this.loadingMore = false;
        
        this.hasMore = campaigns.length === this.pageSize;
      },
      error: (error: any) => {
        console.error('Error loading more campaigns:', error);
        this.snack.open('Failed to load more campaigns', 'Close', { duration: 3000 });
        this.currentPage--;
        this.loadingMore = false;
      }
    });
  }
  
  onScroll(): void {
    if (this.loadingMore || !this.hasMore) return;
    
    const scrollPosition = window.scrollY + window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;
    
    if (scrollPosition >= documentHeight - 100) {
      this.loadMoreCampaigns();
    }
  }

  onStatusFilterChange(status: string): void {
    this.statusFilter = status;
    this.resetInfiniteScroll();
    
    this.loadCampaigns();
  }

  private resetInfiniteScroll(): void {
    this.currentPage = 1;
    this.hasMore = true;
  }

  createCampaign(): void {
    this.router.navigate(['/campaigns/create']);
  }

  viewCampaignDetails(campaignId: string): void {
    this.router.navigate(['/campaigns', campaignId]);
  }

  deleteCampaign(campaignId: string): void {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: { 
        message: 'Are you sure you want to delete this campaign? This action cannot be undone.' 
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.campaignService.deleteCampaign(campaignId).subscribe({
          next: () => {
            this.snack.open('Campaign deleted successfully', 'Close', { 
              duration: 3000
            });
            this.resetInfiniteScroll();
            this.loadCampaigns();
          },
          error: (error) => {
            console.error('Failed to delete campaign:', error);
            this.snack.open('Failed to delete campaign. Please try again.', 'Close', { 
              duration: 4000
            });
          }
        });
      }
    });
  }

  trackById(_: number, c: CampaignDto): string {
    return c.campaignId;
  }

  getImageUrl(imagePath: string): string {
    if (!imagePath) return '';
    // The backend serves images at /static/ path, so we need to construct the full URL
    return `http://localhost:3000${imagePath}`;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/placeholder.png'; // Fallback to a placeholder image
  }

  clearStatusFilter(): void {
    this.statusFilter = '';
    this.resetInfiniteScroll();
    
    this.loadCampaigns();
  }

  private subscribeToCampaignUpdates(): void {
    this.webSocketService.campaignUpdates
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (update: CampaignUpdate | null) => {
          if (update) {
            console.log('Received real-time update for campaign:', update.data?.id || 'unknown');
            this.handleCampaignUpdate(update);
          }
        },
        error: (error: any) => {
          console.error('Error in campaign updates subscription:', error);
        }
      });
    
    this.webSocketService.connected
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (isConnected: boolean) => {
          console.log('WebSocket connection status:', isConnected ? 'Connected' : 'Disconnected');
        }
      });
  }
  
  private handleCampaignUpdate(update: CampaignUpdate): void {
    console.log('Processing campaign update:', update);
    
    const campaignData = update.data;
    if (!campaignData || !campaignData.id) {
      console.log('Invalid campaign update data:', update);
      return;
    }
    
    console.log('Current campaigns in list:', this.campaigns.map(c => ({ id: c.campaignId, status: c.status })));
    
    const campaignIndex = this.campaigns.findIndex(c => c.campaignId === campaignData.id);
    console.log('Looking for campaign ID:', campaignData.id);
    console.log('Found at index:', campaignIndex);
    
    if (campaignIndex !== -1) {
      console.log('Updating existing campaign at index:', campaignIndex);
      
      const updatedCampaign = { ...this.campaigns[campaignIndex] };
      updatedCampaign.status = campaignData.status;
      updatedCampaign.updatedAt = campaignData.updatedAt;
      
      if (campaignData.textOutput !== undefined) {
        updatedCampaign.textOutput = campaignData.textOutput;
        console.log('Updated text output for campaign:', campaignData.id);
      }
      if (campaignData.imagePath !== undefined) {
        updatedCampaign.imagePath = campaignData.imagePath;
        console.log('Updated image path for campaign:', campaignData.id);
      }
      
      this.campaigns[campaignIndex] = updatedCampaign;
      
      this.campaigns = [...this.campaigns];
      
      console.log('Campaign updated in real-time:', campaignData.id);
      console.log('Current campaigns count:', this.campaigns.length);
      
      if (campaignData.status === 'completed') {
        this.snack.open('Campaign completed! Check out the generated content.', 'Close', { duration: 4000 });
      }
    } else {
      console.log('Campaign not in current list:', campaignData.id);
      
      if (campaignData.status === 'pending' || campaignData.status === 'processing') {
        console.log('New campaign detected, refreshing list...');
        this.loadCampaigns();
      } else if (campaignData.status === 'completed' || campaignData.status === 'failed') {
        console.log('Campaign completed/failed but not in current view, refreshing...');
        this.loadCampaigns();
      }
    }
  }
}