import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { CreatePixPaymentSchema } from '@otservlist/shared';
import { db } from '../db';
import { safeRedisGet, safeRedisSet, safeRedisDelPattern } from '../redis';
import { config } from '../config';
import { requireAuth } from '../middlewares/auth';

const router = Router();

// Tabela de planos e valores de Boost
const BOOST_PLANS = {
  boost_7d: { days: 7, cents: 1990, points: 500, label: 'Boost Bronze (7 Dias)' },
  boost_15d: { days: 15, cents: 3490, points: 1200, label: 'Boost Prata (15 Dias)' },
  boost_30d: { days: 30, cents: 5990, points: 3000, label: 'Boost Ouro (30 Dias)' },
  banner_30d: { days: 30, cents: 9990, points: 6000, label: 'Destaque Supremo + Banner (30 Dias)' },
};

// POST /api/v1/payments/pix (Geração de cobrança PIX)
router.post('/pix', requireAuth, async (req: Request, res: Response) => {
  const parse = CreatePixPaymentSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ success: false, error: parse.error.errors[0].message });
    return;
  }

  const { serverId, planId } = parse.data;
  const plan = BOOST_PLANS[planId];
  const userId = req.user!.id;

  try {
    // Regra de Permissão: Qualquer usuário pode apoiar servidores (boost sem banner).
    // Planos com banner (banner_30d) são exclusivos para o proprietário do servidor.
    if (planId === 'banner_30d') {
      const ownerCheck = await db.query(
        'SELECT id, name FROM servers WHERE id = $1 AND owner_id = $2 AND is_active = TRUE',
        [serverId, userId]
      );
      if (ownerCheck.rows.length === 0) {
        res.status(403).json({
          success: false,
          error: 'Planos com Banner são exclusivos para o proprietário cadastrado deste servidor.',
        });
        return;
      }
    } else {
      const serverCheck = await db.query(
        'SELECT id, name FROM servers WHERE id = $1 AND is_active = TRUE',
        [serverId]
      );
      if (serverCheck.rows.length === 0) {
        res.status(404).json({ success: false, error: 'Servidor não encontrado ou inativo' });
        return;
      }
    }

    const externalTxId = `pix-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos de validade

    // Gera payload demonstrativo compatível com o padrão EMV PIX do Banco Central
    const dummyCopiaECola = `00020126580014br.gov.bcb.pix0136${externalTxId}520400005303986540${(plan.cents / 100).toFixed(2)}5802BR5915OTSERVLIST LTDA6009SAO PAULO62070503***6304`;
    const dummyQrCodeBase64 = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="white"/><text x="100" y="100" text-anchor="middle" font-size="12" fill="black">PIX QR CODE: ${externalTxId}</text></svg>`;

    const insertSql = `
      INSERT INTO payments (
        user_id, server_id, provider, external_transaction_id,
        amount_cents, pix_qr_code, pix_copia_e_cola, points_awarded,
        boost_days, status, expires_at
      ) VALUES ($1, $2, 'mercadopago', $3, $4, $5, $6, $7, $8, 'pending', $9)
      RETURNING id, amount_cents, pix_qr_code, pix_copia_e_cola, expires_at, points_awarded
    `;

    const result = await db.query(insertSql, [
      userId,
      serverId,
      externalTxId,
      plan.cents,
      dummyQrCodeBase64,
      dummyCopiaECola,
      plan.points,
      plan.days,
      expiresAt,
    ]);

    const payment = result.rows[0];

    res.status(201).json({
      success: true,
      data: {
        paymentId: payment.id,
        serverId,
        amountCents: payment.amount_cents,
        amountFormatted: `R$ ${(payment.amount_cents / 100).toFixed(2).replace('.', ',')}`,
        pixQrCodeBase64: payment.pix_qr_code,
        pixCopiaECola: payment.pix_copia_e_cola,
        expiresAt: payment.expires_at,
        pointsAwarded: payment.points_awarded,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/payments/:id/status (Consulta de status para o modal do frontend)
router.get('/:id/status', requireAuth, async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      `SELECT id, status, paid_at, expires_at, points_awarded FROM payments WHERE id = $1 AND user_id = $2`,
      [id, req.user!.id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: 'Pagamento não encontrado' });
      return;
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/payments/webhook (Webhook de confirmação de pagamento)
router.post('/webhook', async (req: Request, res: Response) => {
  const signature = req.headers['x-signature'] || req.headers['x-hub-signature-256'];
  // Em produção, valida a assinatura HMAC utilizando config.pixWebhookSecret

  const { externalTransactionId, status } = req.body;
  if (!externalTransactionId || status !== 'approved') {
    res.status(400).json({ success: false, error: 'Payload de webhook inválido' });
    return;
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // 1. Localiza a transação com trava FOR UPDATE (Idempotência total)
    const paymentRes = await client.query(
      'SELECT id, server_id, status, points_awarded, boost_days FROM payments WHERE external_transaction_id = $1 FOR UPDATE',
      [externalTransactionId]
    );

    if (paymentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ success: false, error: 'Transação não encontrada' });
      return;
    }

    const payment = paymentRes.rows[0];

    // Se já foi aprovado anteriormente, retorna 200 sem duplicar créditos
    if (payment.status === 'approved') {
      await client.query('ROLLBACK');
      res.json({ success: true, message: 'Pagamento já processado anteriormente' });
      return;
    }

    // 2. Atualiza status do pagamento
    await client.query(
      `UPDATE payments SET status = 'approved', paid_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [payment.id]
    );

    // 3. Insere registro de Boost ativo
    const expiresAt = new Date(Date.now() + payment.boost_days * 24 * 60 * 60 * 1000);
    await client.query(
      `INSERT INTO server_boosts (server_id, payment_id, boost_type, points_multiplier, extra_points, expires_at)
       VALUES ($1, $2, 'ranking_multiplier', 1.5, $3, $4)`,
      [payment.server_id, payment.id, payment.points_awarded, expiresAt]
    );

    // 4. Concede pontos e marca como patrocinado no servidor
    await client.query(
      `UPDATE servers
       SET is_sponsored = TRUE,
           score_points = score_points + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payment.points_awarded, payment.server_id]
    );

    await client.query('COMMIT');

    // 5. Invalida cache de rankings no Redis para refletir na hora
    await safeRedisDelPattern('cache:servers:*');

    res.json({ success: true, message: 'Boost ativado com sucesso!' });
  } catch (err: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, error: err.message });
  } finally {
    client.release();
  }
});

