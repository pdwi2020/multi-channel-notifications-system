import { Worker, Job } from 'bullmq';
import { getRedisClient } from '../config/queue.js';
import { processEmailNotification } from '../services/emailService.js';
import { processSMSNotification } from '../services/smsService.js';
import { processPushNotification } from '../services/pushService.js';
import { processSlackNotification } from '../services/slackService.js';
import { processWebhookNotification } from '../services/webhookService.js';

const connection = getRedisClient();

// Email Worker
export const emailWorker = new Worker(
  'email-notifications',
  async (job: Job) => {
    console.log(`Processing email notification: ${job.id}`);
    return processEmailNotification(job);
  },
  { connection }
);

// SMS Worker
export const smsWorker = new Worker(
  'sms-notifications',
  async (job: Job) => {
    console.log(`Processing SMS notification: ${job.id}`);
    return processSMSNotification(job);
  },
  { connection }
);

// Push Notification Worker
export const pushWorker = new Worker(
  'push-notifications',
  async (job: Job) => {
    console.log(`Processing push notification: ${job.id}`);
    return processPushNotification(job);
  },
  { connection }
);

// Slack Worker
export const slackWorker = new Worker(
  'slack-notifications',
  async (job: Job) => {
    console.log(`Processing Slack notification: ${job.id}`);
    return processSlackNotification(job);
  },
  { connection }
);

// Webhook Worker
export const webhookWorker = new Worker(
  'webhook-notifications',
  async (job: Job) => {
    console.log(`Processing webhook notification: ${job.id}`);
    return processWebhookNotification(job);
  },
  { connection }
);

// Batch Worker
export const batchWorker = new Worker(
  'batch-notifications',
  async (job: Job) => {
    console.log(`Processing batch notifications: ${job.id}`);
    const { notifications } = job.data;

    // Process each notification in the batch
    const results = await Promise.allSettled(
      notifications.map(async (notif: any) => {
        const { channel, ...data } = notif;
        const processor = getProcessorForChannel(channel);
        return processor({ data });
      })
    );

    return {
      total: notifications.length,
      successful: results.filter((r) => r.status === 'fulfilled').length,
      failed: results.filter((r) => r.status === 'rejected').length,
    };
  },
  { connection }
);

// Worker event handlers
const workers = [emailWorker, smsWorker, pushWorker, slackWorker, webhookWorker, batchWorker];

workers.forEach((worker) => {
  worker.on('completed', (job) => {
    console.log(`✅ Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    console.error(`❌ Job ${job?.id} failed:`, err.message);
  });

  worker.on('error', (err) => {
    console.error('Worker error:', err);
  });
});

/**
 * Get processor function for channel
 */
function getProcessorForChannel(channel: string) {
  switch (channel.toLowerCase()) {
    case 'email':
      return processEmailNotification;
    case 'sms':
      return processSMSNotification;
    case 'push':
      return processPushNotification;
    case 'slack':
      return processSlackNotification;
    case 'webhook':
      return processWebhookNotification;
    default:
      throw new Error(`Unknown channel: ${channel}`);
  }
}

/**
 * Start all workers
 */
export async function startWorkers() {
  console.log('🔄 Starting notification workers...');

  const workerPromises = workers.map((worker) => worker.waitUntilReady());
  await Promise.all(workerPromises);

  console.log('✅ All notification workers started');
}

/**
 * Stop all workers
 */
export async function stopWorkers() {
  console.log('🛑 Stopping notification workers...');

  const closePromises = workers.map((worker) => worker.close());
  await Promise.all(closePromises);

  console.log('✅ All notification workers stopped');
}

// Export workers
export default {
  emailWorker,
  smsWorker,
  pushWorker,
  slackWorker,
  webhookWorker,
  batchWorker,
  startWorkers,
  stopWorkers,
};
