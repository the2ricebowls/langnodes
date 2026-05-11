import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { LangflowApiKeyGuard } from '../../../common/guards/langflow-api-key.guard';
import { CreateImageGenerationDto } from '../dto/create-image-generation.dto';
import { CreateVeo3NodeGenerationDto } from '../dto/create-veo3-node-generation.dto';
import { CreateVideoGenerationDto } from '../dto/create-video-generation.dto';
import { WaitForJobDto } from '../dto/wait-for-job.dto';
import { GenerationJobsService } from '../services/generation-jobs.service';

@Controller('v1')
@UseGuards(LangflowApiKeyGuard)
export class GenerationsController {
  constructor(private readonly generationJobsService: GenerationJobsService) {}

  @Post('generations/images')
  createImage(@Body() dto: CreateImageGenerationDto) {
    return this.generationJobsService.createImage(dto);
  }

  @Post('generations/videos')
  createVideo(@Body() dto: CreateVideoGenerationDto) {
    return this.generationJobsService.createVideo(dto);
  }

  @Post('veo3/generate')
  createVeo3NodeGeneration(@Body() dto: CreateVeo3NodeGenerationDto) {
    return this.generationJobsService.createVeo3Node(dto);
  }

  @Get('jobs/:jobCode')
  getJob(@Param('jobCode') jobCode: string) {
    return this.generationJobsService.getJob(jobCode);
  }

  @Post('jobs/:jobCode/wait')
  waitForJob(@Param('jobCode') jobCode: string, @Body() dto: WaitForJobDto) {
    return this.generationJobsService.waitForJob(jobCode, dto.timeoutMs);
  }
}
