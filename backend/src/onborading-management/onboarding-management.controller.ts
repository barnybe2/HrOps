// onboarding-management.controller.ts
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
  HttpException,
  HttpStatus,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';

import { OnboardingManagementService } from './onboarding-management.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

import { CreateTaskStatusDto } from './dto/create-task-status.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { CreateTaskPriorityDto } from './dto/create-task-priority.dto';
import { UpdateTaskPriorityDto } from './dto/update-task-priority.dto';
import { CreateTaskTypeDto } from './dto/create-task-type.dto';
import { UpdateTaskTypeDto } from './dto/update-task-type.dto';
import { CreateOnboardingProgramDto } from './dto/create-onboarding-program.dto';
import { UpdateOnboardingProgramDto } from './dto/update-onboarding-program.dto';
import { CreateReviewTemplateDto } from './dto/create-review-template.dto';
import { UpdateReviewTemplateDto } from './dto/update-review-template.dto';
import { CloneProgramDto } from './dto/clone-program.dto';
import { PaginationDto } from './dto/pagination.dto';

@Controller('onboarding-management')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OnboardingManagementController {
  constructor(private readonly service: OnboardingManagementService) {}

  private getActor(req: Request) {
    const user = req.user as any;
    return {
      userId: user?.sub,
      username: user?.username,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };
  }

  // Task Statuses
  @Get('task-statuses')
  @RequirePermissions('VIEW_ONBOARDING')
  findAllTaskStatuses(@Query() pagination: PaginationDto) {
    return this.service.findAllTaskStatuses(pagination);
  }

  @Post('task-statuses')
  @RequirePermissions('MANAGE_ONBOARDING')
  async createTaskStatus(
    @Body() dto: CreateTaskStatusDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.createTaskStatus(dto, this.getActor(req));
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  @Patch('task-statuses/:id')
  @RequirePermissions('MANAGE_ONBOARDING')
  async updateTaskStatus(
    @Param('id') id: string,
    @Body() dto: UpdateTaskStatusDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.updateTaskStatus(id, dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  // Task Priorities
  @Get('task-priorities')
  @RequirePermissions('VIEW_ONBOARDING')
  findAllTaskPriorities(@Query() pagination: PaginationDto) {
    return this.service.findAllTaskPriorities(pagination);
  }

  @Post('task-priorities')
  @RequirePermissions('MANAGE_ONBOARDING')
  async createTaskPriority(
    @Body() dto: CreateTaskPriorityDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.createTaskPriority(dto, this.getActor(req));
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  @Patch('task-priorities/:id')
  @RequirePermissions('MANAGE_ONBOARDING')
  async updateTaskPriority(
    @Param('id') id: string,
    @Body() dto: UpdateTaskPriorityDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.updateTaskPriority(id, dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  // Task Types
  @Get('task-types')
  @RequirePermissions('VIEW_ONBOARDING')
  findAllTaskTypes(@Query() pagination: PaginationDto) {
    return this.service.findAllTaskTypes(pagination);
  }

  @Post('task-types')
  @RequirePermissions('MANAGE_ONBOARDING')
  async createTaskType(@Body() dto: CreateTaskTypeDto, @Req() req: Request) {
    try {
      return await this.service.createTaskType(dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof BadRequestException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: error.message,
            error: 'Bad Request',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  @Patch('task-types/:id')
  @RequirePermissions('MANAGE_ONBOARDING')
  async updateTaskType(
    @Param('id') id: string,
    @Body() dto: UpdateTaskTypeDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.updateTaskType(id, dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      if (error instanceof BadRequestException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: error.message,
            error: 'Bad Request',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      throw error;
    }
  }

  // Programs
  @Get('programs')
  @RequirePermissions('VIEW_ONBOARDING')
  findAllPrograms(@Query() pagination: PaginationDto) {
    return this.service.findAllPrograms(pagination);
  }

  @Get('programs/:id')
  @RequirePermissions('VIEW_ONBOARDING')
  async findOneProgram(@Param('id') id: string) {
    try {
      return await this.service.findOneProgram(id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      throw error;
    }
  }

  @Post('programs')
  @RequirePermissions('MANAGE_ONBOARDING')
  async createProgram(
    @Body() dto: CreateOnboardingProgramDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.createProgram(dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof BadRequestException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: error.message,
            error: 'Bad Request',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      throw error;
    }
  }

  @Patch('programs/:id')
  @RequirePermissions('MANAGE_ONBOARDING')
  async updateProgram(
    @Param('id') id: string,
    @Body() dto: UpdateOnboardingProgramDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.updateProgram(id, dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      if (error instanceof BadRequestException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: error.message,
            error: 'Bad Request',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      throw error;
    }
  }

  @Post('programs/:id/validate')
  @RequirePermissions('MANAGE_ONBOARDING')
  validateProgram(@Body() dto: CreateOnboardingProgramDto) {
    return this.service.validateProgram(dto);
  }

  @Post('programs/:id/new-version')
  @RequirePermissions('MANAGE_ONBOARDING')
  async createNewVersion(@Param('id') id: string, @Req() req: Request) {
    try {
      return await this.service.createNewVersion(id, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      throw error;
    }
  }

  @Post('programs/:id/clone')
  @RequirePermissions('MANAGE_ONBOARDING')
  async cloneProgram(
    @Param('id') id: string,
    @Body() dto: CloneProgramDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.cloneProgram(id, dto, this.getActor(req));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  @Get('programs/:id/preview')
  @RequirePermissions('VIEW_ONBOARDING')
  async previewProgram(
    @Param('id') id: string,
    @Query('hireDate') hireDate: string,
  ) {
    try {
      return await this.service.previewProgram(id, hireDate);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      if (error instanceof BadRequestException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: error.message,
            error: 'Bad Request',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      throw error;
    }
  }

  // Review Templates
  @Get('review-templates')
  @RequirePermissions('VIEW_ONBOARDING')
  findAllReviewTemplates(@Query() pagination: PaginationDto) {
    return this.service.findAllReviewTemplates(pagination);
  }

  @Post('review-templates')
  @RequirePermissions('MANAGE_ONBOARDING')
  async createReviewTemplate(
    @Body() dto: CreateReviewTemplateDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.createReviewTemplate(dto, this.getActor(req));
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            message: error.message,
            error: 'Conflict',
          },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  @Patch('review-templates/:id')
  @RequirePermissions('MANAGE_ONBOARDING')
  async updateReviewTemplate(
    @Param('id') id: string,
    @Body() dto: UpdateReviewTemplateDto,
    @Req() req: Request,
  ) {
    try {
      return await this.service.updateReviewTemplate(
        id,
        dto,
        this.getActor(req),
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new HttpException(
          {
            statusCode: HttpStatus.NOT_FOUND,
            message: error.message,
            error: 'Not Found',
          },
          HttpStatus.NOT_FOUND,
        );
      }
      throw error;
    }
  }

  // Dropdown Options
  @Get('dropdown-options')
  @RequirePermissions('VIEW_ONBOARDING')
  getDropdownOptions() {
    return this.service.getDropdownOptions();
  }
}
