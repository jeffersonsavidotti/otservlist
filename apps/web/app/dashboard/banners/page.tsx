'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { useAuth } from '@/context/auth-context';
import { BANNER_SPECS, BannerType, BannerDTO, CreateBannerInput } from '@otservlist/shared';
import {
  Image as ImageIcon,
  Upload,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Eye,
  MousePointerClick,
  Sparkles,
  Lock,
  ArrowRight,
  Info,
  Loader2,
  Smartphone,
  Monitor,
} from 'lucide-react';

const fetcherWithAuth = (url: string, token: string) =>
  fetch(url, { headers: { Authorization: `Bearer ${token}` } }).then((res) => res.json());

export default function BannersDashboardPage() {
  const { user, token, openAuthModal } = useAuth();

  const [title, setTitle] = useState('');
  const [landingUrl, setLandingUrl] = useState('');
  const [bannerType, setBannerType] = useState<BannerType>('rectangle_300x250');
  const [imageUrl, setImageUrl] = useState('');
  const [serverId, setServerId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Consulta banners do usuário autenticado
  const { data: myBannersData, mutate: mutateMyBanners } = useSWR(
    token ? ['/api/v1/banners/my', token] : null,
    ([url, t]) => fetcherWithAuth(url, t)
  );

  // Consulta servidores do usuário para vincular opcionalmente
  const { data: myServersData } = useSWR(
    token ? ['/api/v1/servers?limit=50', token] : null,
    ([url]) => fetch(url).then((res) => res.json())
  );

  // Manipulador de upload local (leitura como Data URL Base64)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setFormMessage({
        type: 'error',
        text: 'Formato inválido! Envie uma imagem PNG, JPG, WEBP ou GIF animado.',
      });
      return;
    }

    const currentSpec = BANNER_SPECS[bannerType];
    const maxBytes = currentSpec.maxWeightKb * 1024;
    if (file.size > maxBytes) {
      setFormMessage({
        type: 'error',
        text: `Arquivo muito pesado! O limite para este formato é de ${currentSpec.maxWeightKb} KB (seu arquivo tem ${(file.size / 1024).toFixed(0)} KB).`,
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setFormMessage(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      openAuthModal('login');
      return;
    }

    if (!imageUrl.trim()) {
      setFormMessage({ type: 'error', text: 'Selecione um arquivo de imagem ou insira a URL da imagem.' });
      return;
    }

    setIsSubmitting(true);
    setFormMessage(null);

    try {
      const payload: CreateBannerInput = {
        title,
        landingUrl,
        bannerType,
        imageUrl,
        serverId: serverId.trim() ? serverId : null,
      };

      const res = await fetch('/api/v1/banners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.success) {
        setFormMessage({ type: 'error', text: data.error || 'Erro ao cadastrar banner' });
      } else {
        setFormMessage({
          type: 'success',
          text: 'Banner cadastrado com sucesso! Já está verificado e ativo na plataforma.',
        });
        setTitle('');
        setLandingUrl('');
        setImageUrl('');
        setServerId('');
        mutateMyBanners();
      }
    } catch (err: any) {
      setFormMessage({ type: 'error', text: err.message || 'Erro de conexão' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (bannerId: string) => {
    if (!confirm('Deseja realmente remover este banner?')) return;
    try {
      const res = await fetch(`/api/v1/banners/${bannerId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        mutateMyBanners();
      } else {
        alert(data.error || 'Erro ao excluir banner');
      }
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir banner');
    }
  };

  // Se o usuário NÃO estiver autenticado
  if (!user) {
    return (
      <div className="container max-w-4xl px-4 py-16">
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-12 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Área de Divulgação de Banners
          </h1>
          <p className="mt-3 text-sm text-muted-foreground max-w-lg mx-auto">
            A gestão e veiculação de banners publicitários requer que você esteja conectado a uma conta do OTServList.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => openAuthModal('login')}
              className="w-full sm:w-auto rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-md hover:bg-blue-500 transition"
            >
              Entrar na Minha Conta
            </button>
            <button
              onClick={() => openAuthModal('register')}
              className="w-full sm:w-auto rounded-xl border border-border px-6 py-3 text-xs font-semibold text-foreground hover:bg-accent transition"
            >
              Criar Nova Conta Grátis
            </button>
          </div>

          <div className="mt-12 rounded-2xl border border-border/60 bg-muted/30 p-6 text-left">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center space-x-1.5">
              <Info className="h-4 w-4 text-blue-500" />
              <span>Formatos e Especificações da Rede OTServList</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {Object.values(BANNER_SPECS).map((spec) => (
                <div key={spec.type} className="rounded-xl border border-border bg-card p-3">
                  <span className="font-bold text-foreground block">{spec.label}</span>
                  <span className="text-[11px] text-blue-500 font-mono block mt-0.5">
                    {spec.width}x{spec.height} px
                  </span>
                  <span className="text-[10px] text-muted-foreground block mt-1">
                    Máx: {spec.maxWeightKb} KB
                  </span>
                  <span className="text-[10px] text-emerald-400 block font-medium">
                    {spec.deviceTarget}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentSpec = BANNER_SPECS[bannerType];

  return (
    <div className="container max-w-5xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-2 text-xs text-muted-foreground mb-1.5">
          <Link href="/" className="hover:text-foreground">Início</Link>
          <span>/</span>
          <span className="text-foreground font-medium">Divulgação de Banners</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl flex items-center space-x-2.5">
              <ImageIcon className="h-7 w-7 text-amber-500" />
              <span>Painel de Campanhas & Banners</span>
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Cadastre banners oficiais para promoção do seu servidor com alcance em desktop e dispositivos móveis.
            </p>
          </div>
          <div className="flex items-center space-x-2 rounded-xl bg-blue-500/10 border border-blue-500/20 px-3.5 py-2 text-xs text-blue-400">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Exibição de alta visibilidade e contagem de cliques</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Coluna 1 e 2: Formulário de Adicionar Banner */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-base font-bold text-foreground mb-4 flex items-center space-x-2">
              <Upload className="h-4 w-4 text-blue-500" />
              <span>Novo Banner de Divulgação</span>
            </h2>

            {formMessage && (
              <div
                className={`mb-5 flex items-center space-x-2 rounded-xl border p-3.5 text-xs ${
                  formMessage.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-red-500/30 bg-red-500/10 text-red-400'
                }`}
              >
                {formMessage.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{formMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Seleção do Formato do Banner */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Formato & Dimensão do Banner *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(BANNER_SPECS).map((spec) => (
                    <button
                      key={spec.type}
                      type="button"
                      onClick={() => {
                        setBannerType(spec.type);
                        setFormMessage(null);
                      }}
                      className={`text-left rounded-xl border p-3 transition-all ${
                        bannerType === spec.type
                          ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500'
                          : 'border-border bg-background hover:bg-accent text-muted-foreground'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-foreground">{spec.label}</span>
                        <span className="text-[10px] font-bold text-blue-400 font-mono">
                          {spec.width}x{spec.height}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-1">
                        {spec.description}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[10px]">
                        <span className="text-foreground/70">Máx: {spec.maxWeightKb} KB</span>
                        <span className="rounded bg-background/80 px-1.5 py-0.5 font-medium text-emerald-400">
                          {spec.deviceTarget}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Título ou Identificação */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Identificação do Banner / Título *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Campanha MegaTibia 8.6 - Dobro de Pontos"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Landing URL */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  URL de Destino (Landing URL) *
                </label>
                <div className="relative">
                  <ExternalLink className="absolute left-3.5 top-3 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="url"
                    required
                    placeholder="https://seuservidor.com"
                    value={landingUrl}
                    onChange={(e) => setLandingUrl(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Servidor Vinculado (Opcional) */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Servidor Associado (Opcional)
                </label>
                <select
                  value={serverId}
                  onChange={(e) => setServerId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Nenhum (Campanha externa ou institucional)</option>
                  {myServersData?.data?.map((srv: any) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.name} ({srv.client_version || srv.clientVersion})
                    </option>
                  ))}
                </select>
              </div>

              {/* Imagem do Banner: Upload ou URL */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Arquivo de Imagem do Banner *
                </label>
                
                <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center">
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp, image/gif"
                    id="banner-file"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="banner-file"
                    className="cursor-pointer inline-flex items-center space-x-2 rounded-xl bg-accent hover:bg-accent/80 px-4 py-2 text-xs font-semibold text-foreground transition"
                  >
                    <Upload className="h-4 w-4 text-blue-500" />
                    <span>Escolher Arquivo do Computador</span>
                  </label>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Formatos aceitos: <strong>PNG, JPG, WEBP e GIF</strong> (inclusive animados). Peso máximo: <strong>{currentSpec.maxWeightKb} KB</strong>.
                  </p>
                </div>

                <div className="mt-2.5">
                  <span className="text-[11px] text-muted-foreground block mb-1">
                    Ou insira diretamente uma URL pública da imagem:
                  </span>
                  <input
                    type="url"
                    placeholder="https://exemplo.com/banner.gif"
                    value={imageUrl?.startsWith('data:') ? '' : (imageUrl || '')}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Preview em tempo real da imagem */}
              {imageUrl && (
                <div className="rounded-xl border border-border bg-background/50 p-4">
                  <span className="text-xs font-semibold text-foreground block mb-2">
                    Pré-visualização do Banner ({currentSpec.width}x{currentSpec.height} px):
                  </span>
                  <div className="overflow-auto max-w-full flex justify-center bg-black/20 p-2 rounded-lg">
                    {/* Renderiza imagem com dimensões proporcionais */}
                    <img
                      src={imageUrl}
                      alt="Banner Preview"
                      style={{
                        maxWidth: currentSpec.width,
                        maxHeight: currentSpec.height,
                        width: 'auto',
                        height: 'auto',
                      }}
                      className="rounded shadow-md object-contain"
                    />
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md hover:bg-blue-500 transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Cadastrando Banner...</span>
                    </>
                  ) : (
                    <>
                      <span>Publicar Banner</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Coluna 3: Orientações de Tamanho e Banners Ativos da Conta */}
        <div className="space-y-6">
          {/* Card de Diretrizes */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center space-x-1.5">
              <Info className="h-4 w-4 text-blue-500" />
              <span>Orientações de Tamanho & Qualidade</span>
            </h3>

            <div className="space-y-3 text-xs text-muted-foreground">
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <strong className="text-foreground flex items-center space-x-1.5 mb-1">
                  <Smartphone className="h-4 w-4 text-emerald-500" />
                  <span>Suporte a Mobile</span>
                </strong>
                <p className="text-[11px]">
                  O formato <strong>300x250 (Retângulo Médio)</strong> é recomendado para compatibilidade perfeita em telas de smartphones (Android/iOS) e barra lateral em desktops.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background/60 p-3">
                <strong className="text-foreground flex items-center space-x-1.5 mb-1">
                  <Monitor className="h-4 w-4 text-blue-500" />
                  <span>Leaderboard (Web)</span>
                </strong>
                <p className="text-[11px]">
                  O formato <strong>728x90</strong> ocupa o topo de destaque no ranking geral, ideal para atrair grandes volumes de jogadores.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background/60 p-3">
                <strong className="text-foreground flex items-center space-x-1.5 mb-1">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>GIFs Animados</span>
                </strong>
                <p className="text-[11px]">
                  Animações em GIF são suportadas nativamente. Evite taxas de quadros excessivas para respeitar o limite de <strong>800 KB</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Lista de Meus Banners */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center space-x-1.5">
                <ImageIcon className="h-4 w-4 text-amber-500" />
                <span>Meus Banners ({myBannersData?.data?.length || 0})</span>
              </h3>
            </div>

            {myBannersData?.data?.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Você ainda não cadastrou nenhum banner.
              </p>
            ) : (
              <div className="space-y-3">
                {myBannersData?.data?.map((b: BannerDTO) => (
                  <div key={b.id} className="rounded-xl border border-border bg-background/50 p-3 text-xs">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-foreground truncate max-w-[170px]" title={b.title}>
                        {b.title}
                      </span>
                      <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        {b.status === 'verified' ? 'Verificado' : b.status}
                      </span>
                    </div>

                    <div className="my-2 rounded overflow-hidden bg-black/40 flex justify-center p-1">
                      <img src={b.imageUrl} alt={b.title} className="max-h-20 object-contain rounded" />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                      <div className="flex items-center space-x-3">
                        <span className="flex items-center space-x-1" title="Visualizações">
                          <Eye className="h-3 w-3" />
                          <span>{b.viewsCount}</span>
                        </span>
                        <span className="flex items-center space-x-1" title="Cliques">
                          <MousePointerClick className="h-3 w-3 text-blue-400" />
                          <span>{b.clicksCount}</span>
                        </span>
                      </div>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="text-red-400 hover:text-red-300 p-1 transition"
                        title="Excluir banner"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
