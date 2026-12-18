# OTServList — Plataforma de Monitoramento em Tempo Real de Open Tibia

> Agregador moderno de servidores OTServ com varredura contínua via socket TCP na porta 7171, geolocalização local MaxMind GeoLite2, proteção anti-SSRF, ranking dinâmico balanceado e monetização via PIX.

---

## 🚀 Arquitetura e Stack Tecnológico

- **Frontend (`apps/web`)**: Next.js 14 (App Router), Tailwind CSS, Shadcn/ui, SWR, Next-Themes (Dark Mode nativo).
- **Backend API (`apps/api`)**: Node.js + Express + TypeScript, JWT com cookies HTTP-only, Rate Limiting distribuído no Redis.
- **Worker & Crawler (`apps/worker`)**: BullMQ + Redis, sockets TCP não-bloqueantes, handshake binário OTServ (`0xFF 0xFF 0x01`), parsers XML/JSON e mitigação de SSRF.
- **Persistência (`packages/database`)**: PostgreSQL 16 com particionamento nativo mensal por `RANGE` em `server_metrics`, agregação horária (`server_metrics_hourly`) e índices GIN Trigram.
- **Tipos Compartilhados (`packages/shared`)**: Contratos de dados e schemas de validação Zod compartilhados entre API e Frontend.

---

## 📦 Estrutura do Monorepo

```
c:\Dev\otservlist\
├── apps/
│   ├── api/          # REST API & Webhook Handler
│   ├── worker/       # TCP Socket 7171 Crawler, Anti-SSRF, BullMQ & Rollups
│   └── web/          # Next.js 14 App Router, UI e Checkout PIX
├── packages/
│   ├── database/     # Migrations SQL com particionamento nativo e seeds
│   └── shared/       # Schemas Zod, tipos de domínio e interfaces de protocolo
├── docs/             # PRD, SDD, PDD, ADRs e Plano de Implementação
└── docker-compose.yml # PostgreSQL 16 e Redis 7 com healthchecks
```

---

## 🛠️ Como Executar Localmente

### 1. Iniciar Banco de Dados e Redis via Docker
```bash
docker compose up -d
```

### 2. Instalar Dependências e Compilar
```bash
npm install
npm run build
```

### 3. Executar os Serviços em Modo de Desenvolvimento
- **API REST**:
  ```bash
  npm run dev:api
  ```
- **Crawler & Workers**:
  ```bash
  npm run dev:worker
  ```
- **Portal Web (Next.js)**:
  ```bash
  npm run dev:web
  ```

---

## 🧪 Testes Automatizados
Para rodar a suíte de testes de Anti-SSRF e parsers de protocolo:
```bash
npx tsx apps/worker/src/crawler/__tests__/crawler.test.ts
```
