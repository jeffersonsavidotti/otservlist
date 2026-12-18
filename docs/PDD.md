# PDD — Project / Product Delivery Definition: OTServList

## 1. Estratégia de Deploy e Ambientes

A plataforma opera em três ambientes padronizados:

| Ambiente | Host / Domínio | Finalidade | Estratégia de Deploy |
|---|---|---|---|
| **Development (Dev)** | `localhost:3000` (Web) / `localhost:4000` (API) | Desenvolvimento de features e testes unitários locais. | `docker compose up -d` com hot-reload. |
| **Staging / Homolog** | `staging.otservlist.net` | Validação de integração, testes com OTServs reais de teste e sandbox PIX. | Push para branch `develop` via GitHub Actions CI/CD. |
| **Production (Prod)** | `otservlist.net` | Produção de alta disponibilidade com CDN Cloudflare. | Push para branch `main` com approval gate e migration control. |

---

## 2. Dependências de Ambiente

### 2.1. Backend & Workers
- **Node.js**: v20.x LTS (Alpine nas imagens Docker)
- **PostgreSQL**: v16.x (com extensões `uuid-ossp`, `pg_trgm`, `btree_gin`)
- **Redis**: v7.2.x (in-memory com AOF persistence configurada)
- **MaxMind GeoLite2 City**: arquivo `GeoLite2-City.mmdb` sincronizado semanalmente via cronjob.
- **Portas de Rede Liberadas**: Egress TCP 7171 e 7172 para os workers de varredura.

### 2.2. Frontend
- **Next.js**: v14.2+ (App Router, Node.js 20 runtime)
- **Tailwind CSS**: v3.4+ com plugins de tipografia e animação
- **Shadcn/ui & Radix UI**: Componentes semânticos e acessíveis

### 2.3. Gateways & Terceiros
- **Provedor PIX**: Mercado Pago (SDK v2) / EFI Bank / Asaas (Webhooks HTTPS com validação HMAC).
- **Cloudflare**: Domínio configurado com proxy ativo, SSL Full (Strict) e regras de rate limiting de borda.

---

## 3. Marcos de Release (Milestones)

1. **M1 — Fundação & Ingestão (Semana 1-2)**:
   - Banco de dados inicializado com DDL particionado.
   - Core do crawler TCP 7171 com proteção anti-SSRF operacional.
   - Teste de varredura em 50 servidores reais simultâneos com BullMQ.
2. **M2 — API REST & Dashboard Base (Semana 3-4)**:
   - CRUD de servidores, autenticação JWT com cookies seguros.
   - Cálculo de métricas e ranking básico.
   - Painel web inicial em Next.js para busca e listagem pública.
3. **M3 — Experiência do Usuário & Histórico de Métricas (Semana 5)**:
   - Gráficos históricos de métricas com Recharts / SWR.
   - Painel do proprietário do servidor para gerenciar dados e estatísticas.
   - Tema escuro e suporte a mobile concluídos.
4. **M4 — Monetização PIX & Go-to-Production (Semana 6)**:
   - Fluxo PIX completo com checkout modal, QR Code em tempo real e webhook.
   - Vitrines de patrocinadores e regras de priorização de ranking ativas.
   - Hardening de segurança, Docker multi-stage e pipeline CI/CD finalizado.
