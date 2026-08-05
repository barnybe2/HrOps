import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../../audit/audit.module';

import { RoleAssignmentController } from './role-assignment.controller';
import { RoleAssignmentService } from './role-assignment.service';
import { AuthModule } from '../auth.module';

@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [RoleAssignmentController],
  providers: [RoleAssignmentService],
  exports: [RoleAssignmentService],
})
export class RoleAssignmentModule {}
