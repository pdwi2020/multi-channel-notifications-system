import { getPushProvider } from '../config/providers.js';
import prisma from '../config/database.js';

interface PushData {
  tokens: string[];
  title: string;
  body: string;
  data?: any;
  badge?: number;
  sound?: string;
  icon?: string;
  imageUrl?: string;
}

/**
 * Send push notification
 */
export async function sendPushNotification(data: PushData): Promise<any> {
  const provider = getPushProvider();

  switch (provider.type) {
    case 'fcm':
      return sendViaFCM(data, provider.config);
    case 'onesignal':
      return sendViaOneSignal(data, provider.config);
    default:
      throw new Error(`Unsupported push provider: ${provider.type}`);
  }
}

/**
 * Send via Firebase Cloud Messaging (FCM)
 */
async function sendViaFCM(data: PushData, config: any) {
  const admin = require('firebase-admin');

  // Initialize Firebase Admin if not already done
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.projectId,
        privateKey: config.privateKey,
        clientEmail: config.clientEmail,
      }),
    });
  }

  const message = {
    notification: {
      title: data.title,
      body: data.body,
      imageUrl: data.imageUrl,
    },
    data: data.data || {},
    android: {
      notification: {
        sound: data.sound || 'default',
        icon: data.icon,
      },
    },
    apns: {
      payload: {
        aps: {
          badge: data.badge,
          sound: data.sound || 'default',
        },
      },
    },
    tokens: data.tokens,
  };

  const result = await admin.messaging().sendMulticast(message);

  return {
    success: result.successCount > 0,
    successCount: result.successCount,
    failureCount: result.failureCount,
    provider: 'fcm',
    responses: result.responses,
  };
}

/**
 * Send via OneSignal
 */
async function sendViaOneSignal(data: PushData, config: any) {
  const axios = require('axios');

  const payload = {
    app_id: config.appId,
    include_player_ids: data.tokens,
    headings: { en: data.title },
    contents: { en: data.body },
    data: data.data,
    big_picture: data.imageUrl,
    ios_badgeType: 'Increase',
    ios_badgeCount: data.badge || 1,
  };

  const response = await axios.post('https://onesignal.com/api/v1/notifications', payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${config.apiKey}`,
    },
  });

  return {
    success: true,
    notificationId: response.data.id,
    recipients: response.data.recipients,
    provider: 'onesignal',
  };
}

/**
 * Process push notification from queue
 */
export async function processPushNotification(job: any) {
  const { notificationId, tokens, title, body, data, badge, imageUrl } = job.data;

  try {
    // Validate tokens
    if (!tokens || tokens.length === 0) {
      throw new Error('No device tokens provided');
    }

    // Send push notification
    const result = await sendPushNotification({
      tokens,
      title,
      body,
      data,
      badge,
      imageUrl,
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
 * Register device token
 */
export async function registerDeviceToken(userId: string, token: string, platform: string) {
  return prisma.deviceToken.upsert({
    where: {
      token,
    },
    update: {
      userId,
      platform,
      lastUsed: new Date(),
    },
    create: {
      userId,
      token,
      platform,
      lastUsed: new Date(),
    },
  });
}

/**
 * Get user's device tokens
 */
export async function getUserDeviceTokens(userId: string) {
  return prisma.deviceToken.findMany({
    where: {
      userId,
      isActive: true,
    },
    select: {
      token: true,
      platform: true,
    },
  });
}

export default {
  sendPushNotification,
  processPushNotification,
  registerDeviceToken,
  getUserDeviceTokens,
};
