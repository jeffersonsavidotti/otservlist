'use client';

import React from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { BannerDTO } from '@otservlist/shared';
import { Sparkles, ExternalLink, PlusCircle } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface BannerShowcaseProps {
  type?: 'leaderboard_728x90' | 'rectangle_300x250';
}

export function BannerShowcase({ type = 'leaderboard_728x90' }: BannerShowcaseProps) {
  const { data } = useSWR('/api/v1/banners', fetcher);
  const banners: BannerDTO[] = data?.data || [];

  // Filtra por tipo ou pega o primeiro disponível
  const matchingBanners = banners.filter((b) =>
    type === 'leaderboard_728x90'
      ? b.bannerType === 'leaderboard_728x90' || b.bannerType === 'header_468x60'
      : b.bannerType === 'rectangle_300x250' || b.bannerType === 'square_125x125'
  );

  const activeBanner = matchingBanners.length > 0 ? matchingBanners[0] : null;

  const handleClick = (bannerId: string) => {
    fetch(`/api/v1/banners/${bannerId}/click`, { method: 'POST' }).catch(() => {});
  };

  if (type === 'leaderboard_728x90') {
    return (
      <div className="w-full my-6 flex flex-col items-center">
        <div className="flex items-center justify-between w-full max-w-[728px] mb-1 text-[10px] text-muted-foreground uppercase tracking-widest font-bold px-1">
          <span className="flex items-center space-x-1">
            <Sparkles className="h-3 w-3 text-amber-500" />
            <span>Patrocinador Oficial</span>
          </span>
          <Link href="/dashboard/banners" className="hover:text-blue-500 transition">
            Anuncie Aqui
          </Link>
        </div>

        {activeBanner ? (
          <a
            href={activeBanner.landingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleClick(activeBanner.id)}
            className="group relative block w-full max-w-[728px] h-[90px] overflow-hidden rounded-xl border border-border/80 bg-card/60 shadow-lg transition-transform hover:scale-[1.01]"
          >
            <img
              src={activeBanner.imageUrl}
              alt={activeBanner.title}
              className="w-full h-full object-cover rounded-xl"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
              <span className="text-white text-xs font-bold drop-shadow flex items-center space-x-1">
                <span>{activeBanner.title}</span>
                <ExternalLink className="h-3 w-3" />
              </span>
            </div>
          </a>
        ) : (
          <Link
            href="/dashboard/banners"
            className="flex flex-col items-center justify-center w-full max-w-[728px] h-[90px] rounded-xl border border-dashed border-border bg-muted/20 hover:bg-muted/40 transition text-center p-3 text-xs text-muted-foreground"
          >
            <span className="font-bold text-foreground">Espaço Disponível para Banner Leaderboard (728x90)</span>
            <span className="text-[11px] text-blue-500 mt-1 flex items-center space-x-1">
              <PlusCircle className="h-3 w-3" />
              <span>Clique para cadastrar seu banner oficial</span>
            </span>
          </Link>
        )}
      </div>
    );
  }

  // Retângulo Lateral (300x250)
  return (
    <div className="w-full flex flex-col items-center">
      <div className="flex items-center justify-between w-full max-w-[300px] mb-1.5 text-[10px] text-muted-foreground uppercase tracking-wider font-bold px-1">
        <span className="flex items-center space-x-1">
          <Sparkles className="h-3 w-3 text-amber-500" />
          <span>Publicidade</span>
        </span>
        <Link href="/dashboard/banners" className="hover:text-blue-500 transition">
          Anunciar
        </Link>
      </div>

      {activeBanner ? (
        <a
          href={activeBanner.landingUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleClick(activeBanner.id)}
          className="group relative block w-[300px] h-[250px] overflow-hidden rounded-2xl border border-border/80 bg-card shadow-lg transition-transform hover:scale-[1.02]"
        >
          <img
            src={activeBanner.imageUrl}
            alt={activeBanner.title}
            className="w-full h-full object-cover rounded-2xl"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
            <span className="text-white text-xs font-bold drop-shadow flex items-center space-x-1">
              <span>{activeBanner.title}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </div>
        </a>
      ) : (
        <Link
          href="/dashboard/banners"
          className="flex flex-col items-center justify-center w-[300px] h-[250px] rounded-2xl border border-dashed border-border bg-muted/20 hover:bg-muted/40 transition text-center p-4 text-xs text-muted-foreground"
        >
          <span className="font-bold text-foreground">Espaço Patrocinado (300x250)</span>
          <p className="text-[11px] mt-1 text-muted-foreground">
            Destaque seu servidor para milhares de jogadores de Open Tibia.
          </p>
          <span className="mt-3 inline-flex items-center space-x-1 rounded-lg bg-blue-600/10 border border-blue-500/20 px-3 py-1.5 text-[11px] font-bold text-blue-500">
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Cadastrar Banner</span>
          </span>
        </Link>
      )}
    </div>
  );
}
