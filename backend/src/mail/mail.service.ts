// src/mail/mail.service.ts

import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { getActivationEmailTemplate } from './templates/activation-email.template';
import { getWelcomeEmailTemplate } from './templates/welcome-email.template';

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface ActivationEmailData {
  recipientEmail: string;
  recipientName: string;
  username: string;
  roleName: string;
  positionTitle?: string;
  departmentName?: string;
  activationLink: string;
  expiryHours: number;
}

export interface WelcomeEmailData {
  recipientEmail: string;
  recipientName: string;
  username: string;
  positionTitle?: string;
  departmentName?: string;
  hasOnboarding: boolean;
  onboardingProgramName?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE === 'true';
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      this.logger.warn(
        'SMTP configuration incomplete. Email sending will be disabled.',
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
    });

    this.transporter.verify((error) => {
      if (error) {
        this.logger.error(`SMTP connection failed: ${error.message}`);
      } else {
        this.logger.log('SMTP connection established successfully');
      }
    });
  }

  async sendMail(
    options: SendMailOptions,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.transporter) {
      this.logger.error('SMTP transporter not initialized. Cannot send email.');
      return { success: false, error: 'SMTP not configured' };
    }

    const from = process.env.SMTP_FROM || process.env.SMTP_USER;

    try {
      const info = await this.transporter.sendMail({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      this.logger.log(
        `Email sent to ${options.to}. MessageId: ${info.messageId}`,
      );
      return { success: true, messageId: info.messageId };
    } catch (error: any) {
      this.logger.error(
        `Failed to send email to ${options.to}: ${error.message}`,
      );
      return { success: false, error: error.message };
    }
  }

  async sendActivationEmail(
    data: ActivationEmailData,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const subject = 'Activate Your Account';

    const { html, text } = getActivationEmailTemplate({
      recipientName: data.recipientName,
      username: data.username,
      roleName: data.roleName,
      positionTitle: data.positionTitle,
      departmentName: data.departmentName,
      activationUrl: data.activationLink,
      expiryHours: data.expiryHours,
    });

    this.logger.log(
      `Sending activation email to ${data.recipientEmail} for user ${data.username}`,
    );

    return this.sendMail({ to: data.recipientEmail, subject, html, text });
  }

  async sendActivationResendEmail(
    data: ActivationEmailData,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const subject = 'New Activation Link';

    const { html, text } = getActivationEmailTemplate({
      recipientName: data.recipientName,
      username: data.username,
      roleName: data.roleName,
      positionTitle: data.positionTitle,
      departmentName: data.departmentName,
      activationUrl: data.activationLink,
      expiryHours: data.expiryHours,
    });

    this.logger.log(
      `Resending activation email to ${data.recipientEmail} for user ${data.username}`,
    );

    return this.sendMail({ to: data.recipientEmail, subject, html, text });
  }

  async sendWelcomeEmail(
    data: WelcomeEmailData,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const subject = data.hasOnboarding
      ? 'Welcome to the Team!'
      : 'Welcome to Our HR Platform!';

    const loginUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const { html, text } = getWelcomeEmailTemplate({
      recipientName: data.recipientName,
      username: data.username,
      positionTitle: data.positionTitle,
      departmentName: data.departmentName,
      hasOnboarding: data.hasOnboarding,
      onboardingProgramName: data.onboardingProgramName,
      loginUrl,
    });

    this.logger.log(
      `Sending welcome email to ${data.recipientEmail} for user ${data.username} (hasOnboarding: ${data.hasOnboarding})`,
    );

    return this.sendMail({ to: data.recipientEmail, subject, html, text });
  }
}