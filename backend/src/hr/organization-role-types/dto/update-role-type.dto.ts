import { PartialType } from '@nestjs/mapped-types';
import { CreateOrganizationRoleTypeDto } from './create-role-type.dto';

export class UpdateOrganizationRoleTypeDto extends PartialType(
  CreateOrganizationRoleTypeDto,
) {}
