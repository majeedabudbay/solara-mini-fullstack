import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CampaignService } from '../../../core/campaign.service';

@Component({
  selector: 'app-campaign-create',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="campaign-create-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-content">
          <h1>Create New Campaign</h1>
          <p class="header-subtitle">Describe what you want to create and let AI do the work</p>
        </div>
      </div>

      <!-- Form Card -->
      <div class="form-card">
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="campaign-form">
          <mat-form-field appearance="outline" class="prompt-field">
            <mat-label>Campaign Prompt</mat-label>
            <textarea 
              matInput 
              formControlName="prompt" 
              rows="4" 
              placeholder="Describe what you want to generate... (e.g., 'Create a beach scene with a cat')"
              class="prompt-textarea">
            </textarea>
            <mat-error *ngIf="form.get('prompt')?.hasError('required')">
              Prompt is required
            </mat-error>
            <mat-error *ngIf="form.get('prompt')?.hasError('minlength')">
              Prompt must be at least 10 characters
            </mat-error>
          </mat-form-field>
          
          <div class="form-actions">
            <button 
              type="button" 
              mat-button 
              class="cancel-button"
              (click)="cancel()" 
              [disabled]="isSubmitting">
              Cancel
            </button>
            
            <button 
              mat-raised-button 
              color="primary" 
              type="submit" 
              [disabled]="form.invalid || isSubmitting"
              class="submit-button">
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
    .campaign-create-container {
      max-width: 800px;
      margin: 0 auto;
      width: 100%;
      min-height: calc(100vh - 200px);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 0 24px;
      background-color: var(--content-bg);
      transition: background-color 0.3s ease;
    }
    
    .page-header {
      margin-bottom: 64px;
      margin-top: 32px;
      text-align: left;
      width: 100%;
      max-width: 700px;
    }
    
    .header-content h1 {
      margin: 0 0 20px 0;
      font-size: 2.75rem;
      font-weight: 700;
      color: var(--text-primary);
      letter-spacing: -0.025em;
      line-height: 1.1;
    }
    
    .header-subtitle {
      margin: 0;
      font-size: 1.125rem;
      color: var(--text-secondary);
      font-weight: 400;
      line-height: 1.4;
    }
    
    .form-card {
      background-color: var(--campaign-card-bg) !important;
      border-radius: 16px;
      border: 1px solid var(--campaign-card-border);
      box-shadow: var(--campaign-card-shadow);
      padding: 32px;
      width: 100%;
      max-width: 600px;
      margin: 8px;
      transition: all 0.3s ease;
      
      &:hover {
        box-shadow: var(--campaign-card-shadow-hover);
        transform: translateY(-2px);
      }
    }
    
    /* Ensure theme switching works with higher specificity */
    body.dark-theme .form-card {
      background-color: var(--campaign-card-bg) !important;
    }
    
    body:not(.dark-theme) .form-card {
      background-color: var(--campaign-card-bg) !important;
    }
    
    .campaign-form {
      display: flex;
      flex-direction: column;
      gap: 48px;
    }
    
    .prompt-field {
      width: 100%;
      margin-bottom: 16px;
      
      .mat-mdc-form-field {
        width: 100%;
      }
      
      .mat-mdc-text-field-wrapper {
        height: auto;
        flex: auto;
        border-radius: 8px;
        background-color: var(--campaign-input-bg);
        transition: all 0.2s ease;
        padding: 8px;
        will-change: unset !important;
        border: 1px solid var(--campaign-card-border);
        
        &:hover {
          background-color: var(--campaign-input-bg-hover);
          border-color: var(--campaign-card-border);
        }
      }
      
      .mat-mdc-form-field-focus-overlay {
        background-color: transparent;
      }
      
      .mat-mdc-form-field-label {
        color: var(--campaign-label-color);
        font-size: 0.875rem;
        font-weight: 500;
      }
      
      .mat-mdc-form-field-label.mat-mdc-form-field-label-float-above {
        color: var(--campaign-label-color);
        font-size: 0.75rem;
        font-weight: 500;
      }
    }
    
    .prompt-textarea {
      font-family: inherit;
      font-size: 1rem;
      line-height: 1.8;
      color: var(--text-primary);
      resize: vertical;
      min-height: 120px;
      padding: 24px 16px 16px 16px;
      
      &::placeholder {
        color: var(--campaign-placeholder-color);
        opacity: 1;
        font-weight: 400;
      }
    }

    .form-actions {
      display: flex;
      gap: 16px;
      justify-content: flex-end;
      align-items: center;
      padding-top: 8px;
    }
    
    .cancel-button {
      padding: 12px 24px;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--campaign-cancel-button-color);
      border-radius: 8px;
      transition: all 0.2s ease;
      background: transparent;
      border: none;
      
      &:hover {
        background-color: var(--campaign-cancel-button-hover-bg);
        color: var(--campaign-cancel-button-hover-color);
        text-decoration: none;
        transform: translateY(-1px);
      }
    }
    
    .submit-button {
      padding: 14px 28px;
      font-size: 1rem;
      font-weight: 500;
      border-radius: 8px;
      background-color: var(--campaign-submit-button-bg) !important;
      color: var(--campaign-submit-button-color) !important;
      transition: all 0.2s ease;
      white-space: nowrap;
      min-width: 160px;
      height: 48px;
      
      &:hover:not(:disabled) {
        background-color: var(--campaign-submit-button-hover-bg) !important;
        transform: translateY(-1px);
        box-shadow: var(--campaign-submit-button-shadow);
      }
      
      &:disabled {
        background-color: var(--campaign-submit-button-disabled-bg) !important;
        color: var(--campaign-submit-button-disabled-color) !important;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
        min-width: 160px;
        height: 48px;
        border-radius: 8px;
      }
    }
    
    .button-spinner {
      margin-right: 8px;
    }
    
    /* Mobile-first responsive design */
    @media (max-width: 600px) {
      .campaign-create-container {
        padding: 0 16px;
        min-height: calc(100vh - 160px);
      }
      
      .page-header {
        margin-bottom: 32px;
        margin-top: 24px;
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
        padding: 24px 20px;
        border-radius: 12px;
        margin: 6px;
      }
      
      .campaign-form {
        gap: 40px;
      }
      
      .form-actions {
        flex-direction: column-reverse;
        gap: 12px;
        align-items: stretch;
      }
      
      .cancel-button,
      .submit-button {
        width: 100%;
        padding: 16px 24px;
        justify-content: center;
      }
      
      .submit-button {
        min-width: auto;
      }
    }
    
    @media (max-width: 960px) {
      .campaign-create-container {
        padding: 0 20px;
      }
      
      .form-card {
        padding: 32px 24px;
        margin: 8px;
      }
    }
    `,
  ],
})
export class CampaignCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly campaignService = inject(CampaignService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  isSubmitting = false;
  form: FormGroup;

  constructor() {
    this.form = this.fb.group({
      prompt: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit(): void {
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.isSubmitting = true;
      const prompt = this.form.get('prompt')?.value;
      
      if (prompt) {
        this.campaignService.createCampaign(prompt).subscribe({
          next: (response) => {
            this.isSubmitting = false;
            this.snackBar.open('Campaign created successfully!', 'Close', { duration: 3000 });
            this.router.navigate(['/campaigns', response.campaignId]);
          },
          error: (error) => {
            this.isSubmitting = false;
            console.error('Error creating campaign:', error);
            this.snackBar.open('Failed to create campaign. Please try again.', 'Close', { duration: 3000 });
          }
        });
      }
    }
  }

  cancel(): void {
    this.router.navigate(['/campaigns']);
  }
}