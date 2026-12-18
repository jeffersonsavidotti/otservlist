-- OTServList Database Schema
-- PostgreSQL 16 com Particionamento Nativo e Otimização para Ranking e Telemetria

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Tabela de Usuários (Donos de Servidores e Admins)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'server_owner', -- 'server_owner', 'admin'
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabela de Servidores
CREATE TABLE IF NOT EXISTS servers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(140) NOT NULL UNIQUE,
    ip_or_host VARCHAR(255) NOT NULL,
    resolved_ip INET NOT NULL,
    port INTEGER NOT NULL DEFAULT 7171,
    client_version VARCHAR(20) NOT NULL, -- '8.60', '13.20', '7.40', etc.
    country_code VARCHAR(2) NOT NULL DEFAULT 'BR',
    country_name VARCHAR(100) NOT NULL DEFAULT 'Brazil',
    city VARCHAR(100),
    website_url VARCHAR(255),
    description TEXT,
    rates_exp VARCHAR(50) DEFAULT '1x-100x stages',
    rates_skill VARCHAR(20) DEFAULT '10x',
    rates_magic VARCHAR(20) DEFAULT '5x',
    rates_loot VARCHAR(20) DEFAULT '3x',
    server_type VARCHAR(20) NOT NULL DEFAULT 'open_pvp', -- 'open_pvp', 'optional_pvp', 'hardcore_pvp', 'retro_pvp'
    category VARCHAR(50) NOT NULL DEFAULT 'Tibia', -- 'Tibia', 'Dragonball', 'Pokemon', 'Naruto', 'Other'
    is_mobile_compatible BOOLEAN NOT NULL DEFAULT FALSE,
    has_web_client BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(20) NOT NULL DEFAULT 'unknown', -- 'online', 'offline', 'error', 'unknown'
    last_check_at TIMESTAMPTZ,
    last_online_at TIMESTAMPTZ,
    consecutive_failures INTEGER NOT NULL DEFAULT 0,
    current_players INTEGER NOT NULL DEFAULT 0,
    max_players INTEGER NOT NULL DEFAULT 0,
    peak_players INTEGER NOT NULL DEFAULT 0,
    latency_ms NUMERIC(6,2) DEFAULT 0,
    uptime_24h NUMERIC(5,2) DEFAULT 100.00,
    uptime_7d NUMERIC(5,2) DEFAULT 100.00,
    uptime_30d NUMERIC(5,2) DEFAULT 100.00,
    score_points NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    is_sponsored BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices de Servidores
CREATE INDEX IF NOT EXISTS idx_servers_ranking ON servers (is_sponsored DESC, score_points DESC, current_players DESC) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_servers_filters ON servers (country_code, client_version, is_mobile_compatible, status);
CREATE INDEX IF NOT EXISTS idx_servers_name_trgm ON servers USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_servers_owner ON servers (owner_id);

-- 3. Tabela de Métricas com Particionamento Nativo por Mês (RANGE)
CREATE TABLE IF NOT EXISTS server_metrics (
    id BIGSERIAL,
    server_id UUID NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(10) NOT NULL, -- 'online', 'offline', 'timeout'
    players_online INTEGER NOT NULL DEFAULT 0,
    latency_ms NUMERIC(6,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (recorded_at, id)
) PARTITION BY RANGE (recorded_at);

-- Partições Mensais
CREATE TABLE IF NOT EXISTS server_metrics_2026_09 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-09-01 00:00:00+00') TO ('2026-10-01 00:00:00+00');
CREATE TABLE IF NOT EXISTS server_metrics_2026_10 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2026-11-01 00:00:00+00');
CREATE TABLE IF NOT EXISTS server_metrics_2026_11 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');
CREATE TABLE IF NOT EXISTS server_metrics_2026_12 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

CREATE INDEX IF NOT EXISTS idx_server_metrics_server_date ON server_metrics (server_id, recorded_at DESC);

-- 4. Tabela de Métricas Agregadas Horárias (Rollup para gráficos rápidos)
CREATE TABLE IF NOT EXISTS server_metrics_hourly (
    server_id UUID NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
    bucket_hour TIMESTAMPTZ NOT NULL,
    avg_players INTEGER NOT NULL,
    max_players INTEGER NOT NULL,
    min_players INTEGER NOT NULL,
    avg_latency_ms NUMERIC(6,2) NOT NULL,
    uptime_percentage NUMERIC(5,2) NOT NULL,
    total_checks INTEGER NOT NULL,
    PRIMARY KEY (server_id, bucket_hour)
);

CREATE INDEX IF NOT EXISTS idx_server_metrics_hourly_lookup ON server_metrics_hourly (server_id, bucket_hour DESC);

-- 5. Tabela de Pagamentos e Transações PIX
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    server_id UUID NOT NULL REFERENCES servers(id),
    provider VARCHAR(50) NOT NULL DEFAULT 'mercadopago', -- 'mercadopago', 'efi', 'asaas'
    external_transaction_id VARCHAR(255) NOT NULL UNIQUE,
    amount_cents INTEGER NOT NULL, -- Valor em centavos (ex: 2990 = R$ 29,90)
    pix_qr_code TEXT NOT NULL,
    pix_copia_e_cola TEXT NOT NULL,
    points_awarded INTEGER NOT NULL,
    boost_days INTEGER NOT NULL DEFAULT 7,
    status VARCHAR(30) NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'expired', 'refunded'
    paid_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_server ON payments (user_id, server_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);

-- 6. Tabela de Boosts Ativos
CREATE TABLE IF NOT EXISTS server_boosts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    server_id UUID NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
    payment_id UUID NOT NULL REFERENCES payments(id),
    boost_type VARCHAR(50) NOT NULL DEFAULT 'ranking_multiplier',
    points_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.5,
    extra_points INTEGER NOT NULL DEFAULT 1000,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_server_boosts_active ON server_boosts (server_id, expires_at) WHERE is_active = TRUE;

-- 7. Trigger para Atualização de updated_at
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated ON users;
CREATE TRIGGER trg_users_updated
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE PROCEDURE update_timestamp();

DROP TRIGGER IF EXISTS trg_servers_updated ON servers;
CREATE TRIGGER trg_servers_updated
BEFORE UPDATE ON servers
FOR EACH ROW EXECUTE PROCEDURE update_timestamp();

DROP TRIGGER IF EXISTS trg_payments_updated ON payments;
CREATE TRIGGER trg_payments_updated
BEFORE UPDATE ON payments
FOR EACH ROW EXECUTE PROCEDURE update_timestamp();

-- 8. Tabela de Banners Publicitários
CREATE TABLE IF NOT EXISTS banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    server_id UUID REFERENCES servers(id) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    landing_url VARCHAR(500) NOT NULL,
    banner_type VARCHAR(50) NOT NULL DEFAULT 'rectangle_300x250',
    image_url TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'verified',
    clicks_count INTEGER NOT NULL DEFAULT 0,
    views_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_banners_active ON banners (status, banner_type, expires_at);
CREATE INDEX IF NOT EXISTS idx_banners_user ON banners (user_id);

DROP TRIGGER IF EXISTS trg_banners_updated ON banners;
CREATE TRIGGER trg_banners_updated
BEFORE UPDATE ON banners
FOR EACH ROW EXECUTE PROCEDURE update_timestamp();

