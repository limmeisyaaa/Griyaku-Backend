import { PASSWORD_RESET_DURATION_MS } from "../../config/env.config";

interface ForgotPasswordEmailData {
  email: string;
  resetUrl: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const renderForgotPasswordEmail = ({
  email,
  resetUrl,
}: ForgotPasswordEmailData) => {
  const safeEmail = escapeHtml(email);
  const safeResetUrl = escapeHtml(resetUrl);
  const resetDurationMinutes = Number(PASSWORD_RESET_DURATION_MS) / 60_000;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>Reset your Griyaku password</title>
  </head>
  <body style="margin:0;padding:0;background:#F7F7F5;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F7F5;">
      <tr>
        <td align="center" style="padding:36px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E2E2DD;border-radius:18px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:26px 32px;background:#EFEFEC;border-bottom:1px solid #E2E2DD;">
                <img src="cid:griyaku-logo" width="180" alt="Griyaku" style="display:block;width:180px;max-width:100%;height:auto;border:0;">
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 20px;">
                <p style="margin:0 0 12px;color:#8A5A00;font:700 12px/1.4 Arial,sans-serif;letter-spacing:1.4px;text-transform:uppercase;">Password reset</p>
                <h1 style="margin:0 0 16px;color:#15171C;font:700 28px/1.25 Arial,sans-serif;">Reset your password</h1>
                <p style="margin:0 0 12px;color:#5D636E;font:15px/1.7 Arial,sans-serif;">We received a request to reset the password for <strong style="color:#15171C;">${safeEmail}</strong>.</p>
                <p style="margin:0;color:#5D636E;font:15px/1.7 Arial,sans-serif;">This link is valid for <strong style="color:#15171C;">${resetDurationMinutes} minute${resetDurationMinutes === 1 ? "" : "s"}</strong>.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 32px 28px;">
                <a href="${safeResetUrl}" style="display:inline-block;padding:15px 28px;background:#F4B23E;border:1px solid #F4B23E;border-radius:10px;color:#15171C;font:700 15px/1 Arial,sans-serif;text-decoration:none;">Reset password</a>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr><td style="border-top:1px solid #E2E2DD;font-size:1px;line-height:1px;">&nbsp;</td></tr>
                  <tr>
                    <td style="padding-top:20px;color:#5D636E;font:12px/1.6 Arial,sans-serif;">
                      If the button does not work, copy and paste this link into your browser:<br>
                      <a href="${safeResetUrl}" style="color:#8A5A00;word-break:break-all;">${safeResetUrl}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 32px;background:#F7F7F5;border-top:1px solid #E2E2DD;">
                <p style="margin:0 0 6px;color:#5D636E;font:12px/1.6 Arial,sans-serif;">If you did not request a password reset, you can safely ignore this email.</p>
                <p style="margin:0;color:#5D636E;font:12px/1.6 Arial,sans-serif;">&copy; ${new Date().getFullYear()} Griyaku</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

export default renderForgotPasswordEmail;
