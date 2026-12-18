# ADR-001: Arquitetura de Varredura TCP, Mitigação de SSRF e Ranking Híbrido

## Status
**Aceito** (2026-10-08)

## Contexto
O portal OTServList precisa monitorar continuamente centenas ou milhares de servidores Open Tibia pela Internet. O protocolo de status do OTServ utiliza conexões de socket TCP diretas na porta 7171, respondendo com payloads binários empacotados em XML ou JSON.

Desafios críticos identificados:
1. **Risco Crítico de SSRF (Server-Side Request Forgery)**: Permitir que usuários cadastrem IPs ou domínios arbitrários pode expor a infraestrutura interna da plataforma (como Redis, PostgreSQL, instâncias AWS metadata `169.254.169.254` ou serviços da rede local).
2. **Concorrência e Bloqueio de I/O**: Fazer chamadas síncronas de rede para centenas de servidores causa saturação de threads e conexões zumbi.
3. **Manipulação de Ranking (Spoofing)**: Donos de servidores podem fraudar a contagem de players ou tentar ataques de DDoS no crawler.
4. **Volume Massivo de Dados de Telemetria**: Salvar métricas a cada 60s para 1.000 servidores gera $\approx 1.440.000$ linhas/dia de telemetria bruta.

## Decisões Tomadas

### 1. Prevenção Rígida de SSRF no Nível do Socket
- Não confiar no DNS nativo do sistema operacional no momento do `connect`.
- Realizar a resolução de DNS com validação prévia de IP antes de instanciar o `net.Socket`.
- Rejeitar qualquer IP pertencente às faixas:
  - Loopback (`127.0.0.0/8`, `::1`)
  - Redes Privadas RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
  - Link-Local (`169.254.0.0/16`)
  - Carrier-Grade NAT (`100.64.0.0/10`)
  - Multicast / Reservados (`224.0.0.0/4`, `240.0.0.0/4`)
- Restringir portas permitidas estritamente a 7171 e 7172.

### 2. Motor de Varredura Baseado em BullMQ & Sockets Não-Bloqueantes
- Utilização de `net.Socket` com timeout estrito de 4.000ms.
- Jobs de varredura distribuídos via BullMQ com pool de workers concorrentes (ex: 50 workers assíncronos por nó).
- Payload binário padronizado: `Buffer.from([0xFF, 0xFF, 0x01])` seguido do payload de string de status (`info` ou `status`).
- Parser resiliente que aceita tanto XML (usando `fast-xml-parser`) quanto JSON com fallbacks.

### 3. Modelo de Particionamento de Banco de Dados e Rollup
- Tabela `server_metrics` particionada mensalmente por `RANGE (recorded_at)`.
- Worker cronjob para rollup horário/diário (`server_metrics_hourly`), mantendo a tabela bruta com política de retenção (ex: 30 dias) e consolidando agregações permanentes para consulta gráfica de longo prazo.

### 4. Fórmula Híbrida de Ranking com Decaimento de Patrocínio
- O ranking combina métricas objetivas (jogadores online verificados, uptime histórico de 30 dias e latência média) com pontos de patrocínio adquiridos via PIX.
- Os pontos de patrocínio possuem um decaimento diário progressivo para incentivar renovação e evitar que servidores abandonados fiquem eternamente no topo.

## Consequências
- **Positivas**:
  - Elimina riscos de exploração da rede interna da nuvem (SSRF zero).
  - Garante alta performance no crawling sem degradação do banco de dados relacional.
  - Oferece transparência e combate spoofing no ranking.
- **Compromissos**:
  - Requer manutenção periódica de partições SQL (automatizável com rotinas de trigger/pg_partman ou script do worker).
  - Domínios com múltiplos registros A ou DNS dinâmico requerem re-resolução a cada probe.
