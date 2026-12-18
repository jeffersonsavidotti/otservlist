# SDD — System / Software Design Document: OTServList

## 1. Visão Geral da Arquitetura de Alto Nível

A plataforma OTServList é organizada como uma arquitetura orientada a serviços modulares desacoplados através de barramento de eventos e filas Redis (BullMQ):

```mermaid
flowchart TB
    subgraph Clients ["Camada de Apresentação & Clientes"]
        Browser["Navegador Web / Mobile (Next.js 14 App Router)"]
        GatewayPIX["Gateway de Pagamento PIX (Mercado Pago / EFI / Asaas)"]
    end

    subgraph Edge ["Camada de Borda & Segurança"]
        CF["Cloudflare (WAF, DDoS Shield, CDN, SSL Termination)"]
    end

    subgraph BackendAPI ["Cluster de Aplicação Backend (Node.js + Express + TS)"]
        API["Express REST API & Webhook Handler"]
        AuthModule["Módulo de Autenticação & JWT"]
        ServerModule["Módulo de Servidores & Ranking"]
        PaymentModule["Módulo Financeiro & Webhook PIX"]
    end

    subgraph AsyncEngine ["Cluster de Varredura & Jobs Assíncronos"]
        Scheduler["Job Scheduler (BullMQ Repeatable Jobs)"]
        CrawlerWorkers["Worker Pool: TCP Crawler & DNS Validator"]
        RollupWorker["Worker: Downsampler de Métricas (1h/24h Rollup)"]
    end

    subgraph StorageLayer ["Camada de Persistência & Cache"]
        Redis[("Redis 7.x (BullMQ Queues + Cache de Listagens + Rate Limiting)")]
        PG[("PostgreSQL 16 (Particionamento Nativo de server_metrics)")]
        GeoDB[("MaxMind GeoLite2 City (.mmdb local)")]
    end

    subgraph TargetServers ["Ecossistema Externo de OTServs"]
        OT1["OTServ A (TCP 7171 - XML)"]
        OT2["OTServ B (TCP 7171 - JSON)"]
        OTN["OTServ N (TCP 7171)"]
    end

    Browser -->|HTTPS / SWR Fetch| CF
    GatewayPIX -->|POST Webhook Seguro| CF
    CF --> API

    API --> AuthModule
    API --> ServerModule
    API --> PaymentModule

    API --> Redis
    API --> PG

    Scheduler -->|Dispatch Probe Jobs| Redis
    Redis -->|Consome Tarefas| CrawlerWorkers
    CrawlerWorkers -->|1. Valida DNS/SSRF & GeoIP| GeoDB
    CrawlerWorkers -->|2. TCP Socket Probe 7171| TargetServers
    CrawlerWorkers -->|3. Persiste Métricas e Atualiza Status| PG
    CrawlerWorkers -->|4. Invalida / Atualiza Cache| Redis

    RollupWorker -->|Agregação Horária| PG
```

---

## 2. Responsabilidades por Módulo

### 2.1. Frontend (`web/`)
- **Next.js (App Router)**: Renderização server-side híbrida (SSR) para páginas públicas e SEO, com hidratação client-side via React Hooks e SWR para atualização de status dinâmico.
- **UI Components (Tailwind + Shadcn/ui)**: Componentes acessíveis, responsivos, com micro-animações, suporte a Dark Mode nativo com `next-themes`.
- **State & Data Fetching**: SWR com política `stale-while-revalidate`, cache local de filtros e favoritos no `localStorage`.

### 2.2. Backend API Gateway (`api/`)
- **Express.js com TypeScript**:
  - `routes/auth.routes.ts`: Registro, login, refresh token, recuperação.
  - `routes/servers.routes.ts`: Listagem pública, busca, detalhe, cadastro e atualização de servidores pelo proprietário.
  - `routes/metrics.routes.ts`: Dados históricos agregados para gráficos (1d, 7d, 30d).
  - `routes/payments.routes.ts`: Criação de ordem PIX e recebimento de webhooks.
