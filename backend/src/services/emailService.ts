import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { getEmailProvider } from '../config/providers.js';
import prisma from '../config/database.js';

interface EmailData {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  cc?: string[];
  bcc?: string[];
  attachments?: any[];
}

/**
 * Send email using configured provider
 */
export async function sendEmail(data: EmailData): Promise<any> {
  const provider = getEmailProvider();

  switch (provider.type) {
    case 'smtp':
      return sendViaSMTP(data, provider.config);
    case 'resend':
      return sendViaResend(data, provider.config);
    case 'sendgrid':
      return sendViaSendGrid(data, provider.config);
    default:
      throw new Error(`Unsupported email provider: ${provider.type}`);
  }
}

/**
 * Send via SMTP (Gmail, etc.)
 */
async function sendViaSMTP(data: EmailData, config: any) {
  const transporter = nodemailer.createTransporter(config);

  const result = await transporter.sendMail({
    from: data.from || config.auth.user,
    to: data.to,
    subject: data.subject,
    text: data.text,
    html: data.html,
    cc: data.cc,
    bcc: data.bcc,
    attachments: data.attachments,
  });

  return {
    success: true,
    messageId: result.messageId,
    provider: 'smtp',
  };
}

/**
 * Send via Resend
 */
async function sendViaResend(data: EmailData, config: any) {
  const resend = new Resend(config.apiKey);

  const result = await resend.emails.send({
    from: data.from || config.from,
    to: Array.isArray(data.to) ? data.to : [data.to],
    subject: data.subject,
    html: data.html || data.text || '',
  });

  return {
    success: true,
    messageId: result.data?.id,
    provider: 'resend',
  };
}

/**
 * Send via SendGrid
 */
async function sendViaSendGrid(data: EmailData, config: any) {
  // SendGrid implementation
  const sgMail = require('@sendgrid/mail');
  sgMail.setApiKey(config.apiKey);

  const msg = {
    to: data.to,
    from: data.from || config.from,
    subject: data.subject,
    text: data.text,
    html: data.html,
  };

  const result = await sgMail.send(msg);

  return {
    success: true,
    messageId: result[0].headers['x-message-id'],
    provider: 'sendgrid',
  };
}

/**
 * Process email notification from queue
 */
export async function processEmailNotification(job: any) {
  const { notificationId, to, subject, html, text, template, data: templateData } = job.data;

  try {
    // If template provided, render it
    let renderedHtml = html;
    let renderedText = text;

    if (template) {
      // Template rendering will be handled by template service
      const { renderTemplate } = await import('./templateService.js');
      const rendered = await renderTemplate(template, templateData || {});
      renderedHtml = rendered.html;
      renderedText = rendered.text;
    }

    // Send email
    const result = await sendEmail({
      to,
      subject,
      html: renderedHtml,
      text: renderedText,
    });

    // Update notification status in database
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
 * Send bulk emails
 */
export async function sendBulkEmails(recipients: string[], data: EmailData) {
  const results = [];

  // Send in batches of 50 to avoid rate limits
  const batchSize = 50;
  for (let i = 0; i < recipients.length; i += batchSize) {
    const batch = recipients.slice(i, i + batchSize);

    const promises = batch.map((recipient) =>
      sendEmail({
        ...data,
        to: recipient,
      }).catch((error) => ({
        success: false,
        error: error.message,
        recipient,
      }))
    );

    const batchResults = await Promise.all(promises);
    results.push(...batchResults);

    // Wait 1 second between batches
    if (i + batchSize < recipients.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return results;
}

export default {
  sendEmail,
  processEmailNotification,
  sendBulkEmails,
};
