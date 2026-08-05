import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth.interfaces';

@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('VIEW_ROLES')
  findAll(@Query('search') search?: string, @Query('status') status?: string) {
    return this.rolesService.findAll(search || undefined, status || undefined);
  }

  @Get(':id')
  @RequirePermissions('VIEW_ROLES')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @RequirePermissions('CREATE_ROLE')
  create(@Body() dto: CreateRoleDto, @CurrentUser() user: AuthUser) {
    return this.rolesService.create(dto, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id')
  @RequirePermissions('EDIT_ROLE')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.rolesService.update(id, dto, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Delete(':id')
  @RequirePermissions('DELETE_ROLE')
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.rolesService.delete(id, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/activate')
  @RequirePermissions('EDIT_ROLE')
  activate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.rolesService.activateRole(id, {
      userId: user.userId,
      username: user.username,
    });
  }

  @Patch(':id/deactivate')
  @RequirePermissions('EDIT_ROLE')
  deactivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.rolesService.deactivateRole(id, {
      userId: user.userId,
      username: user.username,
    });
  }
}
