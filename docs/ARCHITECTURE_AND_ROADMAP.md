# Plano de Implementação da Arquitetura: Portal OTServList
> **Documento Oficial de Engenharia de Software e Roadmap Técnico**  
> **Status:** Pronto para Execução | **Versão:** 1.0.0 | **Data:** Outubro de 2026

---

## 1. Arquitetura Detalhada do Sistema

### 1.1. Diagrama de Fluxo e Componentes

A solução foi concebida sob uma arquitetura de microsserviços modulares em Node.js/TypeScript e Next.js, orquestrada via filas assíncronas no Redis (BullMQ) e particionamento em PostgreSQL:

```mermaid
sequenceDiagram
    autonumber
    actor Player as Jogador / Visitante
    actor Owner as Dono de Servidor
    participant Web as Next.js 14 (Frontend)
    participant Edge as Cloudflare CDN & WAF
    participant API as Express API (Backend)
    participant Redis as Redis 7 (Cache & BullMQ)
    participant Worker as TCP Crawler Engine
    participant DB as PostgreSQL 16 (Particionado)
    participant OTServ as OTServ Alvo (Porta 7171)
    participant PixGW as Gateway PIX (Webhook)

    %% Fluxo de Consulta de Ranking
    Player->>Web: Acessa portal / ranking
    Web->>Edge: GET /api/v1/servers?filter=br&sort=score
    Edge->>API: Repassa requisição (se miss de CDN)
    API->>Redis: Consulta chave de cache de ranking
    alt Cache Hit (TTL 45s)
        Redis-->>API: Retorna JSON consolidado
    else Cache Miss
        API->>DB: Query otimizada com índices parciais e GIN
        DB-->>API: Linhas de servidores + métricas
        API->>Redis: Salva chave no cache com TTL
    end
    API-->>Web: JSON com servidores formatados
    Web-->>Player: Renderiza tabela com tema escuro e bandeiras

    %% Fluxo do Crawler Assíncrono
    Note over Worker,OTServ: Ciclo Contínuo de Varredura (60s - 120s)
    Redis->>Worker: Job de Ping (ID do servidor, host, porta)
    Worker->>Worker: 1. Resolução DNS e Validação Anti-SSRF (Bloqueio RFC 1918)
    Worker->>OTServ: 2. Abre Socket TCP porta 7171 + Envia [0xFF, 0xFF, 0x01, ...]
    alt Conexão Bem-Sucedida
        OTServ-->>Worker: Retorna Payload Binário (XML ou JSON)
        Worker->>Worker: 3. Parse de players, uptime, versão e cálculo de RTT
        Worker->>DB: 4. Insert em server_metrics_YYYY_MM & Update em servers
        Worker->>Redis: 5. Atualiza estado em cache e score
    else Timeout / Falha (após 4.000ms)
        Worker->>DB: Registra falha, incrementa consecutive_failures
    end

    %% Fluxo de Pagamento PIX e Boost
    Owner->>Web: Adquire Boost de Servidor
    Web->>API: POST /api/v1/payments/pix (ServerID, Plano)
    API->>PixGW: Cria cobrança PIX imediata
    PixGW-->>API: Retorna QR Code EMV + Copia e Cola
    API-->>Web: Exibe QR Code no Modal
    Owner->>PixGW: Efetua pagamento no app do banco
    PixGW->>API: POST /api/v1/payments/webhook (HMAC assinado)
    API->>DB: Registra pagamento, ativa server_boosts e adiciona pontos
    API->>Redis: Invalida cache de ranking instantaneamente
```

### 1.2. Definição de Responsabilidades por Módulo