- **Middlewares**:
  - `rateLimiter.ts`: Rate limiter distribuído via Redis Token Bucket (`express-rate-limit` + `rate-limit-redis`).
  - `authMiddleware.ts`: Verificação de token JWT com renovação automática por cookie HTTP-only.
  - `validateRequest.ts`: Validação estrita de payload com schemas Zod.

### 2.3. Crawler & Worker Engine (`crawler/`)
- **SSRF Guard**: Antes de conectar a qualquer host/IP, resolve o endereço via `dns.lookup`, verifica se pertence a faixas privadas (RFC 1918, RFC 3927, RFC 5737, loopback 127.0.0.0/8, etc.) e bloqueia imediatamente se inválido.
- **TCP Socket Client**: Envia o handshake de status OTServ (`0xFF 0xFF 0x01` com string de info/status) e lê o payload de resposta com timeout estrito de 4.000 ms.
- **Parser Resiliente**: Detecta automaticamente se a resposta é XML (`<tsqp>` ou `<serverdata>`) ou JSON, extraindo:
  - `players_online`, `players_max`, `server_name`, `version`, `client_version`, `motd`, `uptime_seconds`, `map_name`, `server_ip`.
- **Calculador de Métricas**:
  - Latência (RTT do TCP handshake + resposta de dados).
  - Exponential Moving Average (EMA) para latência suave:
    $$\text{EMA}_{\text{novo}} = \alpha \cdot \text{RTT}_{\text{atual}} + (1 - \alpha) \cdot \text{EMA}_{\text{anterior}}, \quad \text{com } \alpha = 0.2$$
  - Uptime acumulado percentual:
    $$\text{Uptime}_{\%} = \frac{\text{Amostras Online}}{\text{Total de Amostras na Janela}} \times 100$$

### 2.4. Módulo Financeiro & Monetização (`payments/`)
- Integração com provedor PIX (Mercado Pago / EFI Bank / Asaas).
- Geração de cobrança estática ou dinâmica via endpoint do provedor com payload EMV ("Copia e Cola") e Base64 do QR Code.
- Webhook com assinatura criptográfica HMAC SHA-256 e tabela de idempotência para evitar créditos duplicados.
- Ao confirmar o pagamento:
  - Cria registro em `payments`.
  - Adiciona/atualiza o registro em `server_boosts` com data de expiração (`expires_at`).
  - Recalcula a pontuação do servidor e invalida o cache de ranking no Redis.

---

## 3. Modelo de Dados Físico (PostgreSQL DDL)

O schema foi projetado para alta concorrência de leitura e volume massivo de métricas de telemetria através de **Particionamento Nativo de Tabela por Intervalo (RANGE Partitioning)**:

