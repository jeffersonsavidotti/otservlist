import express, { Request, Response } from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import authRoutes from './routes/auth.routes';
import serverRoutes from './routes/servers.routes';
import metricsRoutes from './routes/metrics.routes';
import paymentRoutes from './routes/payments.routes';
import bannerRoutes from './routes/banners.routes';

const app = express();

// 1. Middlewares Essenciais
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// 2. Rate Limiting com Fallback em Memória (120 req/min por IP)
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 120, // 120 requisições por minuto por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Muitas requisições. Tente novamente em breve.' },
});

app.use('/api/', limiter);

// 3. Rotas da Aplicação
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/servers', serverRoutes);
app.use('/api/v1/servers', metricsRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/banners', bannerRoutes);

// 4. Tratamento de Rotas Inexistentes
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'Endpoint não encontrado' });
});

// 5. Inicialização do Servidor
const server = app.listen(config.port, () => {
  console.log(`=== OTServList REST API ativa na porta ${config.port} ===`);
  console.log(`Ambiente: ${process.env.NODE_ENV || 'development'}`);
});

process.on('SIGTERM', () => {
  console.log('Recebido SIGTERM. Encerrando servidor graciosamente...');
  server.close(() => {
    process.exit(0);
  });
});
