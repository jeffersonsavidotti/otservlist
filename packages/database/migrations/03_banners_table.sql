-- Migration 03: Tabela de Banners Publicitários e Métricas
CREATE TABLE IF NOT EXISTS banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    server_id UUID REFERENCES servers(id) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    landing_url VARCHAR(500) NOT NULL,
    banner_type VARCHAR(50) NOT NULL DEFAULT 'rectangle_300x250', -- 'leaderboard_728x90', 'rectangle_300x250', 'header_468x60', 'square_125x125'
    image_url TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'verified', -- 'pending', 'verified', 'rejected'
    clicks_count INTEGER NOT NULL DEFAULT 0,
    views_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_banners_active ON banners (status, banner_type, expires_at);
CREATE INDEX IF NOT EXISTS idx_banners_user ON banners (user_id);

-- Inserir alguns banners demonstrativos
INSERT INTO banners (id, user_id, title, landing_url, banner_type, image_url, status, expires_at)
VALUES 
  (
    gen_random_uuid(),
    '22222222-2222-2222-2222-222222222222',
    'MegaTibia 8.6 Clássico - Servidor Dedicado',
    'https://megatibia.com',
    'rectangle_300x250',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80',
    'verified',
    NOW() + INTERVAL '30 days'
  ),
  (
    gen_random_uuid(),
    '22222222-2222-2222-2222-222222222222',
    'HIGH EXP EVO MAP - 24/7 PVP GUILDS',
    'https://canaryot.com',
    'leaderboard_728x90',
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
    'verified',
    NOW() + INTERVAL '30 days'
  )
ON CONFLICT DO NOTHING;
