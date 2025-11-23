import { Request, Response } from 'express';
import * as templateService from '../services/templateService.js';

/**
 * Get all templates
 */
export async function getTemplates(req: Request, res: Response) {
  try {
    const { channel } = req.query;
    const templates = await templateService.getTemplates(channel as string);

    res.json({
      success: true,
      data: templates,
    });
  } catch (error: any) {
    console.error('Error getting templates:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get template by ID
 */
export async function getTemplate(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const template = await templateService.getTemplate(id);

    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found',
      });
    }

    res.json({
      success: true,
      data: template,
    });
  } catch (error: any) {
    console.error('Error getting template:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Create template
 */
export async function createTemplate(req: Request, res: Response) {
  try {
    const { name, channel, subject, html, text, variables } = req.body;

    if (!name || !channel) {
      return res.status(400).json({
        success: false,
        error: 'Name and channel are required',
      });
    }

    // Validate template syntax
    if (html) {
      const validation = templateService.validateTemplate(html);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: `Invalid HTML template: ${validation.error}`,
        });
      }
    }

    const template = await templateService.saveTemplate({
      name,
      channel,
      subject,
      html,
      text,
      variables,
    });

    res.status(201).json({
      success: true,
      data: template,
    });
  } catch (error: any) {
    console.error('Error creating template:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Update template
 */
export async function updateTemplate(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { name, channel, subject, html, text, variables } = req.body;

    const template = await templateService.saveTemplate({
      id,
      name,
      channel,
      subject,
      html,
      text,
      variables,
    });

    res.json({
      success: true,
      data: template,
    });
  } catch (error: any) {
    console.error('Error updating template:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Delete template
 */
export async function deleteTemplate(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await templateService.deleteTemplate(id);

    res.json({
      success: true,
      message: 'Template deleted',
    });
  } catch (error: any) {
    console.error('Error deleting template:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Preview template
 */
export async function previewTemplate(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { data } = req.body;

    const preview = await templateService.previewTemplate(id, data || {});

    res.json({
      success: true,
      data: preview,
    });
  } catch (error: any) {
    console.error('Error previewing template:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Validate template syntax
 */
export async function validateTemplate(req: Request, res: Response) {
  try {
    const { template } = req.body;

    if (!template) {
      return res.status(400).json({
        success: false,
        error: 'Template string is required',
      });
    }

    const validation = templateService.validateTemplate(template);

    res.json({
      success: true,
      data: validation,
    });
  } catch (error: any) {
    console.error('Error validating template:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Extract variables from template
 */
export async function extractVariables(req: Request, res: Response) {
  try {
    const { template } = req.body;

    if (!template) {
      return res.status(400).json({
        success: false,
        error: 'Template string is required',
      });
    }

    const variables = templateService.extractTemplateVariables(template);

    res.json({
      success: true,
      data: { variables },
    });
  } catch (error: any) {
    console.error('Error extracting variables:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

export default {
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  previewTemplate,
  validateTemplate,
  extractVariables,
};
