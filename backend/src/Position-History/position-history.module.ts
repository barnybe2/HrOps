import { Module } from '@nestjs/common';
import { PositionHistoryController } from './position-history.controller';
import { PositionHistoryService } from './position-history.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PositionHistoryController],
  providers: [PositionHistoryService, PrismaService, AuditService],
  exports: [PositionHistoryService],
})
export class PositionHistoryModule {}
