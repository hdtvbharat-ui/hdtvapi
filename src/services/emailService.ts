import nodemailer from "nodemailer";

const buildPasswordResetOtpTemplate = (otp: string): string => `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>HDTV Password Reset OTP</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4efe8;font-family:'Segoe UI',Arial,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#f4efe8 0%,#efe4d2 100%);padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fffdf9;border-radius:24px;overflow:hidden;box-shadow:0 18px 50px rgba(76,54,27,0.14);">
            <tr>
              <td style="padding:0;">
                <div style="background:linear-gradient(135deg,#0f172a 0%,#7c2d12 100%);padding:40px 36px 32px;">
                  <div style="display:inline-block;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,0.12);color:#f8fafc;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">
                    HDTV Security
                  </div>
                  <h1 style="margin:18px 0 10px;font-size:30px;line-height:1.2;color:#fff7ed;font-weight:800;">
                    Reset your password
                  </h1>
                  <p style="margin:0;color:#fed7aa;font-size:15px;line-height:1.7;max-width:420px;">
                    Use the one-time password below to continue your account recovery. This code expires in 10 minutes.
                  </p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:34px 36px 20px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#475569;">
                  Enter this OTP in the forgot-password screen to verify your identity:
                </p>
                <div style="margin:24px 0 28px;padding:22px 20px;border-radius:20px;background:linear-gradient(135deg,#fff7ed 0%,#ffedd5 100%);border:1px solid #fdba74;text-align:center;">
                  <div style="font-size:13px;letter-spacing:0.18em;text-transform:uppercase;color:#9a3412;font-weight:700;margin-bottom:10px;">
                    One-Time Password
                  </div>
                  <div style="font-size:38px;line-height:1;font-weight:800;letter-spacing:0.28em;color:#7c2d12;text-indent:0.28em;">
                    ${otp}
                  </div>
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                  <tr>
                    <td style="padding:16px 18px;border-radius:18px;background:#f8fafc;border:1px solid #e2e8f0;">
                      <p style="margin:0;font-size:14px;line-height:1.7;color:#475569;">
                        If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
                      </p>
                    </td>
                  </tr>
                </table>
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;">
                  For security reasons, never share this OTP with anyone.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 36px 32px;">
                <div style="height:1px;background:linear-gradient(90deg,rgba(148,163,184,0) 0%,rgba(148,163,184,0.6) 50%,rgba(148,163,184,0) 100%);"></div>
                <p style="margin:22px 0 0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">
                  HDTV Account Security • Automated message
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

const getSmtpConfig = () => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "465");
  const secure = (process.env.SMTP_SECURE || "true").toLowerCase() === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !user || !pass || !from) {
    throw new Error("SMTP configuration is incomplete.");
  }

  return {
    host,
    port,
    secure,
    from,
    auth: {
      user,
      pass
    }
  };
};

export const sendPasswordResetOtpEmail = async (email: string, otp: string): Promise<void> => {
  const smtpConfig = getSmtpConfig();
  const transporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: smtpConfig.auth
  });

  await transporter.sendMail({
    from: smtpConfig.from,
    to: email,
    subject: "HDTV password reset OTP",
    text: `Your password reset OTP is ${otp}. It will expire in 10 minutes.`,
    html: buildPasswordResetOtpTemplate(otp)
  });
};