| Módulo | Componente | Responsabilidade Principal |
|---|---|---|
| **Frontend Web** | `apps/web` (Next.js 14) | Apresentação, SEO híbrido (SSR + ISR), SWR client-side data fetching, design system com Shadcn/ui, temas escuro/claro nativos. |
| **Backend REST API** | `apps/api` (Express + TS) | Autenticação, controle de sessões, CRUD de servidores, rotas de consulta pública, endpoints de métricas históricas, ingestão de webhooks. |
| **Worker Engine** | `apps/worker` (BullMQ) | Ingestão e execução de jobs de varredura TCP, resolução DNS segura, geolocalização MaxMind local, cálculo de EMA de latência e uptime. |
| **Rollup Engine** | `apps/worker/rollup` | Rotina cron para agregação de métricas brutas em buckets horários e diários (`server_metrics_hourly`). |
| **Persistência** | PostgreSQL 16 | Armazenamento de dados relacionais e métricas particionadas mensalmente por `RANGE`. |
| **Cache & Filas** | Redis 7 | Gestão de filas distribuídas com BullMQ, cache de listagens/rankings, e rate limiting por sliding window. |

### 1.3. Padrões de Comunicação
1. **REST (JSON)**: Comunicação primária entre clientes Web e Backend com contratos fortemente tipados via schemas Zod compartilhados.
2. **Server-Sent Events (SSE) / Polling Otimizado via SWR**:
   - No modal de checkout do PIX, utiliza-se SSE (`/api/v1/payments/:id/status-stream`) ou polling SWR a cada 3 segundos com encerramento automático após confirmação do webhook.
3. **Webhooks Assinados**: Entrada de confirmação de pagamento com validação de assinatura `HMAC-SHA256` no header da requisição e validação de token do gateway.

### 1.4. Estratégia de Caching e Invalidação

```
[Requisição de Leitura]
       │
       ▼
[Cloudflare Edge Cache (15s para endpoints públicos /api/v1/servers)]
       │ (Miss)
       ▼
[Redis Application Cache (Chaves particionadas por parâmetros de busca)]
       │ (Miss)
       ▼
[PostgreSQL 16 com Índices Parciais e GIN Trigram]
```

- **Chave de Ranking Global**: `cache:servers:ranking:page:<num>` (TTL: 45 segundos).
- **Chave de Servidor Específico**: `cache:server:detail:<slug_ou_id>` (TTL: 30 segundos).
- **Invalidação Proativa**: Quando um pagamento de Boost é confirmado ou um servidor é editado pelo dono, o backend executa `redis.del()` específico para as páginas de ranking afetadas.

### 1.5. Segurança Contra SSRF (Server-Side Request Forgery)

Qualquer tentativa de um usuário cadastrar servidores apontando para endereços internos é bloqueada na borda do crawler:

```mermaid
flowchart TD
    Host["Host ou Domínio Informado (ex: otserv.com ou 192.168.1.1)"] --> Lookup["dns.lookup() no Worker"]
    Lookup --> CheckIP{"IP Resolvido é Privado / Loopback?"}
    CheckIP -- "Sim (127.0.0.1, 10.x, 172.16.x, 192.168.x, 169.254.x, ::1)" --> Reject["Bloqueio Imediato: Erro SSRF_SECURITY_VIOLATION"]
    CheckIP -- "Não (IP Público Válido)" --> CheckPort{"Porta é 7171 ou 7172?"}
    CheckPort -- "Não" --> RejectPort["Bloqueio: Porta não autorizada"]
    CheckPort -- "Sim" --> OpenSocket["net.connect() com Socket Seguro"]
```

---

## 2. Especificação do Crawler e Worker Engine

### 2.1. Implementação do Verificador TCP 7171 e Proteção Anti-SSRF

Abaixo encontra-se a implementação em TypeScript do probe seguro:

```typescript
// apps/worker/src/crawler/otservProbe.ts
import net from 'node:net';
import dns from 'node:dns/promises';
import ipaddr from 'ipaddr.js';

export interface OTServProbeResult {
  isOnline: boolean;
  latencyMs: number;
  rawPayload?: string;
  error?: string;
}

// Lista de redes proibidas (SSRF Shield)
export function isPrivateOrReservedIP(ipString: string): boolean {
  try {
    const addr = ipaddr.parse(ipString);
    const range = addr.range();
    const forbiddenRanges = [
      'loopback',
      'private',
      'linkLocal',
      'carrierGradeNat',
      'uniqueLocal',
      'broadcast',
      'reserved',
    ];
    return forbiddenRanges.includes(range);
  } catch {
    return true; // Se o parse falhar, rejeita por precaução
  }
}

export async function probeOTServ(
  hostOrIp: string,
  port: number = 7171,
  timeoutMs: number = 4000
): Promise<OTServProbeResult> {
  const startTime = Date.now();

  try {
    // 1. Resolução DNS e Verificação Anti-SSRF antes de qualquer conexão
    const dnsLookup = await dns.lookup(hostOrIp, { all: false });
    const resolvedIp = dnsLookup.address;

    if (isPrivateOrReservedIP(resolvedIp)) {
      return {
        isOnline: false,
        latencyMs: 0,
        error: `SSRF_BLOCKED: O endereço resolvido ${resolvedIp} é restrito.`,
      };
    }

    if (port !== 7171 && port !== 7172) {
      return {
        isOnline: false,
        latencyMs: 0,
        error: `INVALID_PORT: Apenas portas 7171 e 7172 são permitidas.`,
      };
    }

    // 2. Conexão TCP via Socket Nativo
    return await new Promise<OTServProbeResult>((resolve) => {
      const socket = new net.Socket();
      let responseBuffer = Buffer.alloc(0);
      let socketClosed = false;

      const finish = (result: OTServProbeResult) => {
        if (!socketClosed) {
          socketClosed = true;
          socket.destroy();
          resolve(result);
        }
      };

      socket.setTimeout(timeoutMs);

      socket.connect(port, resolvedIp, () => {
        // Handshake do protocolo OTServ: 0xFF 0xFF seguido da string de info
        // Pacote binário: Header (0xFF, 0xFF), comando (0x01 = info/status)
        const requestPayload = Buffer.from([0xff, 0xff, 0x01, 0x69, 0x6e, 0x66, 0x6f]); // 'info'
        socket.write(requestPayload);
      });

      socket.on('data', (chunk) => {
        responseBuffer = Buffer.concat([responseBuffer, chunk]);
        // Se já tivermos recebido payload suficiente ou fechamento de tag XML/JSON
        const text = responseBuffer.toString('utf-8');
        if (text.includes('</tsqp>') || text.includes('</serverdata>') || text.trim().endsWith('}')) {
          const latencyMs = Date.now() - startTime;
          finish({
            isOnline: true,
            latencyMs,
            rawPayload: text,
          });
        }
      });

      socket.on('timeout', () => {
        finish({
          isOnline: false,
          latencyMs: timeoutMs,
          error: 'SOCKET_TIMEOUT',
        });
      });

      socket.on('error', (err) => {
        finish({
          isOnline: false,
          latencyMs: Date.now() - startTime,
          error: err.message,
        });
      });

      socket.on('close', () => {
        if (!socketClosed) {
          const latencyMs = Date.now() - startTime;
          if (responseBuffer.length > 0) {
            finish({
              isOnline: true,
              latencyMs,
              rawPayload: responseBuffer.toString('utf-8'),
            });
          } else {
            finish({
              isOnline: false,
              latencyMs,
              error: 'EMPTY_RESPONSE',
            });
          }
        }
      });
    });
  } catch (error: any) {
    return {
      isOnline: false,
      latencyMs: 0,
      error: error.message || 'DNS_RESOLUTION_FAILED',
    };
  }
}
```

### 2.2. Lógica de Parsing Resiliente de Respostas (XML e JSON)

```typescript
// apps/worker/src/crawler/otservParser.ts
import { XMLParser } from 'fast-xml-parser';

export interface ParsedServerData {
  serverName: string;
  ip: string;
  port: number;
  location: string;
  url: string;
  clientVersion: string;
  playersOnline: number;
  playersMax: number;
  playersPeak?: number;
  uptimeSeconds: number;
  mapName?: string;
  motd?: string;
}

export function parseOTServPayload(rawText: string): ParsedServerData | null {
  if (!rawText || rawText.trim().length === 0) return null;

  const sanitized = rawText.trim();

  // Tentativa 1: Formato JSON (OTServs modernos como Canary / TFS 1.4+ com status JSON)
  if (sanitized.startsWith('{') && sanitized.endsWith('}')) {
    try {
      const data = JSON.parse(sanitized);
      return {
        serverName: data.serverinfo?.name || data.name || 'Unknown',
        ip: data.serverinfo?.ip || data.ip || '',
        port: Number(data.serverinfo?.port || data.port || 7171),
        location: data.serverinfo?.location || '',
        url: data.serverinfo?.url || '',
        clientVersion: String(data.serverinfo?.client || data.version || '8.60'),
        playersOnline: Number(data.players?.online || 0),
        playersMax: Number(data.players?.max || 0),
        playersPeak: Number(data.players?.peak || 0),
        uptimeSeconds: Number(data.serverinfo?.uptime || 0),
        mapName: data.map?.name || '',
        motd: data.motd || '',
      };
    } catch {
      // Falha no JSON, tenta XML
    }
  }

  // Tentativa 2: Formato XML clássico do protocolo OTServ (<tsqp> ou <serverdata>)
  try {
    const xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      trimValues: true,
    });
    const parsedXml = xmlParser.parse(sanitized);
    const root = parsedXml.tsqp || parsedXml.serverdata;

    if (!root) return null;

    const serverInfo = root.serverinfo || {};
    const playersInfo = root.players || {};
    const mapInfo = root.map || {};

    return {
      serverName: serverInfo['@_name'] || 'Unknown Server',
      ip: serverInfo['@_ip'] || '',
      port: Number(serverInfo['@_port'] || 7171),
      location: serverInfo['@_location'] || '',
      url: serverInfo['@_url'] || '',
      clientVersion: String(serverInfo['@_client'] || serverInfo['@_version'] || '8.60'),
      playersOnline: Number(playersInfo['@_online'] || 0),
      playersMax: Number(playersInfo['@_max'] || 0),
      playersPeak: Number(playersInfo['@_peak'] || 0),
      uptimeSeconds: Number(serverInfo['@_uptime'] || 0),
      mapName: mapInfo['@_name'] || '',
      motd: root.motd || '',
    };
  } catch {
    return null;
  }
}
```

### 2.3. Ciclos de Varredura e Cálculo de Uptime Acumulado

- **Frequência de Varredura**: Cada servidor é agendado com intervalo de **90 segundos**.
- **Pool de Workers BullMQ**: Configurado com `concurrency: 40` por processo para garantir que até 2.000 servidores sejam varridos em menos de 60 segundos com uso desprezível de CPU/memória.
- **Cálculo de Latência Média Suavizada (EMA)**:
  $$\text{EMA}_{\text{novo}} = 0.2 \times \text{RTT}_{\text{atual}} + 0.8 \times \text{EMA}_{\text{anterior}}$$
- **Cálculo de Uptime 24h, 7d e 30d**:
  Rotina executada em lote com agregação da contagem de checks com status `'online'` dividida pelo total de amostras na respectiva janela temporal.

---

## 3. Especificação da API REST e Endpoints Principais

A API é versionada sob `/api/v1` e retorna respostas padronizadas no envelope `{ success: boolean, data?: any, error?: string, meta?: any }`.

### 3.1. Tabela Resumo dos Endpoints

