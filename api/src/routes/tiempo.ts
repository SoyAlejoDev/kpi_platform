import { Router } from 'express';
import { getPeriodos } from '../controllers/unidadController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/periodos', getPeriodos);

export default router;
