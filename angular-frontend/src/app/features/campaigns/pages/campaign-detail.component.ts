import { Component, OnInit, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { CampaignService, CampaignDto } from '../../../core/campaign.service';
import { Subject } from 'rxjs';
import { ConfirmationDialogComponent } from './campaign-list.component';

@Component({
  selector: 'app-campaign-detail',
  standalone: true,
  imports: [
    CommonModule, 
    MatCardModule, 
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatChipsModule,
    MatDividerModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatDialogModule
  ],
  template: `
    <div class="campaign-detail-container" *ngIf="campaign">
      <!-- Header Section -->
      <mat-toolbar class="page-header">
        <button 
          mat-icon-button 
          class="back-button"
          (click)="goToDashboard()"
          aria-label="Go back to dashboard">
          <mat-icon>arrow_back</mat-icon>
        </button>
        
        <span class="header-title">Campaign Details</span>
        <span class="spacer"></span>

        <button 
          mat-button 
          color="warn" 
          (click)="deleteCampaign()"
          aria-label="Delete campaign">
          Delete
        </button>
      </mat-toolbar>

      <!-- Campaign Status Card -->
      <mat-card class="status-card">
        <mat-card-header>
          <mat-card-title class="prompt-title">{{ campaign.prompt }}</mat-card-title>
          <mat-card-subtitle>
            Created: {{ campaign.createdAt | date:'medium' }}
          </mat-card-subtitle>
        </mat-card-header>
        
        <mat-card-content>
          <div class="status-section">
            <mat-chip 
              [color]="getStatusColor(campaign.status)"
              class="status-chip">
              {{ campaign.status | titlecase }}
            </mat-chip>
          </div>
          
          <!-- Processing State -->
          <div *ngIf="campaign.status === 'processing' || campaign.status === 'pending'" class="processing-state">
            <div class="processing-content">
              <mat-spinner diameter="24" class="spinner"></mat-spinner>
              <p>Generating AI content...</p>
            </div>
          </div>

          <!-- Completed State -->
          <div *ngIf="campaign.status === 'completed'" class="completed-state">
            <mat-divider class="divider"></mat-divider>
            
            <div class="content-section">
              <h3 class="section-title">
                Generated Text
              </h3>
              <div class="text-content">
                <p>{{ campaign.textOutput }}</p>
              </div>
            </div>

            <div *ngIf="campaign.imagePath" class="content-section">
              <mat-divider class="divider"></mat-divider>
              <h3 class="section-title">
                Generated Image
              </h3>
              <div class="image-content">
                <img 
                  [src]="getImageUrl(campaign.imagePath)" 
                  [alt]="campaign.prompt" 
                  class="generated-image"
                  loading="lazy"
                  (error)="onImageError($event)" />
              </div>
            </div>
          </div>

          <!-- Failed State -->
          <div *ngIf="campaign.status === 'failed'" class="failed-state">
            <mat-divider class="divider"></mat-divider>
            <div class="error-content">
              <h3>Generation Failed</h3>
              <p>There was an error generating your content. Please try again.</p>
              <button mat-raised-button color="primary" (click)="refreshCampaign()">
                Retry
              </button>
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>

    <!-- Loading State -->
    <div *ngIf="!campaign" class="loading-container">
      <mat-spinner diameter="48"></mat-spinner>
      <p>Loading campaign...</p>
    </div>
  `,
  styles: [
    `
    .campaign-detail-container {
      max-width: 1000px;
      margin: 0 auto;
    }
    
    .page-header {
      background: transparent;
      padding: 0 16px;
    }
    
    .back-button {
      margin-right: 16px;
      color: var(--text-secondary);
      transition: all 0.2s ease;
      
      &:hover {
        color: var(--text-primary);
        background-color: var(--back-button-hover-bg);
        transform: translateX(-2px);
      }
      
      // Dark mode styling
      body.dark-theme & {
        color: #ff6b35;
        
        &:hover {
          color: #ff8250;
          background-color: rgba(255, 107, 53, 0.1);
        }
      }
    }
    
    .header-title {
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    
    .header-content {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    
    .header-content h1 {
      margin: 0;
    }
    
    .spacer {
      flex: 1 1 auto;
    }
    
    .content-container {
      margin-top: 24px;
    }
    
    .status-section {
      margin-bottom: 24px;
    }
    
    .status-chip {
      margin-left: 8px;
    }
    
    .content-section {
      margin-bottom: 24px;
    }
    
    .section-title {
      margin-bottom: 16px;
    }
    
    .generated-text {
      margin-bottom: 16px;
    }
    
    .generated-image {
      width: 100%;
      max-width: 600px;
      height: auto;
      border-radius: 4px;
    }
    
    .error-content {
      text-align: center;
    }
    
    .error-content h3 {
      margin-bottom: 16px;
    }
    
    .error-content p {
      margin-bottom: 24px;
    }
    
    .divider {
      margin: 24px 0;
    }
    
    .processing-state {
      margin: 24px 0;
      padding: 20px;
      background: var(--card-bg);
      border-radius: 8px;
      border: 1px solid var(--border-color);
    }
    
    .processing-content {
      display: flex;
      align-items: center;
      gap: 16px;
      justify-content: center;
    }
    
    .spinner {
      color: var(--primary-color, #ff6b35);
    }
    
    .processing-content p {
      margin: 0;
      color: var(--text-secondary);
      font-size: 1rem;
      font-weight: 500;
    }
    
    /* Mobile-first responsive design */
    @media (max-width: 600px) {
      .header-content {
        flex-direction: column;
        gap: 16px;
        align-items: stretch;
      }
      
      .header-content h1 {
        text-align: center;
      }
      
      .content-container {
        margin-top: 16px;
      }
    }
    `,
  ],
})
export class CampaignDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly campaignService = inject(CampaignService);
  private readonly snack = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();
  private readonly dialog = inject(MatDialog);

  campaign?: CampaignDto;


  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loadCampaign(id);
    

  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCampaign(id: string): void {
    this.campaignService.getCampaignById(id).subscribe({
      next: (c) => (this.campaign = c),
      error: () => {
        this.snack.open('Failed to load campaign', 'Close', { duration: 3000 });
        this.router.navigate(['/campaigns']);
      }
    });
  }

  deleteCampaign(): void {
    if (!this.campaign) return;

    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: { 
        message: 'Are you sure you want to delete this campaign? This action cannot be undone.' 
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // User confirmed deletion
        this.campaignService.deleteCampaign(this.campaign!.campaignId).subscribe({
          next: () => {
            this.snack.open('Campaign deleted successfully', 'Close', { duration: 3000 });
            this.router.navigate(['/campaigns']);
          },
          error: (error) => {
            console.error('Failed to delete campaign:', error);
            this.snack.open('Failed to delete campaign. Please try again.', 'Close', { duration: 4000 });
          }
        });
      }
    });
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'completed': return 'accent';
      case 'processing': return 'primary';
      case 'failed': return 'warn';
      default: return '';
    }
  }

  getImageUrl(imagePath: string): string {
    if (!imagePath) return '';
    // The backend serves images at /static/ path, so we need to construct the full URL
    return `http://localhost:3000${imagePath}`;
  }

  onImageError(event: Event): void {
    // Fallback to a default image or handle the error appropriately
    const imgElement = event.target as HTMLImageElement;
    imgElement.src = 'assets/default-image.png'; // Replace with your default image path
  }

  refreshCampaign(): void {
    if (!this.campaign) return;
    this.loadCampaign(this.campaign.campaignId);
  }

  goToDashboard(): void {
    this.router.navigate(['/campaigns']);
  }
}