| Método | Endpoint | Autenticação | Descrição |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Pública | Cadastro de usuário dono de servidor. |
| `POST` | `/api/v1/auth/login` | Pública | Autenticação (retorna access token e seta refresh token HTTP-only). |
| `POST` | `/api/v1/auth/refresh` | Cookie | Renovação de access token. |
| `GET` | `/api/v1/servers` | Pública | Listagem geral com filtros, ordenação e paginação. |
| `GET` | `/api/v1/servers/:slug` | Pública | Detalhes completos do servidor e status em tempo real. |
| `GET` | `/api/v1/servers/:slug/metrics` | Pública | Histórico agregado de players e latência (1d, 7d, 30d). |
| `POST` | `/api/v1/servers` | Bearer JWT | Cadastro de novo servidor (com teste TCP imediato). |
| `PUT` | `/api/v1/servers/:id` | Bearer JWT (Owner) | Atualização de metadados do servidor. |
| `POST` | `/api/v1/payments/pix` | Bearer JWT (Owner) | Geração de cobrança PIX com QR Code dinâmico. |
| `GET` | `/api/v1/payments/:id/status` | Bearer JWT (Owner) | Consulta do status da transação PIX. |
| `POST` | `/api/v1/payments/webhook` | Assinatura HMAC | Recebimento de notificação de pagamento do gateway. |

### 3.2. Exemplos de Payloads de Requisição e Resposta

#### Cadastro de Servidor (`POST /api/v1/servers`)
```json
// Request Body
{
  "name": "MegaTibia Retro Global",
  "ipOrHost": "play.megatibia.com",
  "port": 7171,
  "clientVersion": "8.60",
  "websiteUrl": "https://megatibia.com",
  "description": "Servidor global clássico com war diária e mapa completo.",
  "ratesExp": "stages (100x -> 2x)",
  "ratesSkill": "25x",
  "ratesMagic": "10x",
  "ratesLoot": "3x",
  "serverType": "open_pvp",
  "isMobileCompatible": true
}
```

```json
// Response Body (201 Created)
{
  "success": true,
  "data": {
    "id": "7fa84d91-4560-449e-876b-967a1bf6052a",
    "slug": "megatibia-retro-global",
    "name": "MegaTibia Retro Global",
    "status": "online",
    "currentPlayers": 342,
    "maxPlayers": 1000,
    "latencyMs": 18.5,
    "countryCode": "BR",
    "countryName": "Brazil",
    "city": "São Paulo",
    "isMobileCompatible": true,
    "scorePoints": 342.0,
    "createdAt": "2026-10-08T11:20:00.000Z"
  }
}
```

#### Listagem de Servidores (`GET /api/v1/servers?country=BR&version=8.60&mobile=true&sort=score&page=1&limit=20`)
```json
// Response Body (200 OK)
{
  "success": true,
  "data": [
    {
      "id": "7fa84d91-4560-449e-876b-967a1bf6052a",
      "slug": "megatibia-retro-global",
      "name": "MegaTibia Retro Global",
      "ipOrHost": "play.megatibia.com",
      "port": 7171,
      "clientVersion": "8.60",
      "countryCode": "BR",
      "status": "online",
      "currentPlayers": 342,
      "maxPlayers": 1000,
      "latencyMs": 18.5,
      "uptime30d": 99.85,
      "scorePoints": 1842.5,
      "isSponsored": true,
      "isMobileCompatible": true
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 145,
    "totalPages": 8
  }
}
```

---

## 4. Otimização e Estratégia de Banco de Dados

### 4.1. Estratégia de Particionamento de `server_metrics`

Para sustentar mais de 1 milhão de medições diárias sem degradação das operações de leitura:
1. **Particionamento Nativo**: A tabela `server_metrics` é particionada por `RANGE (recorded_at)` em intervalos mensais.
2. **Compressão e Expiração**: Partições com mais de 90 dias podem ser migradas para armazenamento frio ou descartadas via `DROP TABLE server_metrics_YYYY_MM`, sem travamentos de tabela (DML lock zero).
3. **Rollup Horário (`server_metrics_hourly`)**: Um worker agrega periodicamente as métricas brutas em blocos de 1 hora. As páginas de gráficos consultam **exclusivamente** `server_metrics_hourly`, reduzindo o volume de leitura em 98.3%.

