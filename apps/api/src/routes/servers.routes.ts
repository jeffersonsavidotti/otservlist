import { Router, Request, Response } from 'express';
import { CreateServerSchema, UpdateServerSchema, ServerFilterSchema } from '@otservlist/shared';
import { db } from '../db';
import { safeRedisGet, safeRedisSet, safeRedisDelPattern } from '../redis';
import { requireAuth } from '../middlewares/auth';

const router = Router();

// Função auxiliar para gerar slug único
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

// Helper para mapear linhas do banco (snake_case) para ServerDTO (camelCase)
export function mapRowToServerDTO(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    slug: row.slug,
    ipOrHost: row.ip_or_host,
    port: Number(row.port) || 7171,
    clientVersion: row.client_version || 'n/a',
    category: row.category || 'Tibia',
    countryCode: row.country_code || 'BR',
    countryName: row.country_name || '',
    city: row.city || null,
    websiteUrl: row.website_url || null,
    description: row.description || null,
    ratesExp: row.rates_exp || '1x',
    ratesSkill: row.rates_skill || '1x',
    ratesMagic: row.rates_magic || '1x',
    ratesLoot: row.rates_loot || '1x',
    serverType: row.server_type || 'open_pvp',
    isMobileCompatible: Boolean(row.is_mobile_compatible),
    hasWebClient: Boolean(row.has_web_client),
    status: row.status || 'unknown',
    currentPlayers: Number(row.current_players) || 0,
    maxPlayers: Number(row.max_players) || 1000,
    peakPlayers: Number(row.peak_players) || 0,
    latencyMs: Number(row.latency_ms) || 0,
    uptime24h: Number(row.uptime_24h) || 100,
    uptime7d: Number(row.uptime_7d) || 100,
    uptime30d: Number(row.uptime_30d) || 100,
    scorePoints: Number(row.score_points) || 0,
    isSponsored: Boolean(row.is_sponsored),
    lastCheckAt: row.last_check_at || null,
    createdAt: row.created_at || new Date().toISOString(),
    ownerName: row.owner_name || undefined,
  };
}

