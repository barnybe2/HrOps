import { Module } from '@nestjs/common';

import { EmployeeDocumentsService } from './employee-documents.service';
import { EmployeeDocumentsController } from './employee-documents.controller';
import { FileSecurityService } from './file-security.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../hr-notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, NotificationsModule, AuthModule],
  controllers: [EmployeeDocumentsController],
  providers: [EmployeeDocumentsService, FileSecurityService],
  exports: [EmployeeDocumentsService, FileSecurityService],
})
export class EmployeeDocumentsModule {}
