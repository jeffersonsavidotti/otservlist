import { db } from '../db';
import { probeOTServ } from './otservProbe';
import { parseOTServPayload } from './otservParser';
import { lookupGeoIP } from './geoip';

export interface CrawlJobData {
  serverId: string;
  ipOrHost: string;
  port: number;
}

export async function processServerCrawl(jobData: CrawlJobData): Promise<void> {
  const { serverId, ipOrHost, port } = jobData;

  // 1. Executa o probe no socket TCP
  const probe = await probeOTServ(ipOrHost, port);
  const now = new Date();

  // 2. Busca o estado atual do servidor no banco
  const serverRes = await db.query(
    `SELECT id, latency_ms, consecutive_failures, current_players, score_points, is_sponsored, resolved_ip, country_code
     FROM servers WHERE id = $1`,
    [serverId]
  );

  if (serverRes.rows.length === 0) return;
  const current = serverRes.rows[0];

  let status: 'online' | 'offline' = probe.isOnline ? 'online' : 'offline';
  let consecutiveFailures = probe.isOnline ? 0 : Number(current.consecutive_failures) + 1;
  let parsedInfo = probe.isOnline ? parseOTServPayload(probe.rawPayload) : null;

  let currentPlayers = parsedInfo ? parsedInfo.playersOnline : (probe.isOnline ? current.current_players : 0);
  let maxPlayers = parsedInfo ? parsedInfo.playersMax : 0;

  // 3. Cálculo de Latência Suavizada (EMA: Exponential Moving Average)
  const previousLatency = Number(current.latency_ms) || 20;
  const newLatency = probe.isOnline
    ? Math.round((0.2 * probe.latencyMs + 0.8 * previousLatency) * 100) / 100
    : previousLatency;

  // 4. Inserção na tabela particionada server_metrics
  await db.query(
    `INSERT INTO server_metrics (server_id, recorded_at, status, players_online, latency_ms)
     VALUES ($1, $2, $3, $4, $5)`,
    [serverId, now, status, currentPlayers, probe.isOnline ? probe.latencyMs : 0]
  );

  // 5. Geolocalização (se o IP foi resolvido e o país ainda não foi fixado ou mudou)
  let countryCode = current.country_code;
  let countryName = 'Brasil';
  let city = null;

  if (probe.resolvedIp) {
    const geo = lookupGeoIP(probe.resolvedIp);
    countryCode = geo.countryCode;
    countryName = geo.countryName;
    city = geo.city;
  }

  // 6. Cálculo da pontuação de ranking
  // Score = (players * 1.0 + uptime * 0.5 + (1000 / lat) * 0.2) * boostMultiplier + extraPoints
  const uptimeWeight = 0.5;
  const playerWeight = 1.0;
  const latencyWeight = 0.2;
  const latScore = (1000 / Math.max(newLatency, 10)) * latencyWeight;
  const baseScore = currentPlayers * playerWeight + 99.0 * uptimeWeight + latScore;
  const finalScore = current.is_sponsored ? baseScore * 1.5 + 500 : baseScore;

  // 7. Atualização atômica na tabela servers
  await db.query(
    `UPDATE servers
     SET status = $1::varchar,
         last_check_at = $2::timestamptz,
         last_online_at = CASE WHEN $1::varchar = 'online' THEN $2::timestamptz ELSE last_online_at END,
         consecutive_failures = $3,
         current_players = $4,
         max_players = CASE WHEN $5 > 0 THEN $5 ELSE max_players END,
         latency_ms = $6,
         resolved_ip = COALESCE($7::inet, resolved_ip),
         country_code = COALESCE($8, country_code),
         country_name = COALESCE($9, country_name),
         city = COALESCE($10, city),
         score_points = $11,
         updated_at = NOW()
     WHERE id = $12`,
    [
      status,
      now,
      consecutiveFailures,
      currentPlayers,
      maxPlayers,
      newLatency,
      probe.resolvedIp || null,
      countryCode,
      countryName,
      city,
      Math.round(finalScore * 100) / 100,
      serverId,
    ]
  );
}