// GET /api/v1/servers (Listagem pública com filtros e cache)
router.get('/', async (req: Request, res: Response) => {
  const parse = ServerFilterSchema.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ success: false, error: parse.error.errors[0].message });
    return;
  }

  const { search, country, version, category, type, mobile, webClient, sort, page, limit } = parse.data;
  const offset = (page - 1) * limit;

  // Cache key baseada nos parâmetros da query
  const cacheKey = `cache:servers:${JSON.stringify({ search, country, version, category, type, mobile, webClient, sort, page, limit })}`;

  const cached = await safeRedisGet(cacheKey);
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {

    const whereConditions: string[] = ['is_active = TRUE'];
    const queryParams: any[] = [];
    let paramIndex = 1;

    if (search) {
      whereConditions.push(`name ILIKE $${paramIndex}`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (country) {
      whereConditions.push(`country_code = $${paramIndex}`);
      queryParams.push(country.toUpperCase());
      paramIndex++;
    }

    if (version) {
      whereConditions.push(`client_version ILIKE $${paramIndex}`);
      queryParams.push(`%${version.replace('Cliente ', '')}%`);
      paramIndex++;
    }

    if (category) {
      whereConditions.push(`category ILIKE $${paramIndex}`);
      queryParams.push(category);
      paramIndex++;
    }

    if (type) {
      whereConditions.push(`server_type = $${paramIndex}`);
      queryParams.push(type);
      paramIndex++;
    }

    if (mobile !== undefined) {
      whereConditions.push(`is_mobile_compatible = $${paramIndex}`);
      queryParams.push(mobile);
      paramIndex++;
    }

    if (webClient !== undefined) {
      whereConditions.push(`has_web_client = $${paramIndex}`);
      queryParams.push(webClient);
      paramIndex++;
    }

    let orderByClause = 'is_sponsored DESC, score_points DESC, current_players DESC';
    if (sort === 'players') {
      orderByClause = 'current_players DESC, score_points DESC';
    } else if (sort === 'uptime') {
      orderByClause = 'uptime_30d DESC, score_points DESC';
    } else if (sort === 'ping') {
      orderByClause = 'latency_ms ASC, current_players DESC';
    } else if (sort === 'newest') {
      orderByClause = 'created_at DESC';
    }

    const whereSql = whereConditions.join(' AND ');

    // Consulta de contagem total
    const countSql = `SELECT COUNT(*) FROM servers WHERE ${whereSql}`;
    const countRes = await db.query(countSql, queryParams);
    const total = parseInt(countRes.rows[0].count, 10);

    // Consulta dos itens paginados
    queryParams.push(limit, offset);
    const sql = `
      SELECT id, name, slug, ip_or_host, port, client_version, category,
             country_code, country_name, city, website_url, description,
             rates_exp, rates_skill, rates_magic, rates_loot, server_type,
             is_mobile_compatible, has_web_client, status, current_players, max_players,
             peak_players, latency_ms, uptime_24h, uptime_7d, uptime_30d,
             score_points, is_sponsored, last_check_at, created_at
      FROM servers
      WHERE ${whereSql}
      ORDER BY ${orderByClause}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataRes = await db.query(sql, queryParams);

    const result = {
      success: true,
      data: dataRes.rows.map(mapRowToServerDTO),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    // Cache no Redis por 45 segundos
    await safeRedisSet(cacheKey, JSON.stringify(result), 45);

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/servers/featured (Top Patrocinados e Destaques)
router.get('/featured', async (_req: Request, res: Response) => {
  const cached = await safeRedisGet('cache:servers:featured');
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {
    const sql = `
      SELECT id, name, slug, ip_or_host, port, client_version, country_code,
             status, current_players, latency_ms, uptime_30d, is_sponsored, score_points
      FROM servers
      WHERE is_active = TRUE AND is_sponsored = TRUE
      ORDER BY score_points DESC
      LIMIT 6
    `;

    const result = await db.query(sql);
    const responsePayload = { success: true, data: result.rows.map(mapRowToServerDTO) };

    await safeRedisSet('cache:servers:featured', JSON.stringify(responsePayload), 60);
    res.json(responsePayload);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/servers/:slug (Detalhes de um servidor)
router.get('/:slug', async (req: Request, res: Response) => {
  const { slug } = req.params;

  const cached = await safeRedisGet(`cache:server:${slug}`);
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {
    const sql = `
      SELECT s.*, u.name as owner_name
      FROM servers s
      JOIN users u ON s.owner_id = u.id
      WHERE s.slug = $1 AND s.is_active = TRUE
    `;

    const result = await db.query(sql, [slug]);
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: 'Servidor não encontrado' });
      return;
    }

    const payload = { success: true, data: mapRowToServerDTO(result.rows[0]) };
    await safeRedisSet(`cache:server:${slug}`, JSON.stringify(payload), 30);
    res.json(payload);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/servers (Cadastro de servidor com validação pelo proprietário)
router.post('/', requireAuth, async (req: Request, res: Response) => {
  const parse = CreateServerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: parse.error.errors[0].message });
    return;
  }

  const input = parse.data;
  const ownerId = req.user!.id;

  try {
    let slug = slugify(input.name);
    const existingSlug = await db.query('SELECT id FROM servers WHERE slug = $1', [slug]);
    if (existingSlug.rows.length > 0) {
      slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const insertSql = `
      INSERT INTO servers (
        owner_id, name, slug, ip_or_host, resolved_ip, port, client_version,
        category, country_code, website_url, description, rates_exp, rates_skill, rates_magic, rates_loot,
        server_type, is_mobile_compatible, has_web_client, status
      ) VALUES (
        $1, $2, $3, $4, '0.0.0.0'::inet, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 'unknown'
      )
      RETURNING *
    `;

    const insertRes = await db.query(insertSql, [
      ownerId,
      input.name,
      slug,
      input.ipOrHost,
      input.port,
      input.clientVersion,
      input.category,
      input.countryCode.toUpperCase(),
      input.websiteUrl || null,
      input.description || null,
      input.ratesExp,
      input.ratesSkill,
      input.ratesMagic,
      input.ratesLoot,
      input.serverType,
      input.isMobileCompatible,
      input.hasWebClient,
    ]);

    // Limpa caches de listagem
    await safeRedisDelPattern('cache:servers:*');

    res.status(201).json({ success: true, data: mapRowToServerDTO(insertRes.rows[0]) });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/v1/servers/:id (Atualização de dados pelo dono)
router.put('/:id', requireAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const parse = UpdateServerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: parse.error.errors[0].message });
    return;
  }

  try {
    const checkOwner = await db.query('SELECT owner_id, slug FROM servers WHERE id = $1', [id]);
    if (checkOwner.rows.length === 0) {
      res.status(404).json({ success: false, error: 'Servidor não encontrado' });
      return;
    }

    if (checkOwner.rows[0].owner_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: 'Acesso negado: você não é dono deste servidor' });
      return;
    }

    const updateFields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    for (const [key, val] of Object.entries(parse.data)) {
      if (val !== undefined) {
        const column = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
        updateFields.push(`${column} = $${idx}`);
        values.push(val);
        idx++;
      }
    }

    if (updateFields.length === 0) {
      res.json({ success: true, message: 'Nenhuma alteração informada' });
      return;
    }

    values.push(id);
    const sql = `UPDATE servers SET ${updateFields.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`;
    const result = await db.query(sql, values);

    // Invalida cache
    await safeRedisDelPattern(`cache:server:${checkOwner.rows[0].slug}`);
    await safeRedisDelPattern('cache:servers:*');

    res.json({ success: true, data: mapRowToServerDTO(result.rows[0]) });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
