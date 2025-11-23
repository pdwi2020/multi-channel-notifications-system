/**
 * Provider configuration for various notification channels
 */

export interface EmailProvider {
  type: 'smtp' | 'sendgrid' | 'ses' | 'resend';
  config: any;
}

export interface SMSProvider {
  type: 'twilio' | 'vonage' | 'sns';
  config: any;
}

export interface PushProvider {
  type: 'fcm' | 'apns' | 'onesignal';
  config: any;
}

// Email Providers
export const emailProviders: Record<string, EmailProvider> = {
  smtp: {
    type: 'smtp',
    config: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    },
  },
  sendgrid: {
    type: 'sendgrid',
    config: {
      apiKey: process.env.SENDGRID_API_KEY,
      from: process.env.SENDGRID_FROM_EMAIL,
    },
  },
  resend: {
    type: 'resend',
    config: {
      apiKey: process.env.RESEND_API_KEY,
      from: process.env.RESEND_FROM_EMAIL || 'notifications@example.com',
    },
  },
};

// SMS Providers
export const smsProviders: Record<string, SMSProvider> = {
  twilio: {
    type: 'twilio',
    config: {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      from: process.env.TWILIO_PHONE_NUMBER,
    },
  },
  vonage: {
    type: 'vonage',
    config: {
      apiKey: process.env.VONAGE_API_KEY,
      apiSecret: process.env.VONAGE_API_SECRET,
      from: process.env.VONAGE_FROM_NUMBER || 'Notifications',
    },
  },
};

// Push Notification Providers
export const pushProviders: Record<string, PushProvider> = {
  fcm: {
    type: 'fcm',
    config: {
      serverKey: process.env.FCM_SERVER_KEY,
      projectId: process.env.FCM_PROJECT_ID,
    },
  },
  onesignal: {
    type: 'onesignal',
    config: {
      appId: process.env.ONESIGNAL_APP_ID,
      apiKey: process.env.ONESIGNAL_API_KEY,
    },
  },
};

// Slack Configuration
export const slackConfig = {
  botToken: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
};

// Webhook Configuration
export const webhookConfig = {
  retryAttempts: 3,
  timeout: 10000, // 10 seconds
  headers: {
    'User-Agent': 'Notification-System/1.0',
    'Content-Type': 'application/json',
  },
};

/**
 * Get active email provider
 */
export function getEmailProvider(): EmailProvider {
  const providerName = process.env.EMAIL_PROVIDER || 'smtp';
  const provider = emailProviders[providerName];

  if (!provider) {
    throw new Error(`Email provider '${providerName}' not configured`);
  }

  return provider;
}

/**
 * Get active SMS provider
 */
export function getSMSProvider(): SMSProvider {
  const providerName = process.env.SMS_PROVIDER || 'twilio';
  const provider = smsProviders[providerName];

  if (!provider) {
    throw new Error(`SMS provider '${providerName}' not configured`);
  }

  return provider;
}

/**
 * Get active Push provider
 */
export function getPushProvider(): PushProvider {
  const providerName = process.env.PUSH_PROVIDER || 'fcm';
  const provider = pushProviders[providerName];

  if (!provider) {
    throw new Error(`Push provider '${providerName}' not configured`);
  }

  return provider;
}
