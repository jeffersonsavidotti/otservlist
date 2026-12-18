-- Seed Inicial para Desenvolvimento e Testes

-- Senha padrão para testes: 'admin123' (hash bcrypt para teste)
INSERT INTO users (id, email, password_hash, role, name)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'admin@otservlist.net', '$2a$10$wK1mJq0Yg5p0sWq5A2m5x.p3B1IvhF5C.k0hI/vT2lS4JkG5mZ.re', 'admin', 'Administrador Global'),
  ('22222222-2222-2222-2222-222222222222', 'owner@megatibia.com', '$2a$10$wK1mJq0Yg5p0sWq5A2m5x.p3B1IvhF5C.k0hI/vT2lS4JkG5mZ.re', 'server_owner', 'MegaTibia Staff')
ON CONFLICT (email) DO NOTHING;

-- Servidores Exemplo
INSERT INTO servers (
    id, owner_id, name, slug, ip_or_host, resolved_ip, port, client_version,
    country_code, country_name, city, website_url, description, rates_exp,
    server_type, is_mobile_compatible, status, current_players, max_players,
    latency_ms, uptime_30d, score_points, is_sponsored
) VALUES
(
    '33333333-3333-3333-3333-333333333333',
    '22222222-2222-2222-2222-222222222222',
    'MegaTibia Retro Global',
    'megatibia-retro-global',
    'play.megatibia.com',
    '177.54.144.10',
    7171,
    '8.60',
    'BR',
    'Brazil',
    'São Paulo',
    'https://megatibia.com',
    'Servidor 8.60 global clássico, war diária, sem lag no Brasil.',
    'stages (100x -> 2x)',
    'open_pvp',
    true,
    'online',
    428,
    1000,
    14.2,
    99.95,
    1850.50,
    true
),
(
    '44444444-4444-4444-4444-444444444444',
    '22222222-2222-2222-2222-222222222222',
    'Canary Real Map 13.x',
    'canary-real-map-13x',
    'login.canaryot.com',
    '185.242.115.5',
    7171,
    '13.20',
    'DE',
    'Germany',
    'Frankfurt',
    'https://canaryot.com',
    'Servidor atualizado na versão 13 com Soul War, Timira e Primal Ordeal.',
    'stages (50x -> 1x)',
    'retro_pvp',
    false,
    'online',
    285,
    800,
    135.0,
    98.70,
    620.00,
    false
),
(
    '55555555-5555-5555-5555-555555555555',
    '22222222-2222-2222-2222-222222222222',
    'TibiaMobile Oldschool 7.4',
    'tibiamobile-oldschool-74',
    'mobile.tibiapocket.net',
    '177.54.144.22',
    7171,
    '7.40',
    'BR',
    'Brazil',
    'Rio de Janeiro',
    'https://tibiapocket.net',
    'Cliente mobile nativo para Android e iOS, mecânicas do 7.4.',
    '5x',
    'optional_pvp',
    true,
    'online',
    192,
    500,
    19.8,
    99.20,
    490.00,
    false
)
ON CONFLICT (slug) DO NOTHING;
