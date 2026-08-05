import { Module } from '@nestjs/common';
import { DocumentGeneratorController } from './document-generator.controller';
import { DocumentGeneratorService } from './document-generator.service';
import { TemplateValidatorService } from './security/template-validator.service';
import { DocumentSigningModule } from './security/document-signing.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    DocumentSigningModule, // <-- ADD THIS
    AuthModule,
  ],
  controllers: [DocumentGeneratorController],
  providers: [DocumentGeneratorService, TemplateValidatorService],
  exports: [DocumentGeneratorService],
})
export class DocumentGeneratorModule {}
