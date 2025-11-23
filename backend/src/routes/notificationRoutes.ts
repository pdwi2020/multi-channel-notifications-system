import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const router = Router();

router.use(authenticate);

router.post('/', notificationController.sendNotification);
router.post('/multi-channel', notificationController.sendMultiChannel);
router.post('/batch', notificationController.sendBatch);
router.get('/', notificationController.getUserNotifications);
router.get('/stats', notificationController.getStats);
router.get('/:id', notificationController.getNotification);
router.post('/:id/cancel', notificationController.cancelNotification);
router.post('/:id/retry', notificationController.retryNotification);

export default router;
