import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'fallback-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  databaseUrl: process.env.DATABASE_URL || '',
  smtpHost: process.env.SMTP_HOST || process.env.EMAIL_HOST || '',
  smtpPort: parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '0', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || process.env.EMAIL_USER || '',
  smtpPass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD || '',
  smtpFrom: process.env.SMTP_FROM || process.env.EMAIL_FROM || 'no-reply@promoteur.local',
};
