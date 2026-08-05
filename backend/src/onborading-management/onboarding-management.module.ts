import { Module } from '@nestjs/common';
import { OnboardingManagementController } from './onboarding-management.controller';
import { OnboardingManagementService } from './onboarding-management.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [OnboardingManagementController],
  providers: [OnboardingManagementService],
  exports: [OnboardingManagementService],
})
export class OnboardingManagementModule {}
