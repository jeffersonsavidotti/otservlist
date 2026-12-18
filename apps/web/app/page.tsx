'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { ServerDTO } from '@otservlist/shared';
import { ServerFilters } from '@/components/server-filters';
import { ServerRow } from '@/components/server-row';
import { SupportersShowcase } from '@/components/supporters-showcase';
import { BannerShowcase } from '@/components/banner-showcase';
import { PixModal } from '@/components/pix-modal';
import { Flame, Activity, ShieldCheck, Users, Zap } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// Dados iniciais de fallback enquanto o SWR carrega ou se a API ainda estiver subindo
const FALLBACK_SERVERS: ServerDTO[] = [
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'MegaTibia Retro Global',
    slug: 'megatibia-retro-global',
    ipOrHost: 'play.megatibia.com',
    port: 7171,
    clientVersion: '8.60',
    category: 'Tibia',
    countryCode: 'BR',
    countryName: 'Brazil',
    city: 'São Paulo',
    ratesExp: 'stages (100x -> 2x)',
    ratesSkill: '25x',
    ratesMagic: '10x',
    ratesLoot: '3x',
    serverType: 'open_pvp',
    isMobileCompatible: true,
    hasWebClient: true,
    status: 'online',
    currentPlayers: 428,
    maxPlayers: 1000,
    peakPlayers: 650,
    latencyMs: 14.2,
    uptime24h: 100,
    uptime7d: 99.9,
    uptime30d: 99.95,
    scorePoints: 1850.5,
    isSponsored: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    name: 'Canary Real Map 13.x',
    slug: 'canary-real-map-13x',
    ipOrHost: 'login.canaryot.com',
    port: 7171,
    clientVersion: '13.20',
    category: 'Tibia',
    countryCode: 'DE',
    countryName: 'Germany',
    city: 'Frankfurt',
    ratesExp: 'stages (50x -> 1x)',
    ratesSkill: '10x',
    ratesMagic: '5x',
    ratesLoot: '2x',
    serverType: 'retro_pvp',
    isMobileCompatible: false,
    hasWebClient: false,
    status: 'online',
    currentPlayers: 285,
    maxPlayers: 800,
    peakPlayers: 400,
    latencyMs: 135.0,
    uptime24h: 99.5,
    uptime7d: 99.0,
    uptime30d: 98.7,
    scorePoints: 620.0,
    isSponsored: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    name: 'TibiaMobile Oldschool 7.4',
    slug: 'tibiamobile-oldschool-74',
    ipOrHost: 'mobile.tibiapocket.net',
    port: 7171,
    clientVersion: '7.40',
    category: 'Tibia',
    countryCode: 'BR',
    countryName: 'Brazil',
    city: 'Rio de Janeiro',
    ratesExp: '5x',
    ratesSkill: '3x',
    ratesMagic: '2x',
    ratesLoot: '2x',
    serverType: 'optional_pvp',
    isMobileCompatible: true,
    hasWebClient: false,
    status: 'online',
    currentPlayers: 192,
    maxPlayers: 500,
    peakPlayers: 250,
    latencyMs: 19.8,
    uptime24h: 100,
    uptime7d: 99.8,
    uptime30d: 99.2,
    scorePoints: 490.0,
    isSponsored: false,
    createdAt: new Date().toISOString(),
  },
];

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [version, setVersion] = useState('');
  const [category, setCategory] = useState('');
  const [mobile, setMobile] = useState(false);
  const [webClient, setWebClient] = useState(false);
  const [sort, setSort] = useState('score');
  const [page, setPage] = useState(1);

  // Modal PIX
  const [boostServer, setBoostServer] = useState<ServerDTO | null>(null);
  const [isPixOpen, setIsPixOpen] = useState(false);

  // Monta a query URL
  const queryParams = new URLSearchParams();
  if (search) queryParams.set('search', search);
  if (country) queryParams.set('country', country);
  if (version) queryParams.set('version', version);
  if (category) queryParams.set('category', category);
  if (mobile) queryParams.set('mobile', 'true');
  if (webClient) queryParams.set('webClient', 'true');
  if (sort) queryParams.set('sort', sort);
  queryParams.set('page', String(page));

  const { data, mutate, isLoading } = useSWR(`/api/v1/servers?${queryParams.toString()}`, fetcher, {
    revalidateOnFocus: false,
    refreshInterval: 60000,
  });

  const servers: ServerDTO[] = Array.isArray(data?.data) && data.data.length > 0 ? data.data : FALLBACK_SERVERS;

  const handleOpenBoost = (server: ServerDTO) => {
    setBoostServer(server);
    setIsPixOpen(true);
  };

  return (
    <div className="container max-w-6xl px-4 py-8 sm:px-6">
      {/* Hero Section */}
      <div className="relative mb-8 overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-950/40 via-card to-card p-6 sm:p-10 shadow-lg">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center space-x-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
            <Activity className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
            <span>Varredura ativa a cada 90 segundos via TCP 7171</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
            Encontre o OTServ Perfeito com <span className="text-blue-500">Zero Lag</span>
          </h1>

          <p className="text-sm text-muted-foreground sm:text-base">
            Agregador e monitor em tempo real com métricas verificadas de ping, jogadores reais e suporte a clientes mobile.
          </p>

          <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium text-muted-foreground">
            <div className="flex items-center space-x-1.5">
              <Users className="h-4 w-4 text-blue-500" />
              <span>+900 Jogadores Rastreados</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Anti-Spoofing & Validação Socket</span>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <ServerFilters
        search={search}
        onSearchChange={setSearch}
        country={country}
        onCountryChange={setCountry}
        version={version}
        onVersionChange={setVersion}
        category={category}
        onCategoryChange={setCategory}
        mobile={mobile}
        onMobileToggle={() => setMobile(!mobile)}
        webClient={webClient}
        onWebClientToggle={() => setWebClient(!webClient)}
        sort={sort}
        onSortChange={setSort}
      />

      {/* Banner Publicitário Leaderboard (728x90) */}
      <BannerShowcase type="leaderboard_728x90" />

      {/* Lista de Ranking */}
      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center space-x-2">
            <Flame className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Ranking de Servidores Ativos
            </h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Exibindo <strong>{servers.length}</strong> servidores
          </span>
        </div>

        {servers.map((server, idx) => (
          <ServerRow
            key={server.id}
            server={server}
            rank={idx + 1}
            onBoostClick={handleOpenBoost}
          />
        ))}
      </div>

      {/* Seção com Banner 300x250 e Vitrine de Apoiadores por Níveis */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="lg:col-span-3">
          <SupportersShowcase />
        </div>
        <div className="lg:col-span-1 pt-6">
          <BannerShowcase type="rectangle_300x250" />
        </div>
      </div>

      {/* Modal de Pagamento PIX */}
      <PixModal
        server={boostServer}
        isOpen={isPixOpen}
        onClose={() => setIsPixOpen(false)}
        onSuccess={() => mutate()}
      />
    </div>
  );
}
