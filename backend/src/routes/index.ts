import { Router } from 'express';
import { healthCheck } from '../controllers/health';
import { getReports, getReportById, getSessionById } from '../controllers/reports';

const router = Router();

router.get('/health', healthCheck);
router.get('/reports', getReports);
router.get('/reports/:id', getReportById);
router.get('/sessions/:sessionId', getSessionById);

export default router;
