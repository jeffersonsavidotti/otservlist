'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Server,
  AlertCircle,
  Search,
  ChevronDown,
  Check,
  Smartphone,
  Globe,
  ShieldCheck,
  Lock,
  LogIn,
  UserPlus,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  OTSERV_VERSIONS,
  CATEGORY_OPTIONS,
  COUNTRY_OPTIONS,
} from '@otservlist/shared';

export default function NewServerPage() {
  const router = useRouter();
  const { user, token, isLoading: authLoading, openAuthModal } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estado do Formulário
  const [formData, setFormData] = useState({
    name: '',
    ipOrHost: '',
    port: 7171,
    clientVersion: 'Cliente 8.6',
    category: 'Tibia',
    countryCode: 'BR',
    websiteUrl: '',
    description: '',
    ratesExp: 'stages (100x -> 2x)',
    ratesSkill: '25x',
    ratesMagic: '10x',
    ratesLoot: '3x',
    serverType: 'open_pvp',
    isMobileCompatible: false,
    hasWebClient: false,
  });

  // Estado do Searchable Combobox de País
  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const countryDropdownRef = useRef<HTMLDivElement>(null);

  // Fecha dropdown de país ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(event.target as Node)
      ) {
        setCountryOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCountries = COUNTRY_OPTIONS.filter((c) =>
    `${c.code} ${c.name}`.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const selectedCountryObj =
    COUNTRY_OPTIONS.find((c) => c.code === formData.countryCode) ||
    COUNTRY_OPTIONS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Você precisa estar autenticado para cadastrar um servidor.');
      openAuthModal('login');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/servers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Falha ao cadastrar servidor');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(err.message || 'Erro de conexão com o servidor');
    } finally {
      setLoading(false);
    }
  };

  // Carregamento de autenticação
  if (authLoading) {
    return (
      <div className="container max-w-xl px-4 py-24 text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-500 mb-3" />
        <p className="text-xs text-muted-foreground">Verificando credenciais do usuário...</p>
      </div>
    );
  }

  // Gate de Autenticação: Apenas usuários logados podem adicionar e vincular servidores
  if (!user) {
    return (
      <div className="container max-w-xl px-4 py-16 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Voltar ao Início</span>
        </Link>

        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500 mb-4">
            <Lock className="h-7 w-7" />
          </div>

          <span className="inline-flex items-center space-x-1.5 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-500 mb-3 border border-blue-500/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Vínculo de Propriedade Obrigatório</span>
          </span>

          <h1 className="text-xl font-bold text-foreground">
            Apenas Usuários Logados Podem Cadastrar Servidores
          </h1>

          <p className="mt-2 text-xs text-muted-foreground leading-relaxed max-w-md mx-auto">
            Para garantir que apenas o proprietário legítimo gerencie informações, altere dados técnicos, divulgue banners e receba créditos de monetização, conecte sua conta à plataforma.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => openAuthModal('login')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500 shadow-sm"
            >
              <LogIn className="h-4 w-4" />
              <span>Entrar na Minha Conta</span>
            </button>
            <button
              onClick={() => openAuthModal('register')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 rounded-xl border border-border bg-background px-5 py-2.5 text-xs font-bold text-foreground transition hover:bg-accent"
            >
              <UserPlus className="h-4 w-4" />
              <span>Criar Nova Conta</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center space-x-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Voltar ao Início</span>
      </Link>

      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex items-center space-x-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/10 text-blue-500">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Cadastrar Novo Servidor OTServ</h1>
            <p className="text-xs text-muted-foreground">
              O servidor será testado na porta 7171 e entrará na fila de monitoramento contínuo.
            </p>
          </div>
        </div>

        {/* Banner de Vinculação com a Conta */}
        <div className="mb-6 rounded-xl border border-blue-500/30 bg-blue-500/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 text-xs">
            <ShieldCheck className="h-4 w-4 text-blue-500 shrink-0" />
            <span className="text-muted-foreground">
              O servidor será vinculado à sua conta: <strong className="text-foreground">{user.name}</strong> ({user.email})
            </span>
          </div>
          <span className="inline-flex items-center space-x-1 rounded bg-blue-500/15 text-blue-400 font-bold px-2 py-0.5 text-[10px] shrink-0 border border-blue-500/30">
            <Check className="h-3 w-3" />
            <span>Proprietário Autenticado</span>
          </span>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-500 flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nome e Versão */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">Nome do Servidor *</label>
              <input
                type="text"
                required
                placeholder="Ex: Baiak Ilusion 8.60"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Versões Extraídas do HTML */}
            <div>
              <label className="text-xs font-semibold text-foreground">Versão do Cliente *</label>
              <select
                required
                value={formData.clientVersion}
                onChange={(e) => setFormData({ ...formData, clientVersion: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
              >
                {OTSERV_VERSIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Categoria e País (Searchable Combobox) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Campo Categoria */}
            <div>
              <label className="text-xs font-semibold text-foreground">Categoria *</label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
              >
                <option value="" disabled>
                  Selecione a categoria
                </option>
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Campo País (Searchable Combobox) */}
            <div className="relative" ref={countryDropdownRef}>
              <label className="text-xs font-semibold text-foreground">País de Hospedagem *</label>
              <button
                type="button"
                onClick={() => setCountryOpen(!countryOpen)}
                className="mt-1 flex w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
              >
                <span className="flex items-center space-x-2">
                  <span>{selectedCountryObj.flag}</span>
                  <span className="font-mono font-medium">{selectedCountryObj.code}</span>
                  <span>{selectedCountryObj.name}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>

              {/* Menu Dropdown com Campo de Busca */}
              {countryOpen && (
                <div className="absolute z-30 mt-1 w-full rounded-xl border border-border bg-popover p-2 shadow-xl animate-in fade-in zoom-in-95">
                  <div className="relative mb-2">
                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      autoFocus
                      placeholder="Buscar país..."
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-3 text-xs text-foreground placeholder-muted-foreground focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {filteredCountries.length === 0 ? (
                      <div className="p-2 text-center text-xs text-muted-foreground">
                        Nenhum país encontrado.
                      </div>
                    ) : (
                      filteredCountries.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, countryCode: c.code });
                            setCountryOpen(false);
                            setCountrySearch('');
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                            formData.countryCode === c.code
                              ? 'bg-blue-600 text-white font-semibold'
                              : 'text-foreground hover:bg-accent'
                          }`}
                        >
                          <span className="flex items-center space-x-2">
                            <span>{c.flag}</span>
                            <span className="font-mono font-bold">{c.code}</span>
                            <span>{c.name}</span>
                          </span>
                          {formData.countryCode === c.code && <Check className="h-3.5 w-3.5" />}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* IP e Porta */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-foreground">Endereço IP ou Hostname *</label>
              <input
                type="text"
                required
                placeholder="Ex: play.meuservidor.com ou 177.54.10.20"
                value={formData.ipOrHost}
                onChange={(e) => setFormData({ ...formData, ipOrHost: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Porta de Status *</label>
              <input
                type="number"
                required
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Website e Tipo PvP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground">Website Oficial</label>
              <input
                type="url"
                placeholder="https://meuservidor.com"
                value={formData.websiteUrl}
                onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Tipo de Servidor (PvP)</label>
              <select
                value={formData.serverType}
                onChange={(e) => setFormData({ ...formData, serverType: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
              >
                <option value="open_pvp">Open PvP</option>
                <option value="optional_pvp">Optional PvP (Non-PvP)</option>
                <option value="hardcore_pvp">Hardcore PvP</option>
                <option value="retro_pvp">Retro Open PvP</option>
              </select>
            </div>
          </div>

          {/* Rates */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground">Rates Exp</label>
              <input
                type="text"
                value={formData.ratesExp}
                onChange={(e) => setFormData({ ...formData, ratesExp: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground">Rates Skill</label>
              <input
                type="text"
                value={formData.ratesSkill}
                onChange={(e) => setFormData({ ...formData, ratesSkill: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground">Rates Magic</label>
              <input
                type="text"
                value={formData.ratesMagic}
                onChange={(e) => setFormData({ ...formData, ratesMagic: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground">Rates Loot</label>
              <input
                type="text"
                value={formData.ratesLoot}
                onChange={(e) => setFormData({ ...formData, ratesLoot: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>

          {/* Descrição */}
          <div>
            <label className="text-xs font-semibold text-foreground">Descrição do Servidor</label>
            <textarea
              rows={3}
              placeholder="Fale sobre novidades, mapas, sistemas customizados..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Checkboxes de Compatibilidade de Plataforma */}
          <div className="rounded-xl border border-border/80 bg-background/50 p-4 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Compatibilidade de Plataforma
            </span>

            <div className="flex flex-col sm:flex-row gap-4">
              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isMobileCompatible}
                  onChange={(e) => setFormData({ ...formData, isMobileCompatible: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-blue-600 focus:ring-blue-500"
                />
                <span className="flex items-center space-x-1.5 text-xs font-medium text-foreground">
                  <Smartphone className="h-4 w-4 text-emerald-500" />
                  <span>Suporte a cliente Mobile (Android/iOS)</span>
                </span>
              </label>

              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.hasWebClient}
                  onChange={(e) => setFormData({ ...formData, hasWebClient: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-blue-600 focus:ring-blue-500"
                />
                <span className="flex items-center space-x-1.5 text-xs font-medium text-foreground">
                  <Globe className="h-4 w-4 text-blue-500" />
                  <span>Possui Web Client (Navegador)</span>
                </span>
              </label>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="pt-4 border-t border-border flex justify-end space-x-3">
            <Link
              href="/"
              className="rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-accent"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? 'Validando e Cadastrando...' : 'Cadastrar e Iniciar Monitoramento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
