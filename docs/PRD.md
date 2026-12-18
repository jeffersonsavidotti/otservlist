# PRD — Product Requirements Document: OTServList

## 1. Visão Geral do Produto
O **OTServList** é uma plataforma moderna, de alta disponibilidade e em tempo real para agregação, monitoramento de conectividade, ranking e descoberta de servidores privados Open Tibia (OTServ). A plataforma oferece aos jogadores uma interface fluida, rápida e responsiva para encontrar servidores ativos, e aos proprietários de servidores (admins) ferramentas de visibilidade, métricas históricas de performance e opções de monetização/destaque via PIX.

---

## 2. Personas do Sistema
1. **Jogador / Visitante (Player)**:
   - Busca servidores por versão (ex.: 7.4, 8.6, 13.x), tipo de experiência (low-rate, high-rate, PvP, Non-PvP, Retro), região (servidores brasileiros) e suporte a clientes móveis.
   - Deseja visualizar estabilidade (uptime), jogadores online reais em tempo real e latência média sem dados enganosos.
2. **Proprietário de Servidor (Server Owner)**:
   - Cadastra seu servidor informando host/IP, porta de status (7171), porta de jogo e metadados.
   - Acompanha gráficos de histórico de players online e latência.
   - Promove seu servidor adquirindo "Boosts" ou "Pontos de Patrocínio" através de pagamentos via PIX com aprovação e ativação instantâneas.
3. **Administrador da Plataforma (Platform Admin)**:
   - Modera servidores suspeitos, spammers ou com dados manipulados.
   - Visualiza métricas gerais da plataforma (total de servidores rastreados, receita de boosts, saúde dos workers).

---

## 3. Requisitos Funcionais (RF)

| ID | Requisito Funcional | Prioridade |
|---|---|---|
| **RF01** | **Varredura TCP 7171**: Monitorar a cada 60–120s o status de cada servidor via protocolo binário OTServ. | Must Have |
| **RF02** | **Parsing Híbrido**: Decodificar respostas de status tanto em formato XML padrão quanto JSON moderno. | Must Have |
| **RF03** | **Geolocalização Local**: Identificar país, cidade e código ISO da localização do servidor via MaxMind GeoLite2 sem chamadas de API externas. | Must Have |
| **RF04** | **Listagem & Filtros Dinâmicos**: Filtrar por Top Pontos, Destaques Patrocinados, Favoritos locais, Brasileiros (BR), Versão e Mobile. | Must Have |
| **RF05** | **Busca em Tempo Real**: Buscar por nome, IP, descrição com feedback instantâneo e suporte a acentuação. | Must Have |
| **RF06** | **Cálculo de Uptime e Latência**: Calcular uptime percentual acumulado em janelas de 24h, 7d e 30d e latência média ponderada (EMA). | Must Have |
| **RF07** | **Histórico de Métricas**: Disponibilizar dados agregados (players online e latência) para plotagem de gráficos na página do servidor. | Should Have |
| **RF08** | **Autenticação de Usuários**: Login, cadastro e recuperação de senha com tokens seguros e cookies HTTP-only. | Must Have |
| **RF09** | **Painel Self-Service do Admin de Servidor**: Interface para cadastro, edição e teste instantâneo de conectividade do servidor. | Must Have |
| **RF10** | **Monetização via PIX Dinâmico**: Geração de cobrança PIX (QR Code + Copia e Cola) via gateway integrado com confirmação por webhook. | Must Have |
| **RF11** | **Sistema de Boost e Ranking**: Atribuição de pontuação adicional proporcional ao valor do patrocínio, refletindo instantaneamente no ranking. | Must Have |
| **RF12** | **Vitrines de Patrocinadores**: Exibição destacada de "Maiores do Mês", "Últimos Donates" e banners patrocinados. | Should Have |
| **RF13** | **Favoritos do Usuário**: Marcação de servidores favoritos salvos em LocalStorage (visitante) e sincronizados quando autenticado. | Should Have |

---

## 4. Requisitos Não Funcionais (RNF)

| ID | Requisito Não Funcional | Métrica / Critério |
|---|---|---|
| **RNF01** | **Segurança Anti-SSRF**: Bloqueio total de conexões para IPs privados (RFC 1918), loopback (127.0.0.0/8), link-local e AWS/Cloud metadata. | Zero conexões internas permitidas. |
| **RNF02** | **Latência de Leitura da API**: Endpoints de listagem e busca devem responder em $< 50\text{ms}$ para 95% das requisições via cache Redis. | P95 $< 50\text{ms}$. |
| **RNF03** | **Escalabilidade do Crawler**: Suportar até 2.000 servidores monitorados com ciclo de varredura $< 90\text{s}$ distribuídos em workers BullMQ. | Concorrência controlada e sem saturação de descritores de arquivo. |
| **RNF04** | **Disponibilidade & Resiliência**: Falha transitória de um servidor não deve causar timeouts na fila; timeout estrito de socket TCP de 3 a 5 segundos. | Timeout $\le 4\text{s}$ por probe. |
| **RNF05** | **UI/UX Premium**: Dark mode nativo de alto contraste, animações sutis, design responsivo para desktop e mobile com Shadcn/ui. | Totalmente adaptado para Mobile. |
| **RNF06** | **Idempotência Financeira**: Nenhuma transação PIX deve ser creditada mais de uma vez em caso de retry do webhook. | Unique constraint no payment_id do gateway. |
