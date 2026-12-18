# Memory Keeper — OTServList Platform

## 1. Contexto do Projeto
- **Nome**: OTServList (Agregador & Monitor de Servidores Open Tibia em Tempo Real)
- **Objetivo**: Plataforma resiliente e de alta performance para monitoramento contínuo (TCP 7171), agregação, geolocalização e monetização (PIX/Boosts) de servidores de Open Tibia.
- **Status Atual**: Implementação completa de ponta a ponta finalizada com sucesso. Todos os módulos (`@otservlist/shared`, `@otservlist/worker`, `@otservlist/api`, `@otservlist/web`) compilam e constroem com código de saída 0. Testes unitários de Anti-SSRF e parsers validados com 100% de sucesso.
- **Stack Tecnológico Consolidado**:
  - Frontend: Next.js 14 (App Router), Tailwind CSS, Shadcn/ui, SWR, next-themes.
  - Backend: Node.js, Express, TypeScript.
  - Banco de Dados: PostgreSQL 16 (Particionamento nativo mensal por `RANGE` em `server_metrics` + Rollup horário em `server_metrics_hourly`).
  - Filas & Workers: BullMQ + Redis 7.
  - Geolocalização: MaxMind GeoLite2 (.mmdb local com fallback).
  - Pagamentos: PIX Dinâmico com QR Code EMV, Copia e Cola, webhook idempotente e ativação de Boosts.
  - Infra/DevOps: Docker Compose com healthchecks, scripts de seed e migrations SQL.

## 2. Decisões Arquiteturais Persistentes
1. **Segurança de Varredura (SSRF)**: Nenhuma conexão de crawler ou cadastro pode atingir IPs privados (RFC 1918), loopback (127.0.0.0/8), link-local (169.254.0.0/16) ou faixas multicast/reservadas. A resolução DNS ocorre antes da conexão, e o IP resolvido é validado rigorosamente antes de abrir o socket TCP.
2. **Protocolo OTServ**: Envio do pacote binário de handshake `0xFF 0xFF 0x01` com string de payload de status. Suporte a decodificação dupla: XML clássico (`<tsqp>`) e JSON moderno.
3. **Escalabilidade de Métricas**: `server_metrics` utilizará particionamento nativo por intervalo (RANGE particionado mensalmente) com rotina de rollups automáticos de métricas em tabelas agregadas horárias/diárias para viabilizar consultas em dashboards sem lentidão.
4. **Ranking Determinístico e Híbrido**: O score é calculado combinando jogadores online ativos, estabilidade de uptime (janela de 7 a 30 dias) e multiplicadores de boosts patrocinados adquiridos via PIX.
5. **Arquitetura de Filas**: Separação clara entre fila de ping recorrente (`server-crawler-queue`), fila de validação pontual (`server-verify-queue`) e fila de eventos financeiros/notificações (`payments-queue`).
6. **Privacidade Financeira e Tiers de Apoiadores**: Nenhuma quantia em dinheiro (R$, centavos ou quantias doadas) é exposta ao público. A vitrine e rankings de apoiadores operam estritamente por posições e Níveis (Tiers): Diamante Mítico (Top 1), Ouro (Top 2-3), Prata (Top 4-5) e Bronze (Ativos/Recentes).
7. **Taxonomia e Plataformas**: Suporte abrangente a categorias (`Tibia`, `Dragonball`, `Pokemon`, `Naruto`, `Other`), histórico exaustivo de clientes Open Tibia (7.1 até 15.0) e compatibilidade explícita de plataformas (Mobile e Web Client).
8. **Normalização de Dados e Mapeamento de Entidades**: A camada de persistência PostgreSQL armazena campos em `snake_case` e a API REST mapeia explicitamente todos os retornos para `camelCase` alinhado ao contrato do pacote compartilhado `ServerDTO`. Paralelamente, os componentes React (`ServerRow` e páginas de detalhes) utilizam extração defensiva com fallbacks para propriedades duplas, eliminando qualquer risco de exceção runtime durante a hidratação ou renderização no Next.js.
9. **Governança de Autenticação e Vínculo de Servidores**: O cadastro de servidores (`/dashboard/servers/new`) é estritamente restrito a contas autenticadas com sessão ativa. O formulário associa o `owner_id` via token JWT, apresentando o selo de proprietário verificado. Toda a iconografia da interface foi padronizada com ícones vetoriais SVG Lucide React (`Smartphone`, `Monitor`, `Sparkles`, `Trophy`, `Shield`, `Award`, `CheckCircle2`, `Lock`, `ShieldCheck`), eliminando emojis soltos em elementos de UI e garantindo consistência visual de alta qualidade.