```sql
-- Query executada pelo Rollup Worker para a hora anterior
INSERT INTO server_metrics_hourly (server_id, bucket_hour, avg_players, max_players, min_players, avg_latency_ms, uptime_percentage, total_checks)
SELECT
    server_id,
    date_trunc('hour', recorded_at) AS bucket_hour,
    ROUND(AVG(players_online))::INTEGER AS avg_players,
    MAX(players_online) AS max_players,
    MIN(players_online) AS min_players,
    ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
    ROUND(COUNT(*) FILTER (WHERE status = 'online')::NUMERIC / COUNT(*) * 100, 2) AS uptime_percentage,
    COUNT(*) AS total_checks
FROM server_metrics
WHERE recorded_at >= NOW() - INTERVAL '1 hour'
  AND recorded_at < date_trunc('hour', NOW())
GROUP BY server_id, date_trunc('hour', recorded_at)
ON CONFLICT (server_id, bucket_hour) DO UPDATE SET
    avg_players = EXCLUDED.avg_players,
    max_players = EXCLUDED.max_players,
    avg_latency_ms = EXCLUDED.avg_latency_ms,
    uptime_percentage = EXCLUDED.uptime_percentage;
```

---

## 5. Arquitetura Frontend (Next.js 14 App Router)

### 5.1. Estrutura de Diretórios Recomendada
```
apps/web/
├── app/
│   ├── layout.tsx             # Root Layout (Theme Provider, Navbar, Footer)
│   ├── page.tsx               # Homepage (Hero, Filtros, Tabela de Ranking, Vitrines)
│   ├── servers/
│   │   └── [slug]/
│   │       └── page.tsx       # Detalhes do Servidor, Uptime e Gráficos Recharts
│   ├── dashboard/
│   │   ├── layout.tsx         # Sidebar do Painel de Dono de Servidor
│   │   ├── page.tsx           # Visão geral dos servidores cadastrados
│   │   ├── servers/new/       # Formulário de Cadastro e Teste TCP
│   │   └── boost/[id]/        # Checkout PIX para ativação de patrocínio
│   └── rankings/              # Páginas de rankings temáticos (Mobile, Retro, BR)
├── components/
│   ├── ui/                    # Componentes Shadcn (Button, Card, Badge, Dialog)
│   ├── server-card.tsx        # Card de Servidor com Ping, Bandeira e Status
│   ├── server-filters.tsx     # Barra de filtros combinados e busca
│   ├── metrics-chart.tsx      # Gráfico de área (Recharts) com histórico
│   └── pix-checkout-modal.tsx # Modal interativo de pagamento PIX com QR Code
└── lib/
    ├── swr-config.ts          # Configurações globais de cache e revalidação SWR
    └── utils.ts               # Formatadores de data, latência e classes Tailwind
```

### 5.2. Data Fetching com SWR e Tema Escuro Nativo

```tsx
// apps/web/hooks/useServers.ts
'use client';

import useSWR from 'swr';

interface ServerFilterParams {
  search?: string;
  country?: string;
  version?: string;
  mobile?: boolean;
  sort?: string;
  page?: number;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useServers(filters: ServerFilterParams) {
  const queryParams = new URLSearchParams();
  if (filters.search) queryParams.set('search', filters.search);
  if (filters.country) queryParams.set('country', filters.country);
  if (filters.version) queryParams.set('version', filters.version);
  if (filters.mobile) queryParams.set('mobile', 'true');
  if (filters.sort) queryParams.set('sort', filters.sort);
  queryParams.set('page', String(filters.page || 1));

  const { data, error, isLoading, mutate } = useSWR(
    `/api/v1/servers?${queryParams.toString()}`,
    fetcher,
    {
      refreshInterval: 60000, // Revalida a cada 60s
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  );

  return {
    servers: data?.data ?? [],
    meta: data?.meta,
    isLoading,
    isError: error,
    refresh: mutate,
  };
}
```

---

## 6. Monetização e Pagamentos (PIX Dinâmico)

