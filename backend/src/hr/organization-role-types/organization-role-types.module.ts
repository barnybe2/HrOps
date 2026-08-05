import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { AuditModule } from '../../audit/audit.module';
import { OrganizationRoleTypesController } from './organization-role-types.controller';
import { OrganizationRoleTypesService } from './organization-role-types.service';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [OrganizationRoleTypesController],
  providers: [OrganizationRoleTypesService],
})
export class OrganizationRoleTypeNodeModule {}
