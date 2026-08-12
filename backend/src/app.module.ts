// app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UsersdModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { AuditModule } from './audit/audit.module';
import { NodeTypesModule } from './hr/node-types/node-types.module';
import { OrganizationNodeModule } from './hr/organization-nodes/organization-nodes.module';
import { OrganizationRoleTypeNodeModule } from './hr/organization-role-types/organization-role-types.module';
import { PositionsModule } from './hr/positions/positions.module';
import { EmployeeModule } from './employee/employee.module';
import { RoleAssignmentModule } from './auth/role-assignment/role-assignment.module';
import { CompensationModule } from './compensation/compensation.module';
import { PositionHistoryModule } from './Position-History/position-history.module';
import { EmployeeManagementModule } from './Employee-Status/employee-management.module';
import { DocumentTypesModule } from './document-type/document-types.module';
import { EmployeeDocumentsModule } from './upload-document/employee-documents.module';
import { NotificationsModule } from './hr-notifications/notifications.module';
import { ServiceManagementModule } from './service-management/service-management.module';
import { DocumentGeneratorModule } from './document-generator/document-generator.module';
import { DocumentSigningModule } from './document-generator/security/document-signing.module';
import { ProfileModule } from './profiles/profile.module';
import { OnboardingManagementModule } from './onborading-management/onboarding-management.module';
import { OnboardingExecutionModule } from './onborading-execution/onboarding-execution.module';
import { MailModule } from './mail/mail.module';
import { UserOnboardingModule } from './user-onboarding/user-onboarding.module';

@Module({
  imports: [
    // ✅ isGlobal: true means you don't need to import ConfigModule
    // in every sub-module — it's available everywhere
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    AuthModule,
    PrismaModule,
    DashboardModule,
    UsersdModule,
    RolesModule,
    PermissionsModule,
    AuditModule,
    NodeTypesModule,
    OrganizationNodeModule,
    OrganizationRoleTypeNodeModule,
    PositionsModule,
    EmployeeModule,
    RoleAssignmentModule,
    CompensationModule,
    PositionHistoryModule,
    EmployeeManagementModule,
    DocumentTypesModule,
    EmployeeDocumentsModule,
    NotificationsModule,
    ServiceManagementModule,
    DocumentGeneratorModule,
    DocumentSigningModule,
    ProfileModule,
    OnboardingManagementModule,
    OnboardingExecutionModule,
    MailModule,
     UserOnboardingModule,
  ],
})
export class AppModule {}
