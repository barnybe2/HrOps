import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { AuditModule } from '../../audit/audit.module';
import { OrganizationNodesController } from './organization-nodes.controller';
import { OrganizationNodesService } from './organization-nodes.service';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [OrganizationNodesController],
  providers: [OrganizationNodesService],
})
export class OrganizationNodeModule {}
