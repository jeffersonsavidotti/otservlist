'use client';

import React from 'react';
import useSWR from 'swr';
import { Crown, Heart, Clock, Sparkles, Trophy, Shield, Award, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface SupporterItem {
  rank: number;
  server_name: string;
  server_slug: string;
  country_code: string;
  tier: string;
  tierBadge: string;
  tierColor: string;
}

const FALLBACK_TOP_SUPPORTERS: SupporterItem[] = [
  {
    rank: 1,
    server_name: 'MegaTibia Retro Global',
    server_slug: 'megatibia-retro-global',
    country_code: 'BR',
    tier: 'Diamante',
    tierBadge: 'Apoiador Mítico',
    tierColor: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/30',
  },
  {
    rank: 2,
    server_name: 'Canary Real Map 13.x',
    server_slug: 'canary-real-map-13x',
    country_code: 'DE',
    tier: 'Ouro',
    tierBadge: 'Apoiador Ouro',
    tierColor: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  },
  {
    rank: 3,
    server_name: 'TibiaMobile Oldschool 7.4',
    server_slug: 'tibiamobile-oldschool-74',
    country_code: 'BR',
    tier: 'Ouro',
    tierBadge: 'Apoiador Ouro',
    tierColor: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  },
];

const FALLBACK_RECENT = [
  { id: '1', server_name: 'MegaTibia Retro Global', server_slug: 'megatibia-retro-global', tierBadge: 'Apoiador Ativo' },
  { id: '2', server_name: 'Canary Real Map 13.x', server_slug: 'canary-real-map-13x', tierBadge: 'Apoiador Ativo' },
];

export function SupportersShowcase() {
  const { data } = useSWR('/api/v1/payments/supporters', fetcher, {
    revalidateOnFocus: false,
    refreshInterval: 60000,
  });

  const topSupporters: SupporterItem[] =
    data?.data?.topSupportersMonth && data.data.topSupportersMonth.length > 0
      ? data.data.topSupportersMonth
      : FALLBACK_TOP_SUPPORTERS;

  const recentSupporters =
    data?.data?.recentDonations && data.data.recentDonations.length > 0
      ? data.data.recentDonations
      : FALLBACK_RECENT;

  return (
    <div id="patrocinadores" className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
      {/* Ranking dos Doadores com Níveis (Sem valores em dinheiro) */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2 text-amber-500">
            <Trophy className="h-5 w-5 fill-amber-500/20" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Ranking dos Apoiadores do Mês
            </h3>
          </div>
          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide bg-muted px-2 py-0.5 rounded">
            Níveis & Tiers
          </span>
        </div>

        <div className="space-y-2.5">
          {topSupporters.map((item) => (
            <div
              key={item.rank}
              className={`flex items-center justify-between rounded-lg border p-2.5 text-xs transition-all ${
                item.rank === 1
                  ? 'border-cyan-500/40 bg-cyan-500/5 dark:bg-cyan-500/10'
                  : item.rank <= 3
                  ? 'border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10'
                  : 'border-border/60 bg-background/50'
              }`}
            >
              {/* Posição e Nome */}
              <div className="flex items-center space-x-2.5 min-w-0">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-bold text-xs ${
                    item.rank === 1
                      ? 'bg-cyan-400/20 text-cyan-400'
                      : item.rank === 2
                      ? 'bg-amber-400/20 text-amber-400'
                      : item.rank === 3
                      ? 'bg-amber-600/20 text-amber-600'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {item.rank}º
                </span>
                <Link
                  href={`/servers/${item.server_slug}`}
                  className="font-bold text-foreground hover:text-blue-500 truncate transition-colors"
                >
                  {item.server_name}
                </Link>
              </div>

              {/* Nível do Apoiador com Ícone Profissional */}
              <span
                className={`inline-flex shrink-0 items-center space-x-1 rounded-md px-2 py-0.5 text-[11px] font-bold border ${item.tierColor}`}
              >
                {item.rank === 1 ? (
                  <Sparkles className="h-3 w-3 text-cyan-400" />
                ) : item.rank <= 3 ? (
                  <Trophy className="h-3 w-3 text-amber-400" />
                ) : item.rank <= 5 ? (
                  <Shield className="h-3 w-3 text-slate-300" />
                ) : (
                  <Award className="h-3 w-3 text-amber-700" />
                )}
                <span>{item.tierBadge}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Feed dos Últimos Apoios Recebidos */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2 text-rose-500">
            <Heart className="h-5 w-5 fill-rose-500/20" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Últimos Apoios Recebidos
            </h3>
          </div>
          <span className="text-[10px] text-muted-foreground flex items-center space-x-1">
            <Sparkles className="h-3 w-3 text-amber-400" />
            <span>Tempo Real</span>
          </span>
        </div>

        <div className="space-y-2.5">
          {recentSupporters.slice(0, 4).map((item: any, idx: number) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-lg bg-background/50 border border-border/60 p-2.5 text-xs"
            >
              <div className="flex items-center space-x-2 min-w-0">
                <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <Link
                  href={`/servers/${item.server_slug || ''}`}
                  className="font-semibold text-foreground hover:text-blue-500 truncate"
                >
                  {item.server_name}
                </Link>
              </div>

              <span className="inline-flex items-center space-x-1 rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 font-semibold text-blue-400 text-[11px] shrink-0">
                <CheckCircle2 className="h-3 w-3 text-blue-400" />
                <span>{item.tierBadge || 'Apoiador Ativo'}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
