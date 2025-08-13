import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'campaigns' },
  {
    path: 'campaigns',
    loadComponent: () =>
      import('./features/campaigns/pages/campaign-list.component').then(
        (m) => m.CampaignListComponent,
      ),
  },
  {
    path: 'campaigns/create',
    loadComponent: () =>
      import('./features/campaigns/pages/campaign-create.component').then(
        (m) => m.CampaignCreateComponent,
      ),
  },
  {
    path: 'campaigns/:id',
    loadComponent: () =>
      import('./features/campaigns/pages/campaign-detail.component').then(
        (m) => m.CampaignDetailComponent,
      ),
  },
  { path: '**', redirectTo: 'campaigns' },
];