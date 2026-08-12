import { Module, Global, forwardRef } from '@nestjs/common';
import { MailService } from './mail.service';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';

@Global()
@Module({
  imports: [PrismaModule, AuditModule, forwardRef(() => AuthModule)],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
