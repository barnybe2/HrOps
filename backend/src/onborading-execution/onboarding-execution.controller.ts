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
} from '@nestjs/common';
import type { Request } from 'express';
import { OnboardingExecutionService } from './onboarding-execution.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { AssignOnboardingDto } from './dto/assign-onboarding.dto';
import { AdminTaskCompletionDto } from './dto/admin-task-completion.dto';
import { ITTaskCompletionDto } from './dto/it-task-completion.dto';
import { UsernameConfigDto } from './dto/username-config.dto';

@Controller('onboarding')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OnboardingExecutionController {
  constructor(private readonly service: OnboardingExecutionService) {}

  private getActor(req: Request) {
    const user = req.user as any;
    const userId = user?.sub || user?.id || user?.userId;
    return { userId, username: user?.username };
  }

  private getUserId(req: Request): string {
    const user = req.user as any;
    return user?.sub || user?.id || user?.userId;
  }

  @Post('assign')
  @RequirePermissions('MANAGE_ONBOARDING')
  assignOnboarding(@Body() dto: AssignOnboardingDto, @Req() req: Request) {
    return this.service.assignOnboarding(dto, this.getActor(req));
  }

  @Get('active')
  @RequirePermissions('VIEW_ONBOARDING')
  findAllOnboardings(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.service.findAllOnboardings({ status, search });
  }

  @Get('available-programs')
  @RequirePermissions('VIEW_ONBOARDING')
  getAvailablePrograms() {
    return this.service.getAvailablePrograms();
  }

  @Get('task-statuses')
  getTaskStatuses() {
    return this.service.getTaskStatuses();
  }

  @Get('available-roles')
  getAvailableRoles() {
    return this.service.getAvailableRoles();
  }

  @Get('username-config')
  getUsernameConfig() {
    return this.service.getUsernameConfig();
  }

  @Post('username-config')
  @RequirePermissions('MANAGE_USERS')
  saveUsernameConfig(@Body() dto: UsernameConfigDto, @Req() req: Request) {
    return this.service.saveUsernameConfig(dto, this.getActor(req));
  }

  @Get('username-suggestions/:employeeId')
  getUsernameSuggestions(@Param('employeeId') employeeId: string) {
    return this.service.getUsernameSuggestions(employeeId);
  }

  @Get('my-tasks')
  getMyTasks(@Req() req: Request) {
    return this.service.getMyOnboardingTasks(this.getUserId(req));
  }

  @Get('my-tasks/debug')
  debugMyTasks(@Req() req: Request) {
    return this.service.debugMyTasks(this.getUserId(req));
  }

  @Get('it-tasks')
  @RequirePermissions('MANAGE_USERS')
  getITDepartmentTasks(@Req() req: Request) {
    return this.service.getITDepartmentTasks(this.getUserId(req));
  }

  @Get('overdue-check')
  @RequirePermissions('VIEW_ONBOARDING')
  checkOverdueTasks() {
    return this.service.checkOverdueTasks();
  }

  @Get('tasks/:taskId/admin-check')
  checkAdminTask(@Param('taskId') taskId: string, @Req() req: Request) {
    return this.service.checkIfAdminTask(taskId, this.getUserId(req));
  }

  @Get('tasks/:taskId/dependencies')
  checkTaskDependencies(@Param('taskId') taskId: string) {
    return this.service.getTaskDependencyStatus(taskId);
  }

  @Get('tasks/:taskId/employee-email')
  getTaskEmployeeEmail(@Param('taskId') taskId: string) {
    return this.service.getTaskEmployeeEmail(taskId);
  }

  @Patch('tasks/:taskId/status')
  updateTaskStatus(
    @Param('taskId') taskId: string,
    @Body()
    body: { status: string; completion_percentage: number; remarks?: string },
    @Req() req: Request,
  ) {
    return this.service.updateTaskStatus(
      taskId,
      body.status,
      body.completion_percentage,
      body.remarks,
      this.getActor(req),
    );
  }

  @Patch('tasks/:taskId/admin-complete')
  @RequirePermissions('MANAGE_USERS')
  adminCompleteTask(
    @Param('taskId') taskId: string,
    @Body() dto: AdminTaskCompletionDto,
    @Req() req: Request,
  ) {
    return this.service.adminCompleteTask(taskId, dto, this.getActor(req));
  }

  @Patch('tasks/:taskId/it-complete')
  @RequirePermissions('MANAGE_USERS')
  itCompleteTask(
    @Param('taskId') taskId: string,
    @Body() dto: ITTaskCompletionDto,
    @Req() req: Request,
  ) {
    return this.service.itCompleteTask(taskId, dto, this.getActor(req));
  }

  @Get(':id')
  @RequirePermissions('VIEW_ONBOARDING')
  findOneOnboarding(@Param('id') id: string) {
    return this.service.findOneOnboarding(id);
  }
}