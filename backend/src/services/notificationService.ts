import prisma from '../config/database.js';
import { queueNotification, scheduleNotification } from '../config/queue.js';

interface NotificationData {
  userId?: string;
  channel: 'EMAIL' | 'SMS' | 'PUSH' | 'SLACK' | 'WEBHOOK';
  recipient: string | string[];
  subject?: string;
  message: string;
  title?: string;
  data?: any;
  templateId?: string;
  scheduledFor?: Date;
  priority?: number;
  metadata?: any;
}

/**
 * Send notification through specified channel
 */
export async function sendNotification(data: NotificationData) {
  // Create notification record in database
  const notification = await prisma.notification.create({
    data: {
      userId: data.userId,
      channel: data.channel,
      recipient: Array.isArray(data.recipient) ? data.recipient.join(',') : data.recipient,
      subject: data.subject,
      message: data.message,
      title: data.title,
      status: data.scheduledFor ? 'SCHEDULED' : 'PENDING',
      scheduledFor: data.scheduledFor,
      priority: data.priority || 0,
      metadata: data.metadata || {},
      templateId: data.templateId,
    },
  });

  // Prepare queue data
  const queueData = {
    notificationId: notification.id,
    ...data,
  };

  // Queue or schedule notification
  if (data.scheduledFor) {
    await scheduleNotification(data.channel.toLowerCase(), queueData, data.scheduledFor);
  } else {
    await queueNotification(data.channel.toLowerCase(), queueData, {
      priority: data.priority,
    });
  }

  return notification;
}

/**
 * Send multi-channel notification
 */
export async function sendMultiChannelNotification(
  channels: Array<'EMAIL' | 'SMS' | 'PUSH' | 'SLACK'>,
  data: Omit<NotificationData, 'channel'>
) {
  const results = await Promise.allSettled(
    channels.map((channel) =>
      sendNotification({
        ...data,
        channel,
      })
    )
  );

  return results.map((result, index) => ({
    channel: channels[index],
    success: result.status === 'fulfilled',
    notification: result.status === 'fulfilled' ? result.value : null,
    error: result.status === 'rejected' ? result.reason : null,
  }));
}

/**
 * Get notification by ID
 */
export async function getNotification(id: string) {
  return prisma.notification.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

/**
 * Get user notifications
 */
export async function getUserNotifications(
  userId: string,
  options?: {
    channel?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }
) {
  const { channel, status, limit = 50, offset = 0 } = options || {};

  return prisma.notification.findMany({
    where: {
      userId,
      ...(channel && { channel }),
      ...(status && { status }),
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  });
}

/**
 * Get notification statistics
 */
export async function getNotificationStats(userId?: string, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await prisma.notification.groupBy({
    by: ['channel', 'status'],
    where: {
      ...(userId && { userId }),
      createdAt: { gte: startDate },
    },
    _count: true,
  });

  // Format stats
  const formatted: any = {
    total: 0,
    byChannel: {},
    byStatus: {
      PENDING: 0,
      SENT: 0,
      FAILED: 0,
      SCHEDULED: 0,
    },
  };

  stats.forEach((stat) => {
    formatted.total += stat._count;

    if (!formatted.byChannel[stat.channel]) {
      formatted.byChannel[stat.channel] = 0;
    }
    formatted.byChannel[stat.channel] += stat._count;

    formatted.byStatus[stat.status] += stat._count;
  });

  return formatted;
}

/**
 * Cancel scheduled notification
 */
export async function cancelNotification(id: string) {
  const notification = await prisma.notification.findUnique({
    where: { id },
  });

  if (!notification) {
    throw new Error('Notification not found');
  }

  if (notification.status !== 'SCHEDULED' && notification.status !== 'PENDING') {
    throw new Error('Only scheduled or pending notifications can be cancelled');
  }

  return prisma.notification.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      metadata: {
        ...notification.metadata,
        cancelledAt: new Date(),
      },
    },
  });
}

/**
 * Retry failed notification
 */
export async function retryNotification(id: string) {
  const notification = await prisma.notification.findUnique({
    where: { id },
  });

  if (!notification) {
    throw new Error('Notification not found');
  }

  if (notification.status !== 'FAILED') {
    throw new Error('Only failed notifications can be retried');
  }

  // Reset status to pending
  await prisma.notification.update({
    where: { id },
    data: {
      status: 'PENDING',
      error: null,
    },
  });

  // Re-queue notification
  await queueNotification(notification.channel.toLowerCase(), {
    notificationId: notification.id,
    recipient: notification.recipient,
    subject: notification.subject,
    message: notification.message,
    title: notification.title,
  });

  return notification;
}

/**
 * Batch notification sending
 */
export async function sendBatchNotifications(
  notifications: NotificationData[]
) {
  const results = await Promise.allSettled(
    notifications.map((notif) => sendNotification(notif))
  );

  return {
    total: notifications.length,
    successful: results.filter((r) => r.status === 'fulfilled').length,
    failed: results.filter((r) => r.status === 'rejected').length,
    results,
  };
}

export default {
  sendNotification,
  sendMultiChannelNotification,
  getNotification,
  getUserNotifications,
  getNotificationStats,
  cancelNotification,
  retryNotification,
  sendBatchNotifications,
};
