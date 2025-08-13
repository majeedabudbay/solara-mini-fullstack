export interface CampaignDto {
  campaignId: string;
  userId: string;
  prompt: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  textOutput?: string | null;
  imagePath?: string | null;
  createdAt: Date;
  updatedAt: Date;
}