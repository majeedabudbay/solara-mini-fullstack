import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Campaign } from './campaign.entity';
import { CampaignGateway } from './campaign.gateway';
import { CampaignDto } from './campaign.dto';

@Injectable()
export class CampaignService {
  private readonly logger = new Logger(CampaignService.name);

  constructor(
    @InjectRepository(Campaign)
    private readonly campaignRepo: Repository<Campaign>,
    private readonly campaignGateway: CampaignGateway,
  ) {}

  async create(payload: { prompt: string }) {
    const entity = this.campaignRepo.create({
      userId: 'demo-user', // Hardcoded user
      prompt: payload.prompt || '',
      status: 'pending',
    });

    const saved = await this.campaignRepo.save(entity);
    this.logger.log(`Campaign created: ${saved.id}`);

    this.campaignGateway.broadcastCampaignCreated(saved.id, saved.status);

    this.processCampaign(saved.id).catch((err) =>
      this.logger.error('processCampaign failed', err.stack || String(err)),
    );
    
    return { campaignId: saved.id, status: saved.status };
  }

  async findOne(id: string) {
    const found = await this.campaignRepo.findOne({ where: { id } });
    if (!found) {
      throw new NotFoundException('Campaign not found');
    }
    return {
      campaignId: found.id,
      userId: found.userId,
      prompt: found.prompt,
      status: found.status,
      textOutput: found.textOutput,
      imagePath: found.imagePath,
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    };
  }

  async status(id: string) {
    const found = await this.campaignRepo.findOne({ where: { id } });
    if (!found) return { campaignId: id, status: 'unknown' };
    return {
      campaignId: found.id,
      userId: found.userId,
      prompt: found.prompt,
      status: found.status,
      textOutput: found.textOutput,
      imagePath: found.imagePath,
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    };
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    status?: string,
  ): Promise<{ total: number; items: CampaignDto[] }> {
    console.log('findAll called with:', { page, limit, status });
    
    const queryBuilder = this.campaignRepo.createQueryBuilder('campaign');
    
    if (status && status !== '' && status !== 'all' && ['pending', 'processing', 'completed', 'failed'].includes(status)) {
      console.log('Applying status filter for:', status);
      queryBuilder.andWhere('campaign.status = :status', { status });
    } else {
      console.log('No status filter - getting ALL campaigns');
    }

    const finalQuery = queryBuilder
      .orderBy('campaign.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    
    console.log('🔍 Final query parameters:', { page, limit, skip: (page - 1) * limit, take: limit });
    
    const [items, total] = await finalQuery.getManyAndCount();
    
    console.log('🔍 Database result:', { itemsCount: items.length, total, items });

    const mapped = items.map((c) => ({
      campaignId: c.id,
      userId: c.userId,
      prompt: c.prompt,
      status: c.status,
      textOutput: c.textOutput,
      imagePath: c.imagePath,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));
    
    console.log('Mapped result:', { total, itemsCount: mapped.length });
    return { total, items: mapped };
  }

  async delete(id: string): Promise<void> {
    const campaign = await this.campaignRepo.findOne({ where: { id } });
    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }
    
    if (campaign.imagePath) {
      try {
        const fs = require('fs');
        const path = require('path');
        const imagePath = path.join(process.cwd(), 'output', campaign.imagePath.replace('/static/', ''));
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      } catch (error) {
        this.logger.error('Error deleting image file:', error);
      }
    }
    
    await this.campaignRepo.remove(campaign);
    this.logger.log(`Campaign deleted: ${id}`);
    
    this.campaignGateway.broadcastCampaignUpdate({
      campaignId: id,
      status: 'deleted' as any,
      updatedAt: new Date().toISOString()
    });
  }

  private async processCampaign(id: string) {
    await this.campaignRepo.update({ id }, { status: 'processing' });
    this.logger.log(`Campaign processing: ${id}`);

    this.campaignGateway.broadcastStatusChange(id, 'processing');

    const processingCampaign = await this.campaignRepo.findOne({ where: { id } });
    if (!processingCampaign) {
      this.logger.error(`Campaign not found for processing: ${id}`);
      return;
    }

    try {
      const response = await fetch(`http://python-generator:8000/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId: id,
          prompt: processingCampaign.prompt || '',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        await this.campaignRepo.update(
          { id },
          {
            status: 'completed',
            textOutput: result.text,
            imagePath: `/static/${result.imagePath}`,
          },
        );
        this.logger.log(`Campaign completed: ${id}`);
        
        this.campaignGateway.broadcastCampaignCompleted(id, result.text, `/static/${result.imagePath}`);
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (err: any) {
      await this.campaignRepo.update(
        { id },
        {
          status: 'failed',
          errorMessage: err.message || 'Unknown error',
        },
      );
      this.logger.error(`Campaign failed: ${id}`, err);
      
      this.campaignGateway.broadcastCampaignFailed(id, err.message);
    }
  }
}