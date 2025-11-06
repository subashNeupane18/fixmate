import express from 'express';
import { sendWorkNotificationEmail } from '../controllers/notificationController.js';

const router = express.Router();

router.post('/work', sendWorkNotificationEmail);

export default router;
