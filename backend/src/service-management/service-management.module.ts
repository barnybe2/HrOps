import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../hr-notifications/notifications.module';

import { ServiceTypesService } from '../service-management/service-types.service';
import { ServiceTypesController } from '../service-management/service-types.controller';

import { DocumentTemplatesService } from '../document-templates/document-templates.service';
import { DocumentTemplatesController } from '../document-templates/document-templates.controller';

import { ServiceRequestsService } from '../service-requests/service-requests.service';
import { ServiceRequestsController } from '../service-requests/service-requests.controller';
import { DocumentGeneratorService } from '../document-generator/document-generator.service';
import { TemplateValidatorService } from '../document-generator/security/template-validator.service';
import { DocumentSigningService } from '../document-generator/security/document-signing.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuditModule, NotificationsModule, AuthModule],
  controllers: [
    ServiceTypesController,
    DocumentTemplatesController,
    ServiceRequestsController,
  ],
  providers: [
    ServiceTypesService,
    DocumentTemplatesService,
    ServiceRequestsService,
    DocumentGeneratorService,
    TemplateValidatorService,
    DocumentSigningService,
  ],
  exports: [
    ServiceTypesService,
    DocumentTemplatesService,
    ServiceRequestsService,
  ],
})
export class ServiceManagementModule {}
