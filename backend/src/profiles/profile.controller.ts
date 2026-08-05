import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';

import { ProfileService } from './profile.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMyProfile(@Req() req: Request) {
    const user = req.user as any;
    return this.profileService.getMyProfile(user.userId || user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('personal-info')
  updatePersonalInfo(
    @Body() body: { phone_number?: string; address?: string },
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.profileService.updatePersonalInfo(
      user.userId || user.sub,
      body,
      { userId: user.userId || user.sub, username: user.username },
    );
  }

  @UseGuards(JwtAuthGuard)
  @Patch('emergency-contact')
  updateEmergencyContact(
    @Body()
    body: { emergency_contact_name?: string; emergency_contact_phone?: string },
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.profileService.updateEmergencyContact(
      user.userId || user.sub,
      body,
      { userId: user.userId || user.sub, username: user.username },
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  uploadProfileImage(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.profileService.uploadProfileImage(
      user.userId || user.sub,
      file,
      { userId: user.userId || user.sub, username: user.username },
    );
  }

  @UseGuards(JwtAuthGuard)
  @Delete('image')
  removeProfileImage(@Req() req: Request) {
    const user = req.user as any;
    return this.profileService.removeProfileImage(user.userId || user.sub, {
      userId: user.userId || user.sub,
      username: user.username,
    });
  }

  @Public()
  @Get('image/:fileName')
  async getProfileImage(
    @Param('fileName') fileName: string,
    @Res() res: Response,
  ) {
    const { buffer, mimeType } =
      await this.profileService.readProfileImage(fileName);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  }
}
