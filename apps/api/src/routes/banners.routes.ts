import { Router, Request, Response } from 'express';
import { CreateBannerSchema } from '@otservlist/shared';
import { db } from '../db';
import { safeRedisGet, safeRedisSet, safeRedisDelPattern } from '../redis';
import { requireAuth } from '../middlewares/auth';

const router = Router();

// GET /api/v1/banners (Lista banners ativos e verificados para exibição pública na Home)
router.get('/', async (_req: Request, res: Response) => {
  const cacheKey = 'cache:banners:active';
  const cached = await safeRedisGet(cacheKey);
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {
    const sql = `
      SELECT b.id, b.user_id as "userId", b.server_id as "serverId", s.name as "serverName",
             b.title, b.landing_url as "landingUrl", b.banner_type as "bannerType",
             b.image_url as "imageUrl", b.status, b.clicks_count as "clicksCount",
             b.views_count as "viewsCount", b.expires_at as "expiresAt", b.created_at as "createdAt"
      FROM banners b
      LEFT JOIN servers s ON b.server_id = s.id
      WHERE b.status = 'verified' AND b.expires_at > NOW()
      ORDER BY b.created_at DESC
      LIMIT 12
    `;

    const result = await db.query(sql);

    // Incrementa contagem de visualizações
    if (result.rows.length > 0) {
      const ids = result.rows.map((r: any) => `'${r.id}'`).join(',');
      db.query(`UPDATE banners SET views_count = views_count + 1 WHERE id IN (${ids})`).catch(() => {});
    }

    const payload = { success: true, data: result.rows };
    await safeRedisSet(cacheKey, JSON.stringify(payload), 120);

    res.json(payload);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/banners/my (Lista banners do usuário autenticado)
router.get('/my', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    const sql = `
      SELECT b.id, b.user_id as "userId", b.server_id as "serverId", s.name as "serverName",
             b.title, b.landing_url as "landingUrl", b.banner_type as "bannerType",
             b.image_url as "imageUrl", b.status, b.clicks_count as "clicksCount",
             b.views_count as "viewsCount", b.expires_at as "expiresAt", b.created_at as "createdAt"
      FROM banners b
      LEFT JOIN servers s ON b.server_id = s.id
      WHERE b.user_id = $1
      ORDER BY b.created_at DESC
    `;

    const result = await db.query(sql, [userId]);
    res.json({ success: true, data: result.rows });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/banners (Cadastrar novo banner - apenas logado)
router.post('/', requireAuth, async (req: Request, res: Response) => {
  const parse = CreateBannerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: parse.error.errors[0].message });
    return;
  }

  const { title, landingUrl, bannerType, imageUrl, serverId } = parse.data;
  const userId = req.user!.id;

  try {
    // Se vinculou a um servidor, verifica se o servidor pertence ao usuário ou se existe
    if (serverId) {
      const serverCheck = await db.query(
        'SELECT id FROM servers WHERE id = $1 AND owner_id = $2',
        [serverId, userId]
      );
      if (serverCheck.rows.length === 0) {
        res.status(403).json({
          success: false,
          error: 'O servidor vinculado não pertence à sua conta.',
        });
        return;
      }
    }

    const insertSql = `
      INSERT INTO banners (user_id, server_id, title, landing_url, banner_type, image_url, status, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, 'verified', NOW() + INTERVAL '30 days')
      RETURNING id, user_id as "userId", server_id as "serverId", title, landing_url as "landingUrl",
                banner_type as "bannerType", image_url as "imageUrl", status, created_at as "createdAt"
    `;

    const result = await db.query(insertSql, [
      userId,
      serverId || null,
      title,
      landingUrl,
      bannerType,
      imageUrl,
    ]);

    // Invalida cache de banners
    await safeRedisDelPattern('cache:banners:*');

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/banners/:id/click (Registrar clique em banner)
router.post('/:id/click', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    await db.query('UPDATE banners SET clicks_count = clicks_count + 1 WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/v1/banners/:id (Excluir banner)
router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  try {
    const deleteRes = await db.query(
      'DELETE FROM banners WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (deleteRes.rows.length === 0) {
      res.status(404).json({ success: false, error: 'Banner não encontrado ou sem permissão' });
      return;
    }

    await safeRedisDelPattern('cache:banners:*');
    res.json({ success: true, message: 'Banner excluído com sucesso' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
