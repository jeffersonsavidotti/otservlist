'use client';

import React from 'react';
import Link from 'next/link';
import { ServerDTO, COUNTRY_OPTIONS } from '@otservlist/shared';
import { Crown, Smartphone, Zap, ExternalLink, Shield, Globe } from 'lucide-react';
import { formatLatency } from '@/lib/utils';

interface ServerRowProps {
  server: ServerDTO;
  rank: number;
  onBoostClick: (server: ServerDTO) => void;
}

// Mapeador de bandeiras ISO utilizando catálogo completo com fallback para ícone Globe
function renderCountryFlag(code?: string) {
  if (!code) return <Globe className="h-4 w-4 text-muted-foreground" />;
  const found = COUNTRY_OPTIONS.find((c) => c.code.toUpperCase() === code.toUpperCase());
  return found ? <span>{found.flag}</span> : <Globe className="h-4 w-4 text-muted-foreground" />;
}

export function ServerRow({ server, rank, onBoostClick }: ServerRowProps) {
  // Extração segura de propriedades com suporte duplo (camelCase e snake_case) e fallbacks
  const s = server as any;
  const isSponsored = Boolean(server.isSponsored ?? s.is_sponsored);
  const clientVersion = String(server.clientVersion || s.client_version || 'n/a');
  const countryCode = server.countryCode || s.country_code || 'BR';
  const countryName = server.countryName || s.country_name || '';
  const ratesExp = server.ratesExp || s.rates_exp || '-';
  const rawServerType = server.serverType || s.server_type || 'open_pvp';
  const serverType = typeof rawServerType === 'string' ? rawServerType.replace(/_/g, ' ') : String(rawServerType);
  const ipOrHost = server.ipOrHost || s.ip_or_host || '';
  const port = server.port || s.port || 7171;
  const currentPlayers = server.currentPlayers ?? s.current_players ?? 0;
  const maxPlayers = server.maxPlayers ?? s.max_players ?? 1000;
  const latencyMs = server.latencyMs ?? s.latency_ms ?? 0;
  const uptime30d = Number(server.uptime30d ?? s.uptime_30d ?? 100);
  const isMobileCompatible = Boolean(server.isMobileCompatible ?? s.is_mobile_compatible);
  const hasWebClient = Boolean(server.hasWebClient ?? s.has_web_client);
  const category = server.category || s.category;
  const status = server.status || s.status || 'online';

  const latencyInfo = formatLatency(latencyMs);

  const displayVersion = clientVersion.startsWith('Cliente ')
    ? clientVersion
    : (clientVersion === 'n/a' ? 'n/a' : `v${clientVersion}`);

  return (
    <div
      className={`group relative flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border p-4 transition-all hover:border-blue-500/50 hover:shadow-md ${
        isSponsored
          ? 'border-amber-500/40 bg-gradient-to-r from-amber-500/5 via-card to-card dark:from-amber-500/10'
          : 'border-border bg-card'
      }`}
    >
      {/* Lado Esquerdo: Posição, Info do Servidor e Badges */}
      <div className="flex items-start md:items-center space-x-3.5 flex-1 min-w-0">
        {/* Posição no Ranking */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold text-foreground">
          {isSponsored ? (
            <Crown className="h-5 w-5 text-amber-500 fill-amber-500/20" />
          ) : rank === 1 ? (
            <span className="text-amber-500">1º</span>
          ) : rank === 2 ? (
            <span className="text-slate-400">2º</span>
          ) : rank === 3 ? (
            <span className="text-amber-700">3º</span>
          ) : (
            <span>{rank}º</span>
          )}
        </div>

        {/* Informações Principais */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base" title={countryName}>
              {renderCountryFlag(countryCode)}
            </span>
            <Link
              href={`/servers/${server.slug}`}
              className="text-base font-bold text-foreground hover:text-blue-500 truncate transition-colors"
            >
              {server.name}
            </Link>

            {isSponsored && (
              <span className="inline-flex items-center space-x-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-500 uppercase tracking-wide border border-amber-500/30">
                <Crown className="h-3 w-3 mr-0.5" /> Destaque
              </span>
            )}

            {category && category !== 'Tibia' && (
              <span className="inline-flex items-center rounded-md bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-bold text-purple-400 border border-purple-500/20">
                {category}
              </span>
            )}

            {isMobileCompatible && (
              <span className="inline-flex items-center space-x-0.5 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-500 border border-emerald-500/20">
                <Smartphone className="h-3 w-3" />
                <span>Mobile</span>
              </span>
            )}

            {hasWebClient && (
              <span className="inline-flex items-center space-x-0.5 rounded-md bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-blue-400 border border-blue-500/20">
                <Globe className="h-3 w-3" />
                <span>Web</span>
              </span>
            )}

            <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-mono font-medium text-muted-foreground">
              {displayVersion}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="font-mono">{ipOrHost}:{port}</span>
            <span>•</span>
            <span>Rates: <strong className="text-foreground">{ratesExp}</strong></span>
            <span>•</span>
            <span className="capitalize">{serverType}</span>
          </div>
        </div>
      </div>

      {/* Lado Central / Direito: Status, Players, Latência e Ações */}
      <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-border/50">
        {/* Status e Jogadores Online */}
        <div className="flex items-center space-x-4 text-left md:text-right">
          <div>
            <div className="flex items-center md:justify-end space-x-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="text-sm font-bold text-foreground font-mono">
                {currentPlayers}
                <span className="text-xs font-normal text-muted-foreground">/{maxPlayers}</span>
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">jogadores online</div>
          </div>

          {/* Latência / Ping */}
          <div className="hidden sm:block">
            <div className={`text-xs font-mono font-bold ${latencyInfo.color}`}>{latencyInfo.text}</div>
            <div className="text-[11px] text-muted-foreground">ping</div>
          </div>

          {/* Uptime */}
          <div className="hidden lg:block">
            <div className="text-xs font-mono font-bold text-foreground">
              {uptime30d.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted-foreground">uptime (30d)</div>
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onBoostClick(server)}
            className="inline-flex items-center space-x-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-500 transition hover:bg-amber-500 hover:text-white"
            title="Promover Servidor com PIX"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Boost</span>
          </button>

          <Link
            href={`/servers/${server.slug}`}
            className="inline-flex items-center space-x-1 rounded-lg bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground transition hover:bg-accent"
          >
            <span>Ver Detalhes</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
