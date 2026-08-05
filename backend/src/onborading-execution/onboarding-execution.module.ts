import { Module } from '@nestjs/common';
import { OnboardingExecutionController } from './onboarding-execution.controller';
import { OnboardingExecutionService } from './onboarding-execution.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [OnboardingExecutionController],
  providers: [OnboardingExecutionService],
  exports: [OnboardingExecutionService],
})
export class OnboardingExecutionModule {}
