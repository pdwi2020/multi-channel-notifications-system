import { getSMSProvider } from '../config/providers.js';
import prisma from '../config/database.js';

interface SMSData {
  to: string;
  message: string;
  from?: string;
}

/**
 * Send SMS using configured provider
 */
export async function sendSMS(data: SMSData): Promise<any> {
  const provider = getSMSProvider();

  switch (provider.type) {
    case 'twilio':
      return sendViaTwilio(data, provider.config);
    case 'vonage':
      return sendViaVonage(data, provider.config);
    default:
      throw new Error(`Unsupported SMS provider: ${provider.type}`);
  }
}

/**
 * Send via Twilio
 */
async function sendViaTwilio(data: SMSData, config: any) {
  const twilio = require('twilio');
  const client = twilio(config.accountSid, config.authToken);

  const result = await client.messages.create({
    body: data.message,
    from: data.from || config.from,
    to: data.to,
  });

  return {
    success: true,
    messageId: result.sid,
    provider: 'twilio',
    status: result.status,
  };
}

/**
 * Send via Vonage (Nexmo)
 */
async function sendViaVonage(data: SMSData, config: any) {
  const { Vonage } = require('@vonage/server-sdk');

  const vonage = new Vonage({
    apiKey: config.apiKey,
    apiSecret: config.apiSecret,
  });

  return new Promise((resolve, reject) => {
    vonage.message.sendSms(
      data.from || config.from,
      data.to,
      data.message,
      (err: any, responseData: any) => {
        if (err) {
          reject(err);
        } else {
          resolve({
            success: responseData.messages[0].status === '0',
            messageId: responseData.messages[0]['message-id'],
            provider: 'vonage',
          });
        }
      }
    );
  });
}

/**
 * Process SMS notification from queue
 */
export async function processSMSNotification(job: any) {
  const { notificationId, to, message, template, data: templateData } = job.data;

  try {
    // If template provided, render it
    let renderedMessage = message;

    if (template) {
      const { renderTemplate } = await import('./templateService.js');
      const rendered = await renderTemplate(template, templateData || {});
      renderedMessage = rendered.text;
    }

    // Validate phone number format
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(to)) {
      throw new Error(`Invalid phone number format: ${to}`);
    }

    // Send SMS
    const result = await sendSMS({
      to,
      message: renderedMessage,
    });

    // Update notification status
    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          metadata: result,
        },
      });
    }

    return result;
  } catch (error: any) {
    // Update notification status to failed
    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: 'FAILED',
          error: error.message,
        },
      });
    }

    throw error;
  }
}

/**
 * Send bulk SMS
 */
export async function sendBulkSMS(recipients: string[], message: string) {
  const results = [];

  // Send with delay to avoid rate limits
  for (const recipient of recipients) {
    try {
      const result = await sendSMS({ to: recipient, message });
      results.push({ ...result, recipient });

      // Wait 100ms between messages
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error: any) {
      results.push({
        success: false,
        error: error.message,
        recipient,
      });
    }
  }

  return results;
}

export default {
  sendSMS,
  processSMSNotification,
  sendBulkSMS,
};
