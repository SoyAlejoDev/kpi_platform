import { Router } from 'express';
import { getAllEjecuciones, getEjecucionById, triggerETL } from '../controllers/etlController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/ejecuciones', getAllEjecuciones);
router.get('/ejecuciones/:id', getEjecucionById);
router.post('/ejecutar', requireRole('admin', 'user'), triggerETL);

export default router;
