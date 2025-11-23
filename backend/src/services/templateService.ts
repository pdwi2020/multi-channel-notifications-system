import Handlebars from 'handlebars';
import prisma from '../config/database.js';

/**
 * Register Handlebars helpers
 */
Handlebars.registerHelper('eq', (a, b) => a === b);
Handlebars.registerHelper('ne', (a, b) => a !== b);
Handlebars.registerHelper('gt', (a, b) => a > b);
Handlebars.registerHelper('lt', (a, b) => a < b);
Handlebars.registerHelper('uppercase', (str) => str.toUpperCase());
Handlebars.registerHelper('lowercase', (str) => str.toLowerCase());
Handlebars.registerHelper('capitalize', (str) =>
  str.charAt(0).toUpperCase() + str.slice(1)
);
Handlebars.registerHelper('formatDate', (date) =>
  new Date(date).toLocaleDateString()
);
Handlebars.registerHelper('formatDateTime', (date) =>
  new Date(date).toLocaleString()
);

/**
 * Render template with data
 */
export async function renderTemplate(
  templateId: string,
  data: Record<string, any>
): Promise<{ html: string; text: string; subject?: string }> {
  // Get template from database
  const template = await prisma.template.findUnique({
    where: { id: templateId },
  });

  if (!template) {
    throw new Error(`Template not found: ${templateId}`);
  }

  // Compile templates
  const htmlCompiled = Handlebars.compile(template.html || '');
  const textCompiled = Handlebars.compile(template.text || '');
  const subjectCompiled = template.subject ? Handlebars.compile(template.subject) : null;

  // Render with data
  const rendered = {
    html: htmlCompiled(data),
    text: textCompiled(data),
    subject: subjectCompiled ? subjectCompiled(data) : undefined,
  };

  return rendered;
}

/**
 * Render inline template (without database lookup)
 */
export function renderInlineTemplate(
  templateString: string,
  data: Record<string, any>
): string {
  const compiled = Handlebars.compile(templateString);
  return compiled(data);
}

/**
 * Create or update template
 */
export async function saveTemplate(data: {
  id?: string;
  name: string;
  channel: string;
  subject?: string;
  html?: string;
  text?: string;
  variables?: string[];
}) {
  if (data.id) {
    return prisma.template.update({
      where: { id: data.id },
      data: {
        name: data.name,
        channel: data.channel,
        subject: data.subject,
        html: data.html,
        text: data.text,
        variables: data.variables || [],
      },
    });
  }

  return prisma.template.create({
    data: {
      name: data.name,
      channel: data.channel,
      subject: data.subject,
      html: data.html,
      text: data.text,
      variables: data.variables || [],
    },
  });
}

/**
 * Get all templates
 */
export async function getTemplates(channel?: string) {
  return prisma.template.findMany({
    where: channel ? { channel } : undefined,
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Get template by ID
 */
export async function getTemplate(id: string) {
  return prisma.template.findUnique({
    where: { id },
  });
}

/**
 * Delete template
 */
export async function deleteTemplate(id: string) {
  return prisma.template.delete({
    where: { id },
  });
}

/**
 * Validate template syntax
 */
export function validateTemplate(templateString: string): {
  valid: boolean;
  error?: string;
} {
  try {
    Handlebars.compile(templateString);
    return { valid: true };
  } catch (error: any) {
    return {
      valid: false,
      error: error.message,
    };
  }
}

/**
 * Extract variables from template
 */
export function extractTemplateVariables(templateString: string): string[] {
  const regex = /\{\{([^}]+)\}\}/g;
  const variables = new Set<string>();
  let match;

  while ((match = regex.exec(templateString)) !== null) {
    // Extract variable name (remove spaces and helper functions)
    const variable = match[1].trim().split(' ')[0];
    if (variable && !['if', 'unless', 'each', 'with'].includes(variable)) {
      variables.add(variable);
    }
  }

  return Array.from(variables);
}

/**
 * Preview template with sample data
 */
export async function previewTemplate(
  templateId: string,
  sampleData: Record<string, any>
) {
  return renderTemplate(templateId, sampleData);
}

/**
 * Built-in templates for common use cases
 */
export const BUILT_IN_TEMPLATES = {
  welcome_email: {
    name: 'Welcome Email',
    channel: 'EMAIL',
    subject: 'Welcome to {{appName}}!',
    html: `
      <h1>Welcome, {{userName}}!</h1>
      <p>Thank you for joining {{appName}}. We're excited to have you on board.</p>
      <p>To get started, please verify your email address by clicking the button below:</p>
      <a href="{{verificationLink}}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
        Verify Email
      </a>
    `,
    text: `Welcome, {{userName}}!\n\nThank you for joining {{appName}}. Please verify your email: {{verificationLink}}`,
  },
  password_reset: {
    name: 'Password Reset',
    channel: 'EMAIL',
    subject: 'Reset your password',
    html: `
      <h1>Password Reset Request</h1>
      <p>Hi {{userName}},</p>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>
      <a href="{{resetLink}}" style="background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
        Reset Password
      </a>
      <p>This link will expire in {{expiryMinutes}} minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `,
    text: `Password reset requested for {{userName}}. Reset link: {{resetLink}} (expires in {{expiryMinutes}} minutes)`,
  },
  order_confirmation: {
    name: 'Order Confirmation',
    channel: 'EMAIL',
    subject: 'Order Confirmation #{{orderNumber}}',
    html: `
      <h1>Order Confirmed!</h1>
      <p>Thank you for your order, {{userName}}.</p>
      <h2>Order #{{orderNumber}}</h2>
      <p>Total: ${{orderTotal}}</p>
      <p>Estimated delivery: {{deliveryDate}}</p>
    `,
    text: `Order #{{orderNumber}} confirmed. Total: ${{orderTotal}}. Delivery: {{deliveryDate}}`,
  },
};

export default {
  renderTemplate,
  renderInlineTemplate,
  saveTemplate,
  getTemplates,
  getTemplate,
  deleteTemplate,
  validateTemplate,
  extractTemplateVariables,
  previewTemplate,
};