### 6.1. Fluxo de Vida da Transação PIX

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Dono do Servidor
    participant Front as Frontend (Modal de Checkout)
    participant API as Backend API
    participant PG as PostgreSQL
    participant Gateway as Gateway PIX (ex: Mercado Pago / EFI)
    participant Redis as Redis Cache

    Owner->>Front: Seleciona Pacote de Boost (ex: R$ 49,90 = 7 dias)
    Front->>API: POST /api/v1/payments/pix { serverId, planId }
    API->>Gateway: Cria cobrança PIX imediata com expiration de 30 min
    Gateway-->>API: Retorna EMV ("Copia e Cola") e Base64 do QR Code
    API->>PG: Salva registro em payments (status: 'pending')
    API-->>Front: Retorna dados do QR Code e ID do pagamento
    Front->>Owner: Exibe QR Code na tela com contagem regressiva

    Note over Owner,Gateway: Usuário paga pelo app do banco
    Gateway->>API: POST /api/v1/payments/webhook com HMAC Signature
    API->>API: Valida assinatura do webhook
    API->>PG: Transação Atômica:
    Note over API,PG: 1. Update payments (status = 'approved', paid_at = NOW())<br/>2. Insert server_boosts (is_active = TRUE, expires_at)<br/>3. Update servers (score_points += pontos, is_sponsored = TRUE)
    API->>Redis: Invalida cache:servers:ranking:*
    API-->>Gateway: HTTP 200 OK

    Front->>API: Polling SWR / SSE detecta aprovação
    Front->>Owner: Feedback visual de sucesso: "Boost Ativado com Sucesso!"
```

### 6.2. Vitrines de Patrocinadores
- **Maiores do Mês**: Servidores com maior somatório de pontos de doação no mês corrente.
- **Últimos Donates**: Feed em tempo real dos apoios recentes (incentivando prova social).
- **Banner Rotativo**: Destaque visual no topo da página inicial para servidores com patrocínio ativo.

---

## 7. Roadmap de Implementação em 4 Fases

```
Timeline Estimada: 6 Semanas
[Fase 1: Fundação & Modelagem]  ── Semanas 1 e 2
[Fase 2: Crawler & Engine]       ── Semanas 2 e 3
[Fase 3: Portal Web & UX]        ── Semanas 4 e 5
[Fase 4: Monetização & Prod]     ── Semanas 5 e 6
```

### Fase 1: Arquitetura, Modelagem e Fundações
- **Duração**: 1.5 semanas
- **Entregáveis**:
  - Repositório monorepo configurado com TypeScript e Docker Compose.
  - Script de migrations PostgreSQL com tabela `server_metrics` particionada.
  - Setup do Redis com instâncias de conexão para cache e BullMQ.
  - Integração do leitor local do MaxMind GeoLite2 (`.mmdb`).
- **Critérios de Aceitação**:
  - Migrations aplicadas com sucesso e testes de inserção em partições funcionando.
  - Resolução de geolocalização por IP local respondendo em $< 2\text{ms}$.

### Fase 2: Mecanismo de Monitoramento (Worker Engine & Parser)
- **Duração**: 1.5 semanas
- **Entregáveis**:
  - Implementação do probe TCP 7171 com proteção anti-SSRF e timeout de 4.000ms.
  - Parsers resilientes para XML e JSON do OTServ com testes unitários em fixtures reais.
  - Agendador de repetição BullMQ distribuindo pings a cada 90s.
  - Rollup worker horário para consolidação de métricas.
- **Critérios de Aceitação**:
  - O crawler é capaz de pingar 500 servidores em menos de 60 segundos com taxa de sucesso confiável.
  - Nenhuma conexão para rede privada (ex: `127.0.0.1`, `10.0.0.1`) é permitida pelo guardião de SSRF.

### Fase 3: Portal e Experiência do Usuário (Next.js & API)
- **Duração**: 1.5 semanas
- **Entregáveis**:
  - API REST completa com autenticação JWT e rotas de CRUD de servidores.
  - Frontend Next.js com Shadcn/ui, tabela de ranking com ordenação instantânea.
  - Página de detalhes do servidor com gráficos históricos (Recharts).
  - Tema escuro e suporte responsivo a dispositivos móveis.
- **Critérios de Aceitação**:
  - Lighthouse Score $\ge 90$ em Performance, Acessibilidade e SEO.
  - Tempo de resposta da API P95 $< 50\text{ms}$ em listagens com cache Redis ativo.

### Fase 4: Monetização, Infraestrutura e Produção
- **Duração**: 1.5 semanas
- **Entregáveis**:
  - Módulo PIX com geração de QR Code e webhook com idempotência e HMAC.
  - Vitrines de apoiadores ("Maiores do Mês" e "Últimos Donates").
  - Pipeline de CI/CD via GitHub Actions e Dockerfiles multi-stage otimizados.
  - Configuração de WAF e regras de cache no Cloudflare.
- **Critérios de Aceitação**:
  - Fluxo completo de compra de Boost via PIX sandbox homologado de ponta a ponta.
  - Teste de carga simulando 5.000 requisições simultâneas sem falhas de banco ou filas.

---

## 8. Checklist de Infraestrutura e DevOps

### 8.1. Docker Compose de Produção (`docker-compose.prod.yml`)
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: otservlist
      POSTGRES_USER: otserv_admin
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - backend_net

  redis:
    image: redis:7-alpine
    restart: always
    command: ["redis-server", "--appendonly", "yes", "--requirepass", "${REDIS_PASSWORD}"]
    volumes:
      - redisdata:/data
    networks:
      - backend_net

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    restart: always
    environment:
      NODE_ENV: production
      PORT: 4000
      DATABASE_URL: postgres://otserv_admin:${POSTGRES_PASSWORD}@postgres:5432/otservlist
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379
      JWT_SECRET: ${JWT_SECRET}
      PIX_WEBHOOK_SECRET: ${PIX_WEBHOOK_SECRET}
    depends_on:
      - postgres
      - redis
    networks:
      - backend_net

  worker:
    build:
      context: .
      dockerfile: apps/worker/Dockerfile
    restart: always
    environment:
      NODE_ENV: production
      DATABASE_URL: postgres://otserv_admin:${POSTGRES_PASSWORD}@postgres:5432/otservlist
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379
    depends_on:
      - postgres
      - redis
    networks:
      - backend_net

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
    restart: always
    environment:
      NODE_ENV: production
      NEXT_PUBLIC_API_URL: https://api.otservlist.net
    ports:
      - "3000:3000"
    networks:
      - backend_net

volumes:
  pgdata:
  redisdata:

networks:
  backend_net:
    driver: bridge
```

