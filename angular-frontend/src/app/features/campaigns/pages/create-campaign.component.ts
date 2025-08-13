import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { CampaignService } from '../../../core/campaign.service';

@Component({
  selector: 'app-create-campaign',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="create-campaign-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <h1>Create New Campaign</h1>
          <p class="header-subtitle">Generate AI-powered content for your brand</p>
        </div>
      </div>

      <!-- Form Card -->
      <div class="form-card">
        <form [formGroup]="campaignForm" (ngSubmit)="onSubmit()" class="campaign-form">
          <mat-form-field appearance="outline" class="prompt-field">
            <mat-label>Campaign Prompt</mat-label>
            <textarea 
              matInput 
              formControlName="prompt" 
              placeholder="Describe what you want to generate..."
              rows="4"
              class="prompt-textarea">
            </textarea>
            <mat-error *ngIf="campaignForm.get('prompt')?.hasError('required')">
              Prompt is required
            </mat-error>
          </mat-form-field>

          <div class="form-actions">
            <button 
              type="button" 
              mat-button 
              class="cancel-button"
              (click)="onCancel()">
              Cancel
            </button>
            <button 
              type="submit" 
              mat-raised-button 
              color="primary" 
              class="create-button"
              [disabled]="campaignForm.invalid || isSubmitting">
              <mat-spinner 
                *ngIf="isSubmitting" 
                diameter="20" 
                class="button-spinner">
              </mat-spinner>
              <span *ngIf="!isSubmitting">Create Campaign</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
    .create-campaign-container {
      max-width: 800px;
      margin: 0 auto;
      width: 100%;
      min-height: calc(100vh - 200px);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 0 24px;
    }
    
    .page-header {
      margin-bottom: 48px;
      text-align: left;
      width: 100%;
      max-width: 600px;
    }
    
    .header-content h1 {
      margin: 0 0 20px 0;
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
    
    .form-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
      padding: 48px;
      width: 100%;
      max-width: 600px;
      transition: all 0.3s ease;
      
      &:hover {
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
      }
    }
    
    .campaign-form {
      display: flex;
      flex-direction: column;
      gap: 32px;
    }
    
    .prompt-field {
      width: 100%;
      
      .mat-mdc-form-field {
        width: 100%;
      }
      
      .mat-mdc-text-field-wrapper {
        border-radius: 12px;
        background-color: #fafafa;
        transition: all 0.2s ease;
        
        &:hover {
          background-color: #f5f5f5;
        }
      }
      
      .mat-mdc-form-field-focus-overlay {
        background-color: transparent;
      }
      
      .mdc-text-field--outlined:not(.mdc-text-field--disabled) .mdc-notched-outline__leading,
      .mdc-text-field--outlined:not(.mdc-text-field--disabled) .mdc-notched-outline__notch,
      .mdc-text-field--outlined:not(.mdc-text-field--disabled) .mdc-notched-outline__trailing {
        border-color: #e0e0e0;
        border-radius: 12px;
      }
      
      .mdc-text-field--outlined:not(.mdc-text-field--disabled).mdc-text-field--focused .mdc-notched-outline__leading,
      .mdc-text-field--outlined:not(.mdc-text-field--disabled).mdc-text-field--focused .mdc-notched-outline__notch,
      .mdc-text-field--outlined:not(.mdc-text-field--disabled).mdc-text-field--focused .mdc-notched-outline__trailing {
        border-color: #ff6b35;
        border-width: 2px;
      }
    }
    
    .prompt-textarea {
      font-family: inherit;
      font-size: 1rem;
      line-height: 1.6;
      color: var(--text-primary);
      resize: vertical;
      min-height: 120px;
      
      &::placeholder {
        color: var(--text-secondary);
        opacity: 0.7;
      }
    }
    
    .form-actions {
      display: flex;
      gap: 16px;
      justify-content: flex-end;
      align-items: center;
      padding-top: 16px;
    }
    
    .cancel-button {
      padding: 12px 24px;
      font-size: 1rem;
      font-weight: 500;
      color: var(--text-secondary);
      border-radius: 12px;
      transition: all 0.2s ease;
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.04);
        color: var(--text-primary);
      }
    }
    
    .create-button {
      padding: 14px 28px;
      font-size: 1rem;
      font-weight: 500;
      border-radius: 12px;
      background-color: #ff6b35 !important;
      color: white !important;
      transition: all 0.2s ease;
      white-space: nowrap;
      min-width: 160px;
      
      &:hover:not(:disabled) {
        background-color: #e55a2b !important;
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
      }
      
      &:disabled {
        background-color: #ccc !important;
        color: #666 !important;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
      }
    }
    
    .button-spinner {
      margin-right: 8px;
    }
    
    /* Mobile-first responsive design */
    @media (max-width: 600px) {
      .create-campaign-container {
        padding: 0 16px;
        min-height: calc(100vh - 160px);
      }
      
      .page-header {
        margin-bottom: 32px;
        text-align: center;
      }
      
      .header-content h1 {
        font-size: 2.25rem;
        margin-bottom: 16px;
      }
      
      .header-subtitle {
        font-size: 1rem;
      }
      
      .form-card {
        padding: 32px 24px;
        border-radius: 12px;
      }
      
      .campaign-form {
        gap: 24px;
      }
      
      .form-actions {
        flex-direction: column-reverse;
        gap: 12px;
        align-items: stretch;
      }
      
      .cancel-button,
      .create-button {
        width: 100%;
        padding: 16px 24px;
        justify-content: center;
      }
      
      .create-button {
        min-width: auto;
      }
    }
    
    @media (max-width: 960px) {
      .create-campaign-container {
        padding: 0 20px;
      }
      
      .form-card {
        padding: 40px 32px;
      }
    }
    `,
  ],
})
export class CreateCampaignComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly campaignService = inject(CampaignService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  campaignForm: FormGroup;
  isSubmitting = false;

  constructor() {
    this.campaignForm = this.formBuilder.group({
      prompt: ['', [Validators.required, Validators.minLength(10)]],
    });
  }

  ngOnInit(): void {
  }

  onSubmit(): void {
    if (this.campaignForm.valid) {
      this.isSubmitting = true;
      const prompt = this.campaignForm.get('prompt')?.value;

      this.campaignService.createCampaign(prompt).subscribe({
        next: (campaign) => {
          this.isSubmitting = false;
          this.snackBar.open('Campaign created successfully!', 'Close', { duration: 3000 });
          this.router.navigate(['/campaigns']);
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error creating campaign:', error);
          this.snackBar.open('Failed to create campaign. Please try again.', 'Close', { duration: 3000 });
        },
      });
    }
  }

  onCancel(): void {
    this.router.navigate(['/campaigns']);
  }
}