# ADR-002: Sistema de Banners, Gestão de Sessões, i18n e Regras de Permissão de Boosts

## Status
Aprovado / Em Implementação

## Contexto
A partir da análise do portal original OTServList e dos novos requisitos de negócio:
1. É necessária uma barra superior de seleção de idiomas da página com bandeiras de países (`Inglês`, `Polonês`, `Português`, `Espanhol`, `Sueco`, `Alemão`).
2. O sistema de publicidade com banners exige uma área restrita e logada (`/dashboard/banners`) contendo orientações estritas de dimensões para Web e Mobile (728x90, 468x60, 300x250, 125x125), formatos permitidos (PNG, JPG, WEBP, GIF animado) e limitação de peso em KB.
3. Banners requerem aprovação e vínculo a servidores cadastrados.
4. O sistema de contas/sessões deve fornecer autenticação via JWT, persistência de sessão e feedback visual na barra de navegação (ex.: "Logado como: Nome").
5. Regra de Negócio de Boosts:
   - **Qualquer usuário logado** (mesmo sem ter servidores publicados) pode impulsionar um servidor com boosts de ranking (`boost_7d`, `boost_15d`, `boost_30d`), agindo como apoiador da comunidade.
   - **Apenas o proprietário** do servidor pode adquirir planos que envolvam exibição de banners publicitários (`banner_30d`).
6. O catálogo de países deve cobrir todos os países possíveis internacionalmente, exibindo a respectiva mini bandeira e código ISO em todos os filtros e formulários.

## Decisão de Arquitetura

### 1. Modelo de Banners (`banners`)
Tabela no PostgreSQL contendo:
- `id UUID`, `user_id UUID`, `server_id UUID NULL`
- `title VARCHAR`, `landing_url VARCHAR`, `image_url TEXT`
- `banner_type VARCHAR` (`rectangle_300x250`, `leaderboard_728x90`, `header_468x60`, `square_125x125`)
- `status VARCHAR` (`verified`, `pending`, `rejected`)
- `clicks_count INTEGER`, `views_count INTEGER`
- `expires_at TIMESTAMPTZ`

### 2. Autenticação e Sessão
- Frontend: `AuthContext` provê estado reativo de usuário (`user`, `token`, `login`, `register`, `logout`). Token armazenado em `localStorage` para persistência entre sessões e recarregamento automático via `/api/v1/auth/me`.
- `AuthModal`: Interface unificada modal para login e registro ágil em qualquer ponto da aplicação (navbar, ao clicar em divulgar ou doar).

### 3. Matriz de Permissões para Pagamentos e Boosts
- No backend (`POST /api/v1/payments/pix`):
  - Se o plano contiver banner (`banner_30d`), valida obrigatoriamente se `server.owner_id === req.user.id`.
  - Se for boost sem banner (`boost_7d`, `boost_15d`, `boost_30d`), permite que qualquer usuário autenticado gere o PIX e credite os pontos para o servidor selecionado.

### 4. Internacionalização (i18n)
- `LanguageContext`: Gerenciador de idioma ativo (`pt`, `en`, `pl`, `es`, `se`, `de`) com dicionário de termos das principais seções da interface e seletor com bandeiras estilizadas no topo.

### 5. Catálogo Global de Países
- Estrutura extensiva de mais de 70 países com código ISO de 2 letras, nome oficial e bandeira emoji representativa para visualização em alta fidelidade sem peso excessivo de assets externos.
