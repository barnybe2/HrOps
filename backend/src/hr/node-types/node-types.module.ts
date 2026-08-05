import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { NodeTypesController } from './node-types.controller';
import { NodeTypesService } from './node-types.service';
import { AuditModule } from '../../audit/audit.module';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, AuthModule],
  controllers: [NodeTypesController],
  providers: [NodeTypesService],
})
export class NodeTypesModule {}
