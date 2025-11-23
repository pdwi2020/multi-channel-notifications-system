import { WebClient } from '@slack/web-api';
import { slackConfig } from '../config/providers.js';
import prisma from '../config/database.js';

interface SlackMessage {
  channel: string;
  text?: string;
  blocks?: any[];
  thread_ts?: string;
  attachments?: any[];
}

/**
 * Get Slack client
 */
function getSlackClient(): WebClient {
  if (!slackConfig.botToken) {
    throw new Error('Slack bot token not configured');
  }

  return new WebClient(slackConfig.botToken);
}

/**
 * Send Slack message
 */
export async function sendSlackMessage(data: SlackMessage): Promise<any> {
  const client = getSlackClient();

  const result = await client.chat.postMessage({
    channel: data.channel,
    text: data.text,
    blocks: data.blocks,
    thread_ts: data.thread_ts,
    attachments: data.attachments,
  });

  return {
    success: result.ok,
    messageId: result.ts,
    channel: result.channel,
    provider: 'slack',
  };
}

/**
 * Send formatted Slack notification
 */
export async function sendSlackNotification(
  channel: string,
  title: string,
  message: string,
  options?: {
    color?: string;
    fields?: Array<{ title: string; value: string; short?: boolean }>;
    footer?: string;
    imageUrl?: string;
  }
) {
  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: title,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: message,
      },
    },
  ];

  // Add image if provided
  if (options?.imageUrl) {
    blocks.push({
      type: 'image',
      image_url: options.imageUrl,
      alt_text: title,
    });
  }

  // Add fields if provided
  if (options?.fields && options.fields.length > 0) {
    blocks.push({
      type: 'section',
      fields: options.fields.map((field) => ({
        type: 'mrkdwn',
        text: `*${field.title}*\n${field.value}`,
      })),
    });
  }

  // Add footer
  if (options?.footer) {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: options.footer,
        },
      ],
    });
  }

  return sendSlackMessage({ channel, blocks });
}

/**
 * Process Slack notification from queue
 */
export async function processSlackNotification(job: any) {
  const {
    notificationId,
    channel,
    text,
    title,
    message,
    blocks,
    attachments,
    template,
    data: templateData,
  } = job.data;

  try {
    let messageData: SlackMessage = { channel };

    if (blocks) {
      messageData.blocks = blocks;
    } else if (title && message) {
      // Use formatted notification
      const result = await sendSlackNotification(channel, title, message, templateData);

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
    } else {
      messageData.text = text;
      messageData.attachments = attachments;
    }

    // Send message
    const result = await sendSlackMessage(messageData);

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
 * Get Slack channels
 */
export async function getSlackChannels() {
  const client = getSlackClient();

  const result = await client.conversations.list({
    types: 'public_channel,private_channel',
    limit: 1000,
  });

  return result.channels?.map((channel: any) => ({
    id: channel.id,
    name: channel.name,
    is_private: channel.is_private,
  }));
}

/**
 * Send Slack alert (for errors, warnings, etc.)
 */
export async function sendSlackAlert(
  channel: string,
  level: 'info' | 'warning' | 'error',
  title: string,
  details: string
) {
  const colors = {
    info: '#36a64f',
    warning: '#ff9800',
    error: '#f44336',
  };

  const emoji = {
    info: ':information_source:',
    warning: ':warning:',
    error: ':rotating_light:',
  };

  return sendSlackNotification(channel, `${emoji[level]} ${title}`, details, {
    color: colors[level],
    footer: `Alert Level: ${level.toUpperCase()} | ${new Date().toISOString()}`,
  });
}

export default {
  sendSlackMessage,
  sendSlackNotification,
  processSlackNotification,
  getSlackChannels,
  sendSlackAlert,
};
