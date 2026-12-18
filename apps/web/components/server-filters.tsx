'use client';

import React from 'react';
import { Search, Smartphone, Globe, Shield, Flame, Filter, X } from 'lucide-react';
import {
  OTSERV_VERSIONS,
  CATEGORY_OPTIONS,
  COUNTRY_OPTIONS,
} from '@otservlist/shared';

interface ServerFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  country: string;
  onCountryChange: (value: string) => void;
  version: string;
  onVersionChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  mobile: boolean;
  onMobileToggle: () => void;
  webClient: boolean;
  onWebClientToggle: () => void;
  sort: string;
  onSortChange: (value: string) => void;
}

export function ServerFilters({
  search,
  onSearchChange,
  country,
  onCountryChange,
  version,
  onVersionChange,
  category,
  onCategoryChange,
  mobile,
  onMobileToggle,
  webClient,
  onWebClientToggle,
  sort,
  onSortChange,
}: ServerFiltersProps) {
  const hasActiveFilters =
    Boolean(search) ||
    Boolean(country) ||
    Boolean(version) ||
    Boolean(category) ||
    mobile ||
    webClient;

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm">
      {/* Linha 1: Busca e Ordenação */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Barra de Busca */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nome do servidor, IP ou mapa..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-4 text-sm text-foreground placeholder-muted-foreground transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Ordenação */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">Ordenar por:</span>
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground focus:outline-none"
          >
            <option value="score">Top Pontos / Destaque</option>
            <option value="players">Mais Jogadores Online</option>
            <option value="uptime">Maior Uptime (30d)</option>
            <option value="ping">Menor Ping (Latência)</option>
            <option value="newest">Mais Recentes</option>
          </select>
        </div>
      </div>

      {/* Linha 2: Dropdowns de Categoria, Versão e País */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-border/50">
        {/* Filtro de Categoria */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground block mb-1">Categoria:</label>
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
          >
            <option value="">Todas as Categorias</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro de Versão (com todas as versões extraídas) */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground block mb-1">Versão do Cliente:</label>
          <select
            value={version}
            onChange={(e) => onVersionChange(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
          >
            <option value="">Todas as Versões</option>
            {OTSERV_VERSIONS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro de País */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground block mb-1">País:</label>
          <select
            value={country}
            onChange={(e) => onCountryChange(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
          >
            <option value="">Todos os Países</option>
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.code} {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Linha 3: Tags Rápidas de Compatibilidade de Plataforma */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground mr-1">Plataforma:</span>

          {/* Tag Mobile */}
          <button
            type="button"
            onClick={onMobileToggle}
            className={`inline-flex items-center space-x-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
              mobile
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-border bg-background text-muted-foreground hover:bg-accent'
            }`}
          >
            <Smartphone className="h-3 w-3" />
            <span>Mobile Ready</span>
          </button>

          {/* Tag Web Client */}
          <button
            type="button"
            onClick={onWebClientToggle}
            className={`inline-flex items-center space-x-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
              webClient
                ? 'bg-blue-600 text-white shadow-sm'
                : 'border border-border bg-background text-muted-foreground hover:bg-accent'
            }`}
          >
            <Globe className="h-3 w-3" />
            <span>Web Client</span>
          </button>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              onCountryChange('');
              onVersionChange('');
              onCategoryChange('');
              onSearchChange('');
              if (mobile) onMobileToggle();
              if (webClient) onWebClientToggle();
            }}
            className="inline-flex items-center space-x-1 text-xs text-rose-500 hover:underline"
          >
            <X className="h-3 w-3" />
            <span>Limpar filtros</span>
          </button>
        )}
      </div>
    </div>
  );
}