```sql
-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Tabela de Usuários
CREATE TABLE users (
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
CREATE TABLE servers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(140) NOT NULL UNIQUE,
    ip_or_host VARCHAR(255) NOT NULL,
    resolved_ip INET NOT NULL,
    port INTEGER NOT NULL DEFAULT 7171,
    client_version VARCHAR(20) NOT NULL, -- ex: '8.60', '13.20'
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
    is_mobile_compatible BOOLEAN NOT NULL DEFAULT FALSE,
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

-- Índices de Servidores para Busca e Ranking
CREATE INDEX idx_servers_ranking ON servers (is_sponsored DESC, score_points DESC, current_players DESC) WHERE is_active = TRUE;
CREATE INDEX idx_servers_filters ON servers (country_code, client_version, is_mobile_compatible, status);
CREATE INDEX idx_servers_name_trgm ON servers USING gin (name gin_trgm_ops);
CREATE INDEX idx_servers_owner ON servers (owner_id);

-- 3. Tabela de Métricas com Particionamento Nativo por Mês
CREATE TABLE server_metrics (
    id BIGSERIAL,
    server_id UUID NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(10) NOT NULL, -- 'online', 'offline', 'timeout'
    players_online INTEGER NOT NULL DEFAULT 0,
    latency_ms NUMERIC(6,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (recorded_at, id)
) PARTITION BY RANGE (recorded_at);

-- Partições Iniciais (exemplo para 2026/2027)
CREATE TABLE server_metrics_2026_10 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2026-11-01 00:00:00+00');
CREATE TABLE server_metrics_2026_11 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');
CREATE TABLE server_metrics_2026_12 PARTITION OF server_metrics
    FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

-- Índice nas partições
CREATE INDEX idx_server_metrics_server_date ON server_metrics (server_id, recorded_at DESC);

-- 4. Tabela de Métricas Agregadas Horárias (Rollup para gráficos rápidos)
CREATE TABLE server_metrics_hourly (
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

CREATE INDEX idx_server_metrics_hourly_lookup ON server_metrics_hourly (server_id, bucket_hour DESC);

-- 5. Tabela de Pagamentos e Transações PIX
CREATE TABLE payments (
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

CREATE INDEX idx_payments_user_server ON payments (user_id, server_id);
CREATE INDEX idx_payments_status ON payments (status);

-- 6. Tabela de Boosts Ativos
CREATE TABLE server_boosts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    server_id UUID NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
    payment_id UUID NOT NULL REFERENCES payments(id),
    boost_type VARCHAR(50) NOT NULL DEFAULT 'ranking_multiplier', -- 'ranking_multiplier', 'banner_spot'
    points_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.5,
    extra_points INTEGER NOT NULL DEFAULT 1000,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_server_boosts_active ON server_boosts (server_id, expires_at) WHERE is_active = TRUE;
```

---

## 4. Algoritmo de Ranking e Pontuação Dinâmica

O ranking não deve ser manipulável apenas por spoofing de contagem de players nem puramente "pay-to-win", mas um modelo balanceado e auditável:

$$\text{Score} = \Big( \text{Players}_{\text{ativos}} \times W_{\text{player}} + \text{Uptime}_{\text{30d}} \times W_{\text{uptime}} + \frac{1000}{\max(\text{Latency}, 10)} \times W_{\text{lat}} \Big) \times M_{\text{boost}} + \text{Pontos}_{\text{patrocínio}}$$

### Pesos Parametrizados:
- $W_{\text{player}} = 1.0$ (cada jogador verificado via socket soma 1 ponto base).
- $W_{\text{uptime}} = 0.5$ (um uptime de 99.8% soma $\approx 49.9$ pontos).
- $W_{\text{lat}} = 0.2$ (premia conexões rápidas e estáveis).
- $M_{\text{boost}} = 1.0$ (ou $1.25$ a $1.50$ se possuir plano Boost ativo).
- $\text{Pontos}_{\text{patrocínio}} = \frac{\text{Valor PIX (BRL)}}{1.00} \times 100$ com decaimento exponencial linear ao longo dos 30 dias de validade.

---

## 5. Estratégia de Caching e Invalidação (Redis)

| Chave Redis | Tipo | TTL | Propósito | Estratégia de Invalidação |
|---|---|---|---|---|
| `cache:servers:ranking:page:1` | JSON String | 45 segundos | Listagem da página 1 do ranking geral | TTL natural ou ao término do ciclo do crawler |
| `cache:servers:filters:<hash>` | JSON String | 60 segundos | Resultados de busca e filtros combinados | TTL curto com stale-while-revalidate |
| `cache:server:detail:<slug>` | JSON String | 30 segundos | Informações completas do servidor e status atual | Atualizado no webhook de probe do crawler |
| `cache:server:metrics:hourly:<id>` | JSON String | 5 minutos | Histórico das últimas 24h para gráficos | TTL de 5 min com lazy refresh |
| `ratelimit:ip:<client_ip>` | Hash | 60 segundos | Limite de requisições por IP na API | Expiração automática da janela deslizante |
