# TASKS — OTServList Platform

## [x] Done
- [x] Definição de Arquitetura Global, Governança Documental e Diretrizes de Engenharia (`PRD.md`, `SDD.md`, `PDD.md`, `ADR-001`, `ADR-002`).
- [x] Setup do Monorepo com npm workspaces (`@otservlist/shared`, `@otservlist/api`, `@otservlist/worker`, `@otservlist/web`).
- [x] Implementação do Schema SQL PostgreSQL 16 com Particionamento Nativo por Range Mensal e agregação horária (`server_metrics_hourly`).
- [x] Implementação do pacote `@otservlist/shared` com DTOs, schemas Zod e tipos do protocolo OTServ.
- [x] Implementação do Worker Engine com BullMQ, pool de sockets TCP 7171, mitigação de SSRF, parser XML/JSON, leitor GeoLite2 e rollups.
- [x] Implementação da API REST Express + TypeScript com JWT, Rate Limiting distribuído no Redis, CRUD de servidores e filtros.
- [x] Implementação do Frontend Next.js 14 App Router, Dark Mode nativo (`next-themes`), Shadcn/ui, filtros, detalhes e checkout PIX.
- [x] Implementação do Módulo de Pagamento PIX dinâmico com webhook idempotente e ativação de Boost no ranking.
- [x] Testes unitários automatizados de Anti-SSRF e parsers com 100% de aprovação.
- [x] Build de produção validado com sucesso em todo o monorepo (`npm run build`).
- [x] Conectar banco de dados e Redis em container Docker local (`docker compose up -d`) para execução em tempo real.
- [x] Subida completa da aplicação no Ubuntu WSL2 com 5 containers ativos (Web, API, Worker, Postgres, Redis).
- [x] Atualização da tela de cadastro de servidores (`/dashboard/servers/new`): lista exaustiva de versões do cliente (Cliente 7.1 a Cliente 15.0 + n/a), checkboxes de suporte Mobile e Web Client, seletor de Categoria e Combobox de País.
- [x] Atualização dos filtros de busca do ranking principal (`/`): busca textual, dropdown de Categoria, dropdown de Versão, dropdown de País, e botões de filtro rápido Mobile e Web Client.
- [x] Vitrine e Ranking de Apoiadores sem exibição de valores monetários: doadores ranqueados com Níveis e Tiers dinâmicos (Diamante, Ouro, Prata, Bronze).
- [x] Criação da migration SQL `03_banners_table.sql` com tabela de banners, métricas de visualização/cliques e sementes demonstrativas.
- [x] Expansão do catálogo de países no `@otservlist/shared` com todos os países mundiais, códigos ISO e mini-bandeiras emoji autênticas.
- [x] Implementação de rotas de Banners no backend (`/api/v1/banners`, `/api/v1/banners/my`, `/api/v1/banners/:id/click`).
- [x] Regra de permissões de Boost: Qualquer usuário pode apoiar servidores com boosts simples (`boost_7d`, `boost_15d`, `boost_30d`), enquanto planos com banner (`banner_30d`) são restritos aos proprietários.
- [x] Sistema de Contas, Sessões e Autenticação com JWT, `AuthProvider` reativo no frontend, persistência de login e `AuthModal` unificado.
- [x] Internacionalização (`LanguageProvider`) com seletor no topo da página suportando 6 idiomas com mini-bandeiras (Português 🇧🇷, English 🇬🇧, Polski 🇵🇱, Español 🇪🇸, Svenska 🇸🇪, Deutsch 🇩🇪).
- [x] Criação da Área de Divulgação de Banners (`/dashboard/banners`), acessível apenas com conta logada, com orientações explícitas de tamanho para Web e Mobile (728x90, 468x60, 300x250, 125x125), formatos permitidos (PNG, JPG, WEBP, GIF animado), peso máximo e formulário com preview.
- [x] Integração da Vitrine de Banners na Home (Leaderboard 728x90 no topo e Retângulo 300x250 lateral/destaque).
- [x] Correção de exceção client-side no Next.js (mapeamento snake_case do Postgres para camelCase no backend e blindagem defensiva no `ServerRow`).
- [x] Subida e validação de todos os containers no Ubuntu WSL2 com rendering 100% íntegro em http://localhost:3000.
- [x] Cadastro de servidores restrito exclusivamente a usuários logados: rota `/dashboard/servers/new` protegida por Portaria de Autenticação (`Lock` e `ShieldCheck`), vínculo obrigatório de propriedade à conta do usuário (`owner_id`) e envio seguro de token JWT Bearer.
- [x] Substituição integral de emojis avulsos da interface por ícones profissionais Lucide React (Smartphone, Monitor, Sparkles, Trophy, Shield, Award, CheckCircle2, Lock, Globe) em filtros, navegação, diretrizes de banners e vitrine de apoiadores.

## [-] Doing
- [-] Validação final de ponta a ponta e entrega ao usuário.

## [ ] To Do
- [ ] Configuração de credenciais do gateway PIX de produção (Mercado Pago / EFI / Asaas).