import nodemailer from 'nodemailer';
import { config } from '../../config';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  if (!config.smtpHost || !config.smtpPort) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    auth: config.smtpUser && config.smtpPass
      ? {
          user: config.smtpUser,
          pass: config.smtpPass,
        }
      : undefined,
  });

  return transporter;
}

export class AuthMailer {
  static async sendVerificationCode(email: string, code: string) {
    const currentTransporter = getTransporter();

    if (!currentTransporter) {
      console.log(`[DEV_EMAIL] Verification code for ${email}: ${code}`);
      return;
    }

    await currentTransporter.sendMail({
      from: config.smtpFrom,
      to: email,
      subject: 'Code de verification - Promoteur SaaS',
      text: `Votre code de verification est ${code}. Il expire dans 10 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
          <h2 style="margin-bottom: 8px;">Verification de votre compte</h2>
          <p style="margin: 0 0 20px; line-height: 1.5;">Merci pour votre inscription. Entrez ce code pour finaliser la creation de votre compte.</p>
          <div style="font-size: 32px; letter-spacing: 10px; font-weight: 700; background: #f3f4f6; padding: 14px 20px; border-radius: 10px; display: inline-block; margin-bottom: 20px;">${code}</div>
          <p style="margin: 0; color: #4b5563;">Ce code expire dans 10 minutes.</p>
        </div>
      `,
    });
  }

  static async sendPasswordResetEmail(email: string, name: string, resetUrl: string) {
    const currentTransporter = getTransporter();

    if (!currentTransporter) {
      console.log(`[DEV_EMAIL] Password reset for ${email}: ${resetUrl}`);
      return;
    }

    await currentTransporter.sendMail({
      from: config.smtpFrom,
      to: email,
      subject: 'Reinitialisation de mot de passe - Promoteur SaaS',
      text: `Bonjour ${name},\n\nCliquez sur ce lien pour reinitialiser votre mot de passe: ${resetUrl}\n\nCe lien expire dans 30 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
          <h2 style="margin-bottom: 8px;">Reinitialisation de mot de passe</h2>
          <p style="margin: 0 0 16px; line-height: 1.5;">Bonjour ${name}, vous avez demande la reinitialisation de votre mot de passe.</p>
          <p style="margin: 0 0 22px; line-height: 1.5;">Cliquez sur le bouton ci-dessous pour definir un nouveau mot de passe :</p>
          <a href="${resetUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">Reinitialiser mon mot de passe</a>
          <p style="margin: 22px 0 0; color: #4b5563; line-height: 1.5;">Ce lien expire dans 30 minutes.</p>
          <p style="margin: 12px 0 0; color: #6b7280; line-height: 1.5;">Si vous n'etes pas a l'origine de cette demande, ignorez simplement cet email.</p>
        </div>
      `,
    });
  }
}