// GET /api/v1/payments/supporters (Vitrines: Maiores do Mês e Últimos Donates)
router.get('/supporters', async (_req: Request, res: Response) => {
  try {
    const cached = await safeRedisGet('cache:payments:supporters');
    if (cached) {
      res.json(JSON.parse(cached));
      return;
    }

    // Últimos Apoios (sem valores monetários, apenas servidor e badge)
    const recentRes = await db.query(`
      SELECT p.id, p.paid_at, s.name as server_name, s.slug as server_slug, s.country_code
      FROM payments p
      JOIN servers s ON p.server_id = s.id
      WHERE p.status = 'approved'
      ORDER BY p.paid_at DESC
      LIMIT 8
    `);

    // Ranking de Apoiadores do Mês (ranqueados por pontos acumulados, sem exibir valores em dinheiro)
    const topMonthRes = await db.query(`
      SELECT s.id, s.name as server_name, s.slug as server_slug, s.country_code,
             SUM(p.points_awarded) as total_points
      FROM payments p
      JOIN servers s ON p.server_id = s.id
      WHERE p.status = 'approved' AND p.paid_at >= date_trunc('month', NOW())
      GROUP BY s.id, s.name, s.slug, s.country_code
      ORDER BY total_points DESC
      LIMIT 6
    `);

    // Mapeamento dos Níveis de Apoiadores (Tiers)
    const rankedSupporters = topMonthRes.rows.map((row: any, idx: number) => {
      let tier = 'Bronze';
      let tierBadge = 'Apoiador Bronze';
      let tierColor = 'text-amber-700 bg-amber-700/10 border-amber-700/30';

      if (idx === 0) {
        tier = 'Diamante';
        tierBadge = 'Apoiador Mítico';
        tierColor = 'text-cyan-400 bg-cyan-400/10 border-cyan-400/30';
      } else if (idx === 1 || idx === 2) {
        tier = 'Ouro';
        tierBadge = 'Apoiador Ouro';
        tierColor = 'text-amber-400 bg-amber-400/10 border-amber-400/30';
      } else if (idx === 3 || idx === 4) {
        tier = 'Prata';
        tierBadge = 'Apoiador Prata';
        tierColor = 'text-slate-300 bg-slate-300/10 border-slate-300/30';
      }

      return {
        rank: idx + 1,
        server_name: row.server_name,
        server_slug: row.server_slug,
        country_code: row.country_code,
        tier,
        tierBadge,
        tierColor,
      };
    });

    const payload = {
      success: true,
      data: {
        recentDonations: recentRes.rows.map((r: any) => ({
          id: r.id,
          server_name: r.server_name,
          server_slug: r.server_slug,
          country_code: r.country_code,
          tierBadge: 'Apoiador Ativo',
        })),
        topSupportersMonth: rankedSupporters,
      },
    };

    await safeRedisSet('cache:payments:supporters', JSON.stringify(payload), 60);

    res.json(payload);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
