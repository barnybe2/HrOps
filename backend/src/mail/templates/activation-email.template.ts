export interface ActivationEmailTemplateData {
  recipientName: string;
  username: string;
  roleName: string;
  positionTitle?: string;
  departmentName?: string;
  activationUrl: string;
  expiryHours: number;
}

export function getActivationEmailTemplate(data: ActivationEmailTemplateData): {
  html: string;
  text: string;
} {
  const {
    recipientName,
    username,
    roleName,
    positionTitle,
    departmentName,
    activationUrl,
    expiryHours,
  } = data;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Activate Your Account</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; line-height: 1.6;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="width: 100%; max-width: 520px; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0;">
          
          <tr>
            <td style="padding: 32px 32px 24px;">
              <p style="margin: 0 0 16px; color: #0a0f1a; font-size: 16px;">
                Hello <strong>${recipientName}</strong>,
              </p>
              <p style="margin: 0 0 24px; color: #475569; font-size: 14px;">
                Your account has been created. Click the button below to set your password and activate your account.
              </p>
              
              <table role="presentation" style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="${activationUrl}" 
                       target="_blank"
                       style="display: inline-block; padding: 14px 28px; background-color: #7c3aed; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; border-radius: 8px;">
                      Activate Account
                    </a>
                  </td>
                </tr>
              </table>
              
              <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 16px;">
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-size: 13px; width: 100px;">Username</td>
                        <td style="padding: 6px 0; color: #0a0f1a; font-size: 13px; font-weight: 600; font-family: monospace;">${username}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">Role</td>
                        <td style="padding: 6px 0; color: #0a0f1a; font-size: 13px; font-weight: 600;">${roleName}</td>
                      </tr>
                      ${
                        positionTitle
                          ? `
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">Position</td>
                        <td style="padding: 6px 0; color: #0a0f1a; font-size: 13px; font-weight: 600;">${positionTitle}</td>
                      </tr>
                      `
                          : ''
                      }
                      ${
                        departmentName
                          ? `
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">Department</td>
                        <td style="padding: 6px 0; color: #0a0f1a; font-size: 13px; font-weight: 600;">${departmentName}</td>
                      </tr>
                      `
                          : ''
                      }
                    </table>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 16px; padding: 10px 14px; background-color: #fef3c7; border-radius: 6px; color: #92400e; font-size: 12px; font-weight: 500;">
                This link expires in ${expiryHours} hour${expiryHours > 1 ? 's' : ''}.
              </p>
              
              <p style="margin: 0 0 6px; color: #94a3b8; font-size: 12px;">
                If the button doesn't work, copy this link:
              </p>
              <p style="margin: 0; word-break: break-all;">
                <a href="${activationUrl}" style="color: #7c3aed; font-size: 12px; text-decoration: none;">${activationUrl}</a>
              </p>
            </td>
          </tr>
          
          <tr>
            <td style="padding: 16px 32px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #94a3b8; font-size: 11px;">
                If you did not request this account, please ignore this email.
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

  const text = `
Hello ${recipientName},

Your account has been created. Visit the link below to set your password and activate your account:

${activationUrl}

ACCOUNT DETAILS:
Username: ${username}
Role: ${roleName}${positionTitle ? `\nPosition: ${positionTitle}` : ''}${departmentName ? `\nDepartment: ${departmentName}` : ''}

This link expires in ${expiryHours} hour${expiryHours > 1 ? 's' : ''}.

If you did not request this account, please ignore this email.
  `.trim();

  return { html, text };
}
