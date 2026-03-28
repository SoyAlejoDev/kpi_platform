import { Router } from 'express';
import { 
  getAllKPIs, 
  getKPIById, 
  createKPI, 
  updateKPI, 
  deleteKPI, 
  getKPIValues 
} from '../controllers/kpiController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// CRUD de KPIs
router.get('/', getAllKPIs);
router.get('/:id', getKPIById);
router.post('/', requireRole('admin', 'user'), createKPI);
router.put('/:id', requireRole('admin', 'user'), updateKPI);
router.delete('/:id', requireRole('admin'), deleteKPI);

// Valores del KPI
router.get('/:id/valores', getKPIValues);

export default router;
