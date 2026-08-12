export interface WelcomeEmailTemplateData {
  recipientName: string;
  username: string;
  positionTitle?: string;
  departmentName?: string;
  hasOnboarding: boolean;
  onboardingProgramName?: string;
  loginUrl: string;
}

export function getWelcomeEmailTemplate(data: WelcomeEmailTemplateData): {
  html: string;
  text: string;
} {
  const {
    recipientName,
    username,
    positionTitle,
    departmentName,
    hasOnboarding,
    onboardingProgramName,
    loginUrl,
  } = data;

  const positionText = positionTitle
    ? `<p style="margin: 0 0 5px; font-size: 14px; color: #64748b;">Position: <strong style="color: #1e293b;">${positionTitle}</strong></p>`
    : '';
  const departmentText = departmentName
    ? `<p style="margin: 0; font-size: 14px; color: #64748b;">Department: <strong style="color: #1e293b;">${departmentName}</strong></p>`
    : '';
  const onboardingText =
    hasOnboarding && onboardingProgramName
      ? `<p style="margin: 16px 0 0; font-size: 14px; color: #1d4ed8; font-weight: 600;">🎯 You have been enrolled in: ${onboardingProgramName}</p>`
      : '';

  const welcomeHeading = hasOnboarding
    ? 'Welcome to the Team!'
    : 'Welcome to Our HR Platform!';

  const introText = hasOnboarding
    ? `We're delighted to have you join our team, and we're excited to have you with us!`
    : `We're pleased to welcome you to our Human Capital Management Platform.`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${welcomeHeading}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f1f5f9;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #0a0f1a 0%, #1e293b 100%); padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">
                ${welcomeHeading}
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 40px;">
              <!-- Greeting -->
              <p style="margin: 0 0 20px; font-size: 16px; color: #1e293b;">
                Dear <strong>${recipientName}</strong>,
              </p>

              <p style="margin: 0 0 24px; font-size: 15px; color: #475569; line-height: 1.6;">
                ${introText}
              </p>

              <!-- User Info Card -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                <p style="margin: 0 0 5px; font-size: 14px; color: #64748b;">Username: <strong style="color: #1e293b; font-family: monospace;">${username}</strong></p>
                ${positionText}
                ${departmentText}
                ${onboardingText}
              </div>

              <!-- What is this system -->
              <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
                <h3 style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #1e40af;">
                  🤔 Wondering what this system does?
                </h3>
                <p style="margin: 0 0 16px; font-size: 14px; color: #1e3a8a; line-height: 1.5;">
                  This is our <strong>Human Capital Management Platform</strong>, designed to make it easier for you to connect and interact with our HR team digitally.
                </p>
                <p style="margin: 0 0 12px; font-size: 14px; color: #1e3a8a; font-weight: 600;">
                  Here, you can conveniently access and use our HR services, including:
                </p>
                <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #1e3a8a; line-height: 1.8;">
                  <li>Request and process HR letters and other official documents</li>
                  <li>Upload important documents such as your CV, temporary documents, and other documents requested by HR</li>
                  <li>Easily manage your HR-related requests and documents in one place</li>
                </ul>
              </div>

              <p style="margin: 0 0 24px; font-size: 14px; color: #475569; line-height: 1.6;">
                We're here to make your HR experience <strong style="color: #1e293b;">simpler, faster, and more convenient.</strong>
              </p>

              <!-- CTA Button -->
              <div style="text-align: center; margin: 32px 0;">
                <a href="${loginUrl}" style="display: inline-block; background-color: #0a0f1a; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 14px 32px; border-radius: 8px;">
                  Access Your Dashboard →
                </a>
              </div>

              <!-- Footer text -->
              <p style="margin: 24px 0 0; font-size: 14px; color: #475569; line-height: 1.6;">
                ${
                  hasOnboarding
                    ? `We're happy to have you on board and look forward to working with you!`
                    : `If you have any questions, feel free to reach out to our HR team.`
                }
              </p>

              <p style="margin: 20px 0 0; font-size: 14px; color: #1e293b;">
                Best regards,<br>
                <strong>The HR Team</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 40px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 12px; color: #94a3b8; text-align: center; line-height: 1.5;">
                This is an automated message from the HR Management System.<br>
                Please do not reply directly to this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  // Plain text version
  const text = `
${welcomeHeading}

Dear ${recipientName},

${introText}

Your Details:
- Username: ${username}
${positionTitle ? `- Position: ${positionTitle}` : ''}
${departmentName ? `- Department: ${departmentName}` : ''}
${hasOnboarding && onboardingProgramName ? `- Onboarding Program: ${onboardingProgramName}` : ''}

WONDERING WHAT THIS SYSTEM DOES?

This is our Human Capital Management Platform, designed to make it easier for you to connect and interact with our HR team digitally.

Here, you can conveniently access and use our HR services, including:
• Request and process HR letters and other official documents
• Upload important documents such as your CV, temporary documents, and other documents requested by HR
• Easily manage your HR-related requests and documents in one place

We're here to make your HR experience simpler, faster, and more convenient.

Access Your Dashboard: ${loginUrl}

${
  hasOnboarding
    ? `We're happy to have you on board and look forward to working with you!`
    : `If you have any questions, feel free to reach out to our HR team.`
}

Best regards,
The HR Team

---
This is an automated message from the HR Management System.
Please do not reply directly to this email.
  `.trim();

  return { html, text };
}
