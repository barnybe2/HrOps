import { Module } from '@nestjs/common';
import { EmployeeManagementController } from './employee-management.controller';
import { EmployeeManagementService } from './employee-management.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule, AuthModule],
  controllers: [EmployeeManagementController],
  providers: [EmployeeManagementService, PrismaService, AuditService],
  exports: [EmployeeManagementService],
})
export class EmployeeManagementModule {}
