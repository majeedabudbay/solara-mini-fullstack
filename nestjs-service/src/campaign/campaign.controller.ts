import { Body, Controller, Get, Param, Post, Query, Delete, NotFoundException } from '@nestjs/common';
import { CampaignService } from './campaign.service';

@Controller('campaigns')
export class CampaignController {
  constructor(private readonly campaignService: CampaignService) {}

  @Post()
  async createCampaign(@Body() body: { prompt: string }) {
    return this.campaignService.create(body);
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.campaignService.status(id);
  }

  @Get()
  async list(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: string,
  ) {
    console.log('Controller received query params:', { limit, offset, status });
    
    const page = offset ? Math.floor(Number(offset) / (Number(limit) || 20)) + 1 : 1;
    console.log('Calculated page:', page);
    
    const result = await this.campaignService.findAll(
      page,
      Number(limit) || 20,
      status
    );
    
    console.log('Controller returning result:', result);
    return result;
  }

  @Get(':id/image')
  async getCampaignImage(@Param('id') id: string): Promise<{ imagePath: string }> {
    const campaign = await this.campaignService.findOne(id);
    if (!campaign || !campaign.imagePath) {
      throw new NotFoundException('Image not found');
    }
    return { imagePath: campaign.imagePath };
  }

  @Delete(':id')
  async deleteCampaign(@Param('id') id: string): Promise<{ message: string }> {
    await this.campaignService.delete(id);
    return { message: 'Campaign deleted successfully' };
  }
}