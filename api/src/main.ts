import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.js';
import kpiRoutes from './routes/kpis.js';
import unidadRoutes from './routes/unidades.js';
import etlRoutes from './routes/etl.js';
import tiempoRoutes from './routes/tiempo.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares de seguridad
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));

// Middlewares
app.use(express.json());
app.use(cookieParser());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por ventana
  message: { success: false, message: 'Demasiadas solicitudes, intenta más tarde' }
});

const authLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 5, // máximo 5 intentos de login por minuto
  message: { success: false, message: 'Demasiados intentos de login, intenta más tarde' }
});

app.use('/api/', limiter);
app.use('/api/v1/auth/login', authLimiter);

// Rutas
app.get('/api/v1', (req, res) => {
  res.json({ 
    message: 'KPI Platform API', 
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      kpis: '/api/v1/kpis',
      unidades: '/api/v1/unidades',
      tiempo: '/api/v1/tiempo',
      etl: '/api/v1/etl'
    }
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/kpis', kpiRoutes);
app.use('/api/v1/unidades', unidadRoutes);
app.use('/api/v1/tiempo', tiempoRoutes);
app.use('/api/v1/etl', etlRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Manejo de errores 404
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Endpoint no encontrado' 
  });
});

// Manejo de errores global
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Error interno del servidor' 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

export default app;
