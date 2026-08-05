import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  Res,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { EmployeeService } from './employee.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { BulkUploadCommitDto } from './dto/bulk-upload-commit.dto';

@Controller('employees')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Get('organization-options')
  @RequirePermissions('VIEW_EMPLOYEE')
  getOrganizationOptions() {
    return this.employeeService.getOrganizationOptions();
  }

  @Get('organization-role-types')
  @RequirePermissions('VIEW_EMPLOYEE')
  getOrganizationRoleTypes() {
    return this.employeeService.getOrganizationRoleTypes();
  }

  @Get('organization-node-types-for-role')
  @RequirePermissions('VIEW_EMPLOYEE')
  getNodeTypesForRole(@Query('roleTypeId') roleTypeId: string) {
    return this.employeeService.getNodeTypesForRole(roleTypeId);
  }

  @Get('organization-root-node-types')
  @RequirePermissions('VIEW_EMPLOYEE')
  getRootNodeTypes() {
    return this.employeeService.getRootNodeTypes();
  }

  @Get('organization-nodes-by-type')
  @RequirePermissions('VIEW_EMPLOYEE')
  getNodesByType(
    @Query('nodeTypeId') nodeTypeId: string,
    @Query('parentNodeId') parentNodeId?: string,
  ) {
    return this.employeeService.getNodesByType(nodeTypeId, parentNodeId);
  }

  @Get('organization-child-node-types')
  @RequirePermissions('VIEW_EMPLOYEE')
  getChildNodeTypes(@Query('parentNodeId') parentNodeId: string) {
    return this.employeeService.getChildNodeTypes(parentNodeId);
  }

  @Get('organization-tree')
  @RequirePermissions('VIEW_EMPLOYEE')
  getOrganizationTree() {
    return this.employeeService.getOrganizationTree();
  }

  @Get('supervisors-by-node')
  @RequirePermissions('VIEW_EMPLOYEE')
  getSupervisorsByNode(
    @Query('organizationNodeId') organizationNodeId: string,
    @Query('organizationRoleTypeId') organizationRoleTypeId?: string,
    @Query('employeeId') employeeId?: string,
  ) {
    return this.employeeService.getSupervisorsByNode(
      organizationNodeId,
      organizationRoleTypeId,
      employeeId,
    );
  }

  @Get('bulk-upload-template')
  @RequirePermissions('CREATE_EMPLOYEE')
  async downloadBulkUploadTemplate(@Res() res: Response) {
    const buffer = await this.employeeService.generateBulkUploadTemplate();
    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="employee_bulk_upload_template.xlsx"',
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // IMPORTANT: specific bulk-upload routes must be declared BEFORE the generic @Post('bulk-upload')
  @Post('bulk-upload/validate')
  @RequirePermissions('CREATE_EMPLOYEE')
  @UseInterceptors(FileInterceptor('file'))
  validateBulkUpload(@UploadedFile() file: Express.Multer.File) {
    return this.employeeService.validateBulkUpload(file);
  }

  @Post('bulk-upload/commit')
  @RequirePermissions('CREATE_EMPLOYEE')
  commitBulkUpload(@Body() dto: BulkUploadCommitDto, @Req() req: Request) {
    const user = req.user as any;
    return this.employeeService.commitBulkUpload(dto.rows, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Get()
  @RequirePermissions('VIEW_EMPLOYEE')
  findAll() {
    return this.employeeService.findAll();
  }

  @Post()
  @RequirePermissions('CREATE_EMPLOYEE')
  create(@Body() dto: CreateEmployeeDto, @Req() req: Request) {
    const user = req.user as any;
    return this.employeeService.create(dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Post('bulk-upload')
  @RequirePermissions('CREATE_EMPLOYEE')
  @UseInterceptors(FileInterceptor('file'))
  bulkUpload(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
    const user = req.user as any;
    return this.employeeService.bulkUpload(file, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Get(':id')
  @RequirePermissions('VIEW_EMPLOYEE')
  findOne(@Param('id') id: string) {
    return this.employeeService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('EDIT_EMPLOYEE')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.employeeService.update(id, dto, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/activate')
  @RequirePermissions('EDIT_EMPLOYEE')
  activate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.employeeService.activate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }

  @Patch(':id/deactivate')
  @RequirePermissions('EDIT_EMPLOYEE')
  deactivate(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.employeeService.deactivate(id, {
      userId: user?.sub,
      username: user?.username,
    });
  }
}
