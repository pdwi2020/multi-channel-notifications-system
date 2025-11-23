import { Request, Response } from 'express';
import * as notificationService from '../services/notificationService.js';

/**
 * Send a notification
 */
export async function sendNotification(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    const { channel, recipient, subject, message, title, data, templateId, scheduledFor, priority } =
      req.body;

    // Validation
    if (!channel || !recipient || !message) {
      return res.status(400).json({
        success: false,
        error: 'Channel, recipient, and message are required',
      });
    }

    const notification = await notificationService.sendNotification({
      userId,
      channel,
      recipient,
      subject,
      message,
      title,
      data,
      templateId,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
      priority,
    });

    res.status(201).json({
      success: true,
      data: notification,
    });
  } catch (error: any) {
    console.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Send multi-channel notification
 */
export async function sendMultiChannel(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    const { channels, recipient, subject, message, title, data } = req.body;

    if (!channels || !Array.isArray(channels) || channels.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Channels array is required',
      });
    }

    const results = await notificationService.sendMultiChannelNotification(channels, {
      userId,
      recipient,
      subject,
      message,
      title,
      data,
    });

    res.json({
      success: true,
      data: results,
    });
  } catch (error: any) {
    console.error('Error sending multi-channel notification:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get notification by ID
 */
export async function getNotification(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const notification = await notificationService.getNotification(id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found',
      });
    }

    res.json({
      success: true,
      data: notification,
    });
  } catch (error: any) {
    console.error('Error getting notification:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get user notifications
 */
export async function getUserNotifications(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id;
    const { channel, status, limit, offset } = req.query;

    const notifications = await notificationService.getUserNotifications(userId, {
      channel: channel as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    res.json({
      success: true,
      data: notifications,
    });
  } catch (error: any) {
    console.error('Error getting user notifications:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get notification statistics
 */
export async function getStats(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    const { days } = req.query;

    const stats = await notificationService.getNotificationStats(
      userId,
      days ? parseInt(days as string) : undefined
    );

    res.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('Error getting stats:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Cancel scheduled notification
 */
export async function cancelNotification(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const notification = await notificationService.cancelNotification(id);

    res.json({
      success: true,
      data: notification,
    });
  } catch (error: any) {
    console.error('Error cancelling notification:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Retry failed notification
 */
export async function retryNotification(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const notification = await notificationService.retryNotification(id);

    res.json({
      success: true,
      data: notification,
    });
  } catch (error: any) {
    console.error('Error retrying notification:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Send batch notifications
 */
export async function sendBatch(req: Request, res: Response) {
  try {
    const { notifications } = req.body;

    if (!Array.isArray(notifications)) {
      return res.status(400).json({
        success: false,
        error: 'Notifications must be an array',
      });
    }

    const results = await notificationService.sendBatchNotifications(notifications);

    res.json({
      success: true,
      data: results,
    });
  } catch (error: any) {
    console.error('Error sending batch notifications:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

export default {
  sendNotification,
  sendMultiChannel,
  getNotification,
  getUserNotifications,
  getStats,
  cancelNotification,
  retryNotification,
  sendBatch,
};
