import axios from 'axios';
import crypto from 'crypto';
import { webhookConfig } from '../config/providers.js';
import prisma from '../config/database.js';

interface WebhookData {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  secret?: string;
}

/**
 * Send webhook
 */
export async function sendWebhook(data: WebhookData): Promise<any> {
  const {
    url,
    method = 'POST',
    headers = {},
    body,
    secret,
  } = data;

  // Generate signature if secret provided
  let finalHeaders = { ...webhookConfig.headers, ...headers };

  if (secret && body) {
    const signature = generateSignature(body, secret);
    finalHeaders['X-Webhook-Signature'] = signature;
    finalHeaders['X-Webhook-Timestamp'] = Date.now().toString();
  }

  try {
    const response = await axios({
      method,
      url,
      headers: finalHeaders,
      data: body,
      timeout: webhookConfig.timeout,
      validateStatus: (status) => status >= 200 && status < 300,
    });

    return {
      success: true,
      statusCode: response.status,
      responseData: response.data,
      provider: 'webhook',
    };
  } catch (error: any) {
    return {
      success: false,
      statusCode: error.response?.status,
      error: error.message,
      responseData: error.response?.data,
      provider: 'webhook',
    };
  }
}

/**
 * Generate HMAC signature for webhook
 */
function generateSignature(payload: any, secret: string): string {
  const payloadString = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
}

/**
 * Verify webhook signature
 */
export function verifyWebhookSignature(
  payload: any,
  signature: string,
  secret: string,
  timestamp?: string
): boolean {
  // Check timestamp (reject if older than 5 minutes)
  if (timestamp) {
    const age = Date.now() - parseInt(timestamp);
    if (age > 5 * 60 * 1000) {
      return false;
    }
  }

  const expectedSignature = generateSignature(payload, secret);
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * Process webhook notification from queue
 */
export async function processWebhookNotification(job: any) {
  const {
    notificationId,
    url,
    method,
    headers,
    body,
    secret,
    retryCount = 0,
  } = job.data;

  try {
    // Send webhook
    const result = await sendWebhook({
      url,
      method,
      headers,
      body,
      secret,
    });

    // Update notification status
    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: result.success ? 'SENT' : 'FAILED',
          sentAt: result.success ? new Date() : null,
          metadata: result,
          error: result.success ? null : result.error,
        },
      });
    }

    // If failed and retries available, throw to trigger retry
    if (!result.success && retryCount < webhookConfig.retryAttempts) {
      throw new Error(`Webhook failed: ${result.error}`);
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
 * Test webhook endpoint
 */
export async function testWebhook(url: string, secret?: string): Promise<any> {
  const testPayload = {
    event: 'test',
    timestamp: new Date().toISOString(),
    message: 'This is a test webhook notification',
  };

  return sendWebhook({
    url,
    method: 'POST',
    body: testPayload,
    secret,
  });
}

/**
 * Batch webhook delivery
 */
export async function sendBatchWebhooks(webhooks: WebhookData[]) {
  const results = await Promise.allSettled(
    webhooks.map((webhook) => sendWebhook(webhook))
  );

  return results.map((result, index) => ({
    url: webhooks[index].url,
    success: result.status === 'fulfilled' && result.value.success,
    result: result.status === 'fulfilled' ? result.value : { error: result.reason },
  }));
}

export default {
  sendWebhook,
  processWebhookNotification,
  verifyWebhookSignature,
  testWebhook,
  sendBatchWebhooks,
};
