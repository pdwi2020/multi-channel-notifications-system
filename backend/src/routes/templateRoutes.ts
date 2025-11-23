import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as templateController from '../controllers/templateController.js';

const router = Router();

router.use(authenticate);

router.get('/', templateController.getTemplates);
router.post('/', templateController.createTemplate);
router.get('/:id', templateController.getTemplate);
router.put('/:id', templateController.updateTemplate);
router.delete('/:id', templateController.deleteTemplate);
router.post('/:id/preview', templateController.previewTemplate);
router.post('/validate', templateController.validateTemplate);
router.post('/extract-variables', templateController.extractVariables);

export default router;
