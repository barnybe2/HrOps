// src/user-onboarding/user-onboarding.controller.ts

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserOnboardingService } from './user-onboarding.service';
import { SubmitReviewDto } from './dto/submit-review.dto';

@Controller('user/onboarding')
@UseGuards(JwtAuthGuard)
export class UserOnboardingController {
  constructor(private readonly userOnboardingService: UserOnboardingService) {}

  // ============================================
  // GET ONBOARDING STATUS
  // Returns: isFirstLogin, hasActiveOnboarding, summary
  // ============================================
  @Get('status')
  async getOnboardingStatus(@CurrentUser('userId') userId: string) {
    const data = await this.userOnboardingService.getOnboardingStatus(userId);
    return {
      success: true,
      data,
    };
  }

  // ============================================
  // GET FULL ONBOARDING DETAILS WITH TASKS
  // ============================================
  @Get('details')
  async getOnboardingDetails(@CurrentUser('userId') userId: string) {
    const data = await this.userOnboardingService.getOnboardingDetails(userId);
    return {
      success: true,
      data,
    };
  }

  // ============================================
  // GET DUE REVIEWS WITH QUESTIONS
  // ============================================
  @Get('reviews')
  async getDueReviews(@CurrentUser('userId') userId: string) {
    const data = await this.userOnboardingService.getDueReviews(userId);
    return {
      success: true,
      data,
    };
  }

  // ============================================
  // SUBMIT REVIEW ANSWERS
  // ============================================
  @Post('reviews/:reviewId/submit')
  @HttpCode(HttpStatus.OK)
  async submitReviewAnswers(
    @CurrentUser('userId') userId: string,
    @Param('reviewId') reviewId: string,
    @Body() dto: SubmitReviewDto,
  ) {
    const result = await this.userOnboardingService.submitReviewAnswers(
      userId,
      reviewId,
      dto,
    );
    return {
      success: result.success,
      message: result.message,
    };
  }

  // ============================================
  // GET ARCHIVED (COMPLETED) ONBOARDINGS
  // ============================================
  @Get('archives')
  async getArchivedOnboardings(@CurrentUser('userId') userId: string) {
    const data =
      await this.userOnboardingService.getArchivedOnboardings(userId);
    return {
      success: true,
      data,
    };
  }

  // ============================================
  // SEND WELCOME EMAIL (called on first load)
  // ============================================
  @Post('send-welcome-email')
  @HttpCode(HttpStatus.OK)
  async sendWelcomeEmail(@CurrentUser('userId') userId: string) {
    const result = await this.userOnboardingService.sendWelcomeEmail(userId);
    return {
      success: result.success,
      message: result.message,
    };
  }
}
