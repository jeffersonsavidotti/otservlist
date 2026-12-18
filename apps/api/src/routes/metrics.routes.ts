import { Router, Request, Response } from 'express';
import { db } from '../db';
import { safeRedisGet, safeRedisSet } from '../redis';

const router = Router();

// GET /api/v1/servers/:slug/metrics?range=24h (ou 7d, 30d)
router.get('/:slug/metrics', async (req: Request, res: Response) => {
  const { slug } = req.params;
  const range = (req.query.range as string) || '24h';

  const cacheKey = `cache:metrics:${slug}:${range}`;

  const cached = await safeRedisGet(cacheKey);
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {
    const serverRes = await db.query('SELECT id FROM servers WHERE slug = $1', [slug]);
    if (serverRes.rows.length === 0) {
      res.status(404).json({ success: false, error: 'Servidor não encontrado' });
      return;
    }

    const serverId = serverRes.rows[0].id;
    let intervalStr = '24 hours';
    if (range === '7d') intervalStr = '7 days';
    if (range === '30d') intervalStr = '30 days';

    // Consulta na tabela de métricas agregadas horárias (Rollup)
    const query = `
      SELECT
        bucket_hour as "timestamp",
        avg_players as "playersOnline",
        avg_latency_ms as "latencyMs",
        uptime_percentage as "uptimePercentage"
      FROM server_metrics_hourly
      WHERE server_id = $1
        AND bucket_hour >= NOW() - INTERVAL '${intervalStr}'
      ORDER BY bucket_hour ASC
    `;

    const result = await db.query(query, [serverId]);

    // Se houver poucas horas consolidadas (servidor recém cadastrado), complementa com dados brutos recentes
    let metricsData = result.rows;
    if (metricsData.length === 0) {
      const rawQuery = `
        SELECT
          date_trunc('minute', recorded_at) as "timestamp",
          players_online as "playersOnline",
          latency_ms as "latencyMs",
          CASE WHEN status = 'online' THEN 100 ELSE 0 END as "uptimePercentage"
        FROM server_metrics
        WHERE server_id = $1 AND recorded_at >= NOW() - INTERVAL '2 hours'
        ORDER BY recorded_at ASC
        LIMIT 60
      `;
      const rawRes = await db.query(rawQuery, [serverId]);
      metricsData = rawRes.rows;
    }

    const payload = { success: true, data: metricsData };
    // Cache de 3 minutos para gráficos
    await safeRedisSet(cacheKey, JSON.stringify(payload), 180);

    res.json(payload);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
