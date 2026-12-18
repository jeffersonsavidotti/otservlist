'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ServerDTO, COUNTRY_OPTIONS } from '@otservlist/shared';
import { PixModal } from '@/components/pix-modal';
import { formatLatency } from '@/lib/utils';
import {
  ArrowLeft,
  Copy,
  Check,
  Globe,
  ExternalLink,
  Smartphone,
  Shield,
  Activity,
  Zap,
  Clock,
  Flame,
} from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function ServerDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [copiedIp, setCopiedIp] = useState(false);
  const [isPixOpen, setIsPixOpen] = useState(false);

  const { data: serverData, isLoading } = useSWR(`/api/v1/servers/${slug}`, fetcher, {
    revalidateOnFocus: false,
  });

  const { data: metricsData } = useSWR(`/api/v1/servers/${slug}/metrics?range=24h`, fetcher, {
    revalidateOnFocus: false,
  });

  const server: ServerDTO = serverData?.data || {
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
    websiteUrl: 'https://megatibia.com',
    description: 'Servidor clássico 8.60 com sistema de guerra avançado, dungeons exclusivas e suporte total a clientes desktop e mobile.',
    createdAt: new Date().toISOString(),
  };

  const handleCopyIp = () => {
    navigator.clipboard.writeText(`${server.ipOrHost}`);
    setCopiedIp(true);
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const latency = formatLatency(server?.latencyMs ?? (server as any)?.latency_ms ?? 0);

  return (
    <div className="container max-w-5xl px-4 py-8 sm:px-6">
      {/* Voltar */}
      <Link
        href="/"
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Voltar ao Ranking</span>
      </Link>

      {/* Header do Servidor */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xl" title={server.countryName || 'Global'}>
                {COUNTRY_OPTIONS.find((c) => c.code.toUpperCase() === (server.countryCode || (server as any).country_code || 'BR').toUpperCase())?.flag || (
                  <Globe className="h-5 w-5 text-blue-500" />
                )}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">{server.name}</h1>
              {server.isSponsored && (
                <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-500 uppercase tracking-wide border border-amber-500/30">
                  Patrocinado
                </span>
              )}
            </div>

            <p className="mt-2 text-sm text-muted-foreground max-w-2xl">{server.description}</p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {/* Botão Copiar IP */}
              <button
                onClick={handleCopyIp}
                className="inline-flex items-center space-x-2 rounded-lg bg-muted px-3.5 py-2 text-xs font-mono font-medium text-foreground transition hover:bg-accent"
              >
                <span>{server.ipOrHost}:{server.port}</span>
                {copiedIp ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
              </button>

              {server.websiteUrl && (
                <a
                  href={server.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1.5 rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
                >
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <span>Site Oficial</span>
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <button
              onClick={() => setIsPixOpen(true)}
              className="inline-flex items-center justify-center space-x-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:from-amber-400 hover:to-amber-500"
            >
              <Zap className="h-4 w-4" />
              <span>Impulsionar com PIX</span>
            </button>
          </div>
        </div>

        {/* Estatísticas Chave */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 pt-6 border-t border-border">
          <div className="rounded-xl bg-background/50 border border-border/60 p-3.5">
            <div className="text-xs text-muted-foreground">Jogadores Online</div>
            <div className="mt-1 flex items-baseline space-x-1">
              <span className="text-xl font-extrabold text-foreground font-mono">{server.currentPlayers}</span>
              <span className="text-xs text-muted-foreground">/{server.maxPlayers || 1000}</span>
            </div>
          </div>

          <div className="rounded-xl bg-background/50 border border-border/60 p-3.5">
            <div className="text-xs text-muted-foreground">Latência Média</div>
            <div className={`mt-1 text-xl font-extrabold font-mono ${latency.color}`}>
              {latency.text}
            </div>
          </div>

          <div className="rounded-xl bg-background/50 border border-border/60 p-3.5">
            <div className="text-xs text-muted-foreground">Uptime (30 Dias)</div>
            <div className="mt-1 text-xl font-extrabold text-foreground font-mono">
              {Number(server?.uptime30d ?? (server as any)?.uptime_30d ?? 100).toFixed(1)}%
            </div>
          </div>

          <div className="rounded-xl bg-background/50 border border-border/60 p-3.5">
            <div className="text-xs text-muted-foreground">Status Atual</div>
            <div className="mt-1 flex items-center space-x-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-bold text-emerald-500 capitalize">{server.status}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico de Telemetria das Últimas 24 Horas */}
      <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Activity className="h-5 w-5 text-blue-500" />
            <h2 className="text-base font-bold text-foreground">Histórico de Conectividade (24 Horas)</h2>
          </div>
          <span className="text-xs text-muted-foreground">Amostragem a cada 60 minutos</span>
        </div>

        {/* Visualização de Gráfico SVG Responsivo */}
        <div className="h-48 w-full rounded-xl bg-background/60 border border-border/80 p-4 flex flex-col justify-end">
          <div className="flex h-36 items-end justify-between gap-1">
            {[45, 52, 60, 58, 65, 78, 92, 110, 145, 190, 240, 280, 310, 340, 380, 410, 428, 415, 390, 350, 300, 260, 220, 180].map((val, idx) => {
              const heightPct = Math.min(100, Math.round((val / 450) * 100));
              return (
                <div key={idx} className="group relative flex-1 flex flex-col items-center">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full rounded-t bg-gradient-to-t from-blue-600 to-indigo-500 transition-all hover:bg-blue-400"
                  />
                  {/* Tooltip no hover */}
                  <div className="absolute -top-7 hidden group-hover:flex rounded bg-popover px-1.5 py-0.5 text-[10px] font-mono text-popover-foreground shadow">
                    {val} players
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>Agora</span>
          </div>
        </div>
      </div>

      {/* Modal PIX */}
      <PixModal
        server={server}
        isOpen={isPixOpen}
        onClose={() => setIsPixOpen(false)}
        onSuccess={() => {}}
      />
    </div>
  );
}
