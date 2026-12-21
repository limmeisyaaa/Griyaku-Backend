import { EMAIL_VERIFICATION_DURATION_MS } from "../../config/env.config";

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

const renderEmailChangeVerificationEmail = (
  email: string,
  verificationUrl: string,
) => {
  const safeEmail = escapeHtml(email);
  const safeVerificationUrl = escapeHtml(verificationUrl);
  const verificationDurationMinutes =
    Number(EMAIL_VERIFICATION_DURATION_MS) / 60_000;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Verify your new Griyaku email</title>
  </head>
  <body style="margin:0;padding:36px 16px;background:#F7F7F5;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:auto;background:#FFFFFF;border:1px solid #E2E2DD;border-radius:18px;">
      <tr>
        <td align="center" style="padding:26px 32px;background:#EFEFEC;border-bottom:1px solid #E2E2DD;">
          <img src="cid:griyaku-logo" width="180" alt="Griyaku" style="display:block;width:180px;height:auto;">
        </td>
      </tr>
      <tr>
        <td style="padding:36px 32px 20px;">
          <p style="margin:0 0 12px;color:#8A5A00;font:700 12px/1.4 Arial,sans-serif;letter-spacing:1.4px;text-transform:uppercase;">Email change verification</p>
          <h1 style="margin:0 0 16px;color:#15171C;font:700 28px/1.25 Arial,sans-serif;">Confirm your new email</h1>
          <p style="margin:0 0 12px;color:#5D636E;font:15px/1.7 Arial,sans-serif;">A change to <strong style="color:#15171C;">${safeEmail}</strong> was requested for your Griyaku account.</p>
          <p style="margin:0;color:#5D636E;font:15px/1.7 Arial,sans-serif;">This verification link is valid for <strong style="color:#15171C;">${verificationDurationMinutes} minute${verificationDurationMinutes === 1 ? "" : "s"}</strong>.</p>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:8px 32px 28px;">
          <a href="${safeVerificationUrl}" style="display:inline-block;padding:15px 28px;background:#F4B23E;border:1px solid #F4B23E;border-radius:10px;color:#15171C;font:700 15px/1 Arial,sans-serif;text-decoration:none;">Verify new email</a>
        </td>
      </tr>
      <tr>
        <td style="padding:0 32px 32px;color:#5D636E;font:12px/1.6 Arial,sans-serif;">
          If the button does not work, copy and paste this link into your browser:<br>
          <a href="${safeVerificationUrl}" style="color:#8A5A00;word-break:break-all;">${safeVerificationUrl}</a>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

export default renderEmailChangeVerificationEmail;
