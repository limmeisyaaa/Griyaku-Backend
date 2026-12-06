import nodemailer, { type SendMailOptions } from "nodemailer";
import getTransporter from "../../libs/nodemailer";
import { SMTP_SENDER } from "../../config/env.config";

const sendEmail = async (
  bodyEmail: string,
  recipient: string,
  subject = "Notification from Griyaku",
  attachments?: SendMailOptions["attachments"],
) => {
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: `"Griyaku" <${SMTP_SENDER}>`,
    to: recipient,
    subject,
    html: bodyEmail,
    ...(attachments ? { attachments } : {}),
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log("Email preview URL:", previewUrl);
  }

  return info;
};

export default sendEmail;