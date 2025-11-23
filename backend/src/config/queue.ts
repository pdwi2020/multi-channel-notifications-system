import { Queue, QueueOptions } from 'bullmq';
import { getRedisClient } from './redis.js';

export const QUEUE_NAMES = {
  EMAIL: 'email-notifications',
  SMS: 'sms-notifications',
  PUSH: 'push-notifications',
  SLACK: 'slack-notifications',
  WEBHOOK: 'webhook-notifications',
  BATCH: 'batch-notifications',
  RETRY: 'retry-notifications',
};

const queueConfig: QueueOptions = {
  connection: getRedisClient(),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 24 * 3600, // 24 hours
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // 7 days
    },
  },
};

// Create queues for each notification channel
export const emailQueue = new Queue(QUEUE_NAMES.EMAIL, queueConfig);
export const smsQueue = new Queue(QUEUE_NAMES.SMS, queueConfig);
export const pushQueue = new Queue(QUEUE_NAMES.PUSH, queueConfig);
export const slackQueue = new Queue(QUEUE_NAMES.SLACK, queueConfig);
export const webhookQueue = new Queue(QUEUE_NAMES.WEBHOOK, queueConfig);
export const batchQueue = new Queue(QUEUE_NAMES.BATCH, queueConfig);
export const retryQueue = new Queue(QUEUE_NAMES.RETRY, queueConfig);

/**
 * Initialize all queues
 */
export async function initializeQueues() {
  const queues = [
    emailQueue,
    smsQueue,
    pushQueue,
    slackQueue,
    webhookQueue,
    batchQueue,
    retryQueue,
  ];

  for (const queue of queues) {
    await queue.waitUntilReady();
  }

  console.log('✅ All notification queues initialized');
}

/**
 * Get queue by channel type
 */
export function getQueueByChannel(channel: string): Queue {
  switch (channel.toLowerCase()) {
    case 'email':
      return emailQueue;
    case 'sms':
      return smsQueue;
    case 'push':
      return pushQueue;
    case 'slack':
      return slackQueue;
    case 'webhook':
      return webhookQueue;
    default:
      throw new Error(`Unknown notification channel: ${channel}`);
  }
}

/**
 * Add notification to appropriate queue
 */
export async function queueNotification(
  channel: string,
  data: any,
  options?: {
    priority?: number;
    delay?: number;
    jobId?: string;
  }
) {
  const queue = getQueueByChannel(channel);

  const job = await queue.add(
    `${channel}-notification`,
    data,
    {
      priority: options?.priority || 0,
      delay: options?.delay || 0,
      jobId: options?.jobId,
    }
  );

  return job;
}

/**
 * Schedule notification for later
 */
export async function scheduleNotification(
  channel: string,
  data: any,
  scheduledAt: Date
) {
  const delay = scheduledAt.getTime() - Date.now();

  if (delay < 0) {
    throw new Error('Scheduled time must be in the future');
  }

  return queueNotification(channel, data, { delay });
}

/**
 * Batch notifications (group similar notifications)
 */
export async function queueBatchNotification(notifications: any[]) {
  const job = await batchQueue.add('batch-process', {
    notifications,
    timestamp: new Date(),
  });

  return job;
}

export default {
  emailQueue,
  smsQueue,
  pushQueue,
  slackQueue,
  webhookQueue,
  batchQueue,
  retryQueue,
};
