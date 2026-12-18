import { db } from '../db';

export async function runMetricsRollup(): Promise<void> {
  console.log('[Rollup] Iniciando agregação horária de métricas...');
  try {
    const query = `
      INSERT INTO server_metrics_hourly (
        server_id, bucket_hour, avg_players, max_players, min_players,
        avg_latency_ms, uptime_percentage, total_checks
      )
      SELECT
        server_id,
        date_trunc('hour', recorded_at) AS bucket_hour,
        ROUND(AVG(players_online))::INTEGER AS avg_players,
        MAX(players_online) AS max_players,
        MIN(players_online) AS min_players,
        ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
        ROUND(COUNT(*) FILTER (WHERE status = 'online')::NUMERIC / NULLIF(COUNT(*), 0) * 100, 2) AS uptime_percentage,
        COUNT(*) AS total_checks
      FROM server_metrics
      WHERE recorded_at >= NOW() - INTERVAL '2 hours'
        AND recorded_at < date_trunc('hour', NOW())
      GROUP BY server_id, date_trunc('hour', recorded_at)
      ON CONFLICT (server_id, bucket_hour) DO UPDATE SET
        avg_players = EXCLUDED.avg_players,
        max_players = EXCLUDED.max_players,
        min_players = EXCLUDED.min_players,
        avg_latency_ms = EXCLUDED.avg_latency_ms,
        uptime_percentage = EXCLUDED.uptime_percentage,
        total_checks = EXCLUDED.total_checks;
    `;

    const res = await db.query(query);
    console.log(`[Rollup] Agregação concluída. Linhas processadas/atualizadas: ${res.rowCount}`);
  } catch (err: any) {
    console.error('[Rollup Error]:', err.message);
  }
}
