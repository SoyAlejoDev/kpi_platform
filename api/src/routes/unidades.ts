import { Router } from 'express';
import { getAllUnidades, getUnidadById, getAllCategorias, getPeriodos } from '../controllers/unidadController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getAllUnidades);
router.get('/:id', getUnidadById);
router.get('/categorias', getAllCategorias);

export default router;