### 8.2. Pipeline de CI/CD (GitHub Actions)
1. **Lint & Typecheck**: Executa `eslint` e `tsc --noEmit` em todos os pacotes.
2. **Testes Automatizados**: Testes unitários com Vitest para o crawler, parser e rotas críticas.
3. **Build de Imagens Docker**: Construção das imagens com cache de camadas no GitHub Container Registry (GHCR).
4. **Deploy Automático**: Execução de migrations e reload dos containers via Docker Swarm ou SSH direto.

---

## 9. Considerações de Segurança e Performance

1. **Prevenção de Ataques de Negação de Serviço no Crawler**:
   - Para evitar que donos de servidores usem a plataforma para atacar outros serviços, o crawler limita requisições estritamente às portas 7171 e 7172.
   - Aplica-se um rate limit de 1 probe a cada 60s por IP ou host.
2. **Mitigação de DNS Rebinding**:
   - A resolução DNS é feita imediatamente antes de abrir o socket, e a conexão utiliza o IP resolvido verificado, e não o hostname diretamente.
3. **Sanitização de Entradas (XSS e Injeção)**:
   - Todo campo textual retornado pelo OTServ (ex.: `motd`, `serverName`) é sanitizado antes de ser renderizado no frontend.
4. **Resiliência a Falhas de Conexão**:
   - Servidores com 10 falhas consecutivas têm sua frequência de varredura reduzida para 10 minutos (backoff) para economizar recursos de rede e processamento.
