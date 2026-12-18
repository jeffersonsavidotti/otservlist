import { z } from 'zod';

// ==========================================
// 1. Constantes e Opções do Ecossistema OTServ
// ==========================================
export const OTSERV_VERSIONS = [
  'n/a',
  'Cliente 7.1',
  'Cliente 7.4',
  'Cliente 7.6',
  'Cliente 7.7',
  'Cliente 7.8',
  'Cliente 7.92',
  'Cliente 8.0',
  'Cliente 8.1',
  'Cliente 8.21',
  'Cliente 8.22',
  'Cliente 8.31',
  'Cliente 8.4',
  'Cliente 8.41',
  'Cliente 8.42',
  'Cliente 8.5',
  'Cliente 8.54',
  'Cliente 8.55',
  'Cliente 8.57',
  'Cliente 8.6',
  'Cliente 8.7',
  'Cliente 9.0',
  'Cliente 9.1',
  'Cliente 9.2',
  'Cliente 9.3',
  'Cliente 9.4',
  'Cliente 9.5',
  'Cliente 9.6',
  'Cliente 9.7',
  'Cliente 9.8',
  'Cliente 10.0',
  'Cliente 10.1',
  'Cliente 10.21',
  'Cliente 10.31',
  'Cliente 10.34',
  'Cliente 10.41',
  'Cliente 10.5',
  'Cliente 10.53',
  'Cliente 10.54',
  'Cliente 10.58',
  'Cliente 10.75',
  'Cliente 10.77',
  'Cliente 10.79',
  'Cliente 10.8',
  'Cliente 10.9',
  'Cliente 10.94',
  'Cliente 10.95',
  'Cliente 10.96',
  'Cliente 10.97',
  'Cliente 10.98',
  'Cliente 10.99',
  'Cliente 11.00',
  'Cliente 11.4',
  'Cliente 11.5',
  'Cliente 11.6',
  'Cliente 11.7',
  'Cliente 11.8',
  'Cliente 11.9',
  'Cliente 12.0',
  'Cliente 12.1',
  'Cliente 12.2',
  'Cliente 12.3',
  'Cliente 12.4',
  'Cliente 12.5',
  'Cliente 12.6',
  'Cliente 12.7',
  'Cliente 12.8',
  'Cliente 12.9',
  'Cliente 13.0',
  'Cliente 13.1',
  'Cliente 13.2',
  'Cliente 13.21',
  'Cliente 13.3',
  'Cliente 13.4',
  'Cliente 14.0',
  'Cliente 15.0',
] as const;

export type OTServVersionType = typeof OTSERV_VERSIONS[number];

export const CATEGORY_OPTIONS = [
  'Tibia',
  'Dragonball',
  'Pokemon',
  'Naruto',
  'Other',
] as const;

export type OTServCategory = typeof CATEGORY_OPTIONS[number];

export const COUNTRY_OPTIONS = [
  { code: 'AF', name: 'Afeganistão', flag: '🇦🇫' },
  { code: 'AL', name: 'Albânia', flag: '🇦🇱' },
  { code: 'DE', name: 'Alemanha', flag: '🇩🇪' },
  { code: 'AD', name: 'Andorra', flag: '🇦🇩' },
  { code: 'AO', name: 'Angola', flag: '🇦🇴' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'AU', name: 'Austrália', flag: '🇦🇺' },
  { code: 'AT', name: 'Áustria', flag: '🇦🇹' },
  { code: 'BE', name: 'Bélgica', flag: '🇧🇪' },
  { code: 'BO', name: 'Bolívia', flag: '🇧🇴' },
  { code: 'BR', name: 'Brasil', flag: '🇧🇷' },
  { code: 'BG', name: 'Bulgária', flag: '🇧🇬' },
  { code: 'CA', name: 'Canadá', flag: '🇨🇦' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'CO', name: 'Colômbia', flag: '🇨🇴' },
  { code: 'KR', name: 'Coreia do Sul', flag: '🇰🇷' },
  { code: 'CR', name: 'Costa Rica', flag: '🇨🇷' },
  { code: 'HR', name: 'Croácia', flag: '🇭🇷' },
  { code: 'DK', name: 'Dinamarca', flag: '🇩🇰' },
  { code: 'EC', name: 'Equador', flag: '🇪🇨' },
  { code: 'EG', name: 'Egito', flag: '🇪🇬' },
  { code: 'ES', name: 'Espanha', flag: '🇪🇸' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸' },
  { code: 'PH', name: 'Filipinas', flag: '🇵🇭' },
  { code: 'FI', name: 'Finlândia', flag: '🇫🇮' },
  { code: 'FR', name: 'França', flag: '🇫🇷' },
  { code: 'GR', name: 'Grécia', flag: '🇬🇷' },
  { code: 'NL', name: 'Holanda', flag: '🇳🇱' },
  { code: 'HU', name: 'Hungria', flag: '🇭🇺' },
  { code: 'IN', name: 'Índia', flag: '🇮🇳' },
  { code: 'ID', name: 'Indonésia', flag: '🇮🇩' },
  { code: 'IE', name: 'Irlanda', flag: '🇮🇪' },
  { code: 'IS', name: 'Islândia', flag: '🇮🇸' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱' },
  { code: 'IT', name: 'Itália', flag: '🇮🇹' },
  { code: 'JP', name: 'Japão', flag: '🇯🇵' },
  { code: 'MY', name: 'Malásia', flag: '🇲🇾' },
  { code: 'MX', name: 'México', flag: '🇲🇽' },
  { code: 'NO', name: 'Noruega', flag: '🇳🇴' },
  { code: 'NZ', name: 'Nova Zelândia', flag: '🇳🇿' },
  { code: 'PA', name: 'Panamá', flag: '🇵🇦' },
  { code: 'PY', name: 'Paraguai', flag: '🇵🇾' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪' },
  { code: 'PL', name: 'Polônia', flag: '🇵🇱' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 'GB', name: 'Reino Unido', flag: '🇬🇧' },
  { code: 'CZ', name: 'República Tcheca', flag: '🇨🇿' },
  { code: 'RO', name: 'Romênia', flag: '🇷🇴' },
  { code: 'RU', name: 'Rússia', flag: '🇷🇺' },
  { code: 'RS', name: 'Sérvia', flag: '🇷🇸' },
  { code: 'SG', name: 'Singapura', flag: '🇸🇬' },
  { code: 'SE', name: 'Suécia', flag: '🇸🇪' },
  { code: 'CH', name: 'Suíça', flag: '🇨🇭' },
  { code: 'TH', name: 'Tailândia', flag: '🇹🇭' },
  { code: 'TR', name: 'Turquia', flag: '🇹🇷' },
  { code: 'UA', name: 'Ucrânia', flag: '🇺🇦' },
  { code: 'UY', name: 'Uruguai', flag: '🇺🇾' },
  { code: 'VE', name: 'Venezuela', flag: '🇻🇪' },
  { code: 'VN', name: 'Vietnã', flag: '🇻🇳' },
] as const;

// ==========================================
// 2. Tipos e Enums do Protocolo OTServ
// ==========================================
export type OTServStatus = 'online' | 'offline' | 'error' | 'unknown';
export type OTServPvPType = 'open_pvp' | 'optional_pvp' | 'hardcore_pvp' | 'retro_pvp';

export interface OTServProbeResult {
  isOnline: boolean;
  latencyMs: number;
  rawPayload?: string;
  error?: string;
}

export interface ParsedOTServInfo {
  serverName: string;
  ip: string;
  port: number;
  location: string;
  url: string;
  clientVersion: string;
  playersOnline: number;
  playersMax: number;
  playersPeak?: number;
  uptimeSeconds: number;
  mapName?: string;
  motd?: string;
}

// ==========================================
// 3. Schemas Zod de Validação de Servidor
// ==========================================
export const CreateServerSchema = z.object({
  name: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres').max(120),
  ipOrHost: z.string().min(3, 'Host ou IP inválido').max(255),
  port: z.number().int().min(1024).max(65535).default(7171),
  clientVersion: z.string().min(1, 'Versão é obrigatória').max(50),
  category: z.enum(['Tibia', 'Dragonball', 'Pokemon', 'Naruto', 'Other']).default('Tibia'),
  countryCode: z.string().length(2).default('BR'),
  websiteUrl: z.string().url('URL inválida').optional().or(z.literal('')),
  description: z.string().max(2000).optional(),
  ratesExp: z.string().max(50).default('1x stages'),
  ratesSkill: z.string().max(20).default('10x'),
  ratesMagic: z.string().max(20).default('5x'),
  ratesLoot: z.string().max(20).default('3x'),
  serverType: z.enum(['open_pvp', 'optional_pvp', 'hardcore_pvp', 'retro_pvp']).default('open_pvp'),
  isMobileCompatible: z.boolean().default(false),
  hasWebClient: z.boolean().default(false),
});

export type CreateServerInput = z.infer<typeof CreateServerSchema>;

export const UpdateServerSchema = CreateServerSchema.partial();
export type UpdateServerInput = z.infer<typeof UpdateServerSchema>;

// ==========================================
// 4. Schemas de Filtros e Busca
// ==========================================
export const ServerFilterSchema = z.object({
  search: z.string().optional(),
  country: z.string().length(2).optional(),
  version: z.string().optional(),
  category: z.string().optional(),
  type: z.enum(['open_pvp', 'optional_pvp', 'hardcore_pvp', 'retro_pvp']).optional(),
  mobile: z.preprocess((val) => {
    if (val === undefined || val === null || val === '') return undefined;
    return val === 'true' || val === true;
  }, z.boolean().optional()),
  webClient: z.preprocess((val) => {
    if (val === undefined || val === null || val === '') return undefined;
    return val === 'true' || val === true;
  }, z.boolean().optional()),
  sort: z.enum(['score', 'players', 'uptime', 'ping', 'newest']).default('score'),
  page: z.preprocess((val) => Number(val) || 1, z.number().int().min(1).default(1)),
  limit: z.preprocess((val) => Number(val) || 20, z.number().int().min(1).max(100).default(20)),
});

export type ServerFilterParams = z.infer<typeof ServerFilterSchema>;

// ==========================================
// 5. Modelos e DTOs de Domínio
// ==========================================
export interface ServerDTO {
  id: string;
  name: string;
  slug: string;
  ipOrHost: string;
  port: number;
  clientVersion: string;
  category: OTServCategory;
  countryCode: string;
  countryName: string;
  city?: string | null;
  websiteUrl?: string | null;
  description?: string | null;
  ratesExp: string;
  ratesSkill: string;
  ratesMagic: string;
  ratesLoot: string;
  serverType: OTServPvPType;
  isMobileCompatible: boolean;
  hasWebClient: boolean;
  status: OTServStatus;
  currentPlayers: number;
  maxPlayers: number;
  peakPlayers: number;
  latencyMs: number;
  uptime24h: number;
  uptime7d: number;
  uptime30d: number;
  scorePoints: number;
  isSponsored: boolean;
  lastCheckAt?: string | null;
  createdAt: string;
}

export interface MetricHourlyDTO {
  bucketHour: string;
  avgPlayers: number;
  maxPlayers: number;
  minPlayers: number;
  avgLatencyMs: number;
  uptimePercentage: number;
}

// ==========================================
// 6. Schemas de Autenticação
// ==========================================
export const RegisterUserSchema = z.object({
  name: z.string().min(2, 'Nome muito curto').max(100),
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
});

export type RegisterUserInput = z.infer<typeof RegisterUserSchema>;

export const LoginUserSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Senha requerida'),
});

export type LoginUserInput = z.infer<typeof LoginUserSchema>;

// ==========================================
// 7. Schemas e Tipos de Pagamento PIX
// ==========================================
export const CreatePixPaymentSchema = z.object({
  serverId: z.string().uuid('ID do servidor inválido'),
  planId: z.enum(['boost_7d', 'boost_15d', 'boost_30d', 'banner_30d']),
});

export type CreatePixPaymentInput = z.infer<typeof CreatePixPaymentSchema>;

export interface PixPaymentResponse {
  paymentId: string;
  serverId: string;
  amountCents: number;
  amountFormatted: string;
  pixQrCodeBase64: string;
  pixCopiaECola: string;
  expiresAt: string;
  pointsAwarded: number;
}

// ==========================================
// 8. Schemas, Tipos e Orientações de Banners
// ==========================================
export const BANNER_TYPES = [
  'rectangle_300x250',
  'leaderboard_728x90',
  'header_468x60',
  'square_125x125',
] as const;

export type BannerType = typeof BANNER_TYPES[number];

export interface BannerSpec {
  type: BannerType;
  label: string;
  width: number;
  height: number;
  maxWeightKb: number;
  deviceTarget: 'Web & Mobile' | 'Web Leaderboard' | 'Web Header' | 'Compact';
  description: string;
}

export const BANNER_SPECS: Record<BannerType, BannerSpec> = {
  rectangle_300x250: {
    type: 'rectangle_300x250',
    label: 'Retângulo Médio (300x250)',
    width: 300,
    height: 250,
    maxWeightKb: 800,
    deviceTarget: 'Web & Mobile',
    description: 'Espaço nobre na coluna lateral da Home e topo do ranking em telas Mobile.',
  },
  leaderboard_728x90: {
    type: 'leaderboard_728x90',
    label: 'Leaderboard Central (728x90)',
    width: 728,
    height: 90,
    maxWeightKb: 800,
    deviceTarget: 'Web Leaderboard',
    description: 'Faixa horizontal de alta visibilidade acima da lista de servidores.',
  },
  header_468x60: {
    type: 'header_468x60',
    label: 'Banner Topo (468x60)',
    width: 468,
    height: 60,
    maxWeightKb: 800,
    deviceTarget: 'Web Header',
    description: 'Formato clássico no cabeçalho de destaque do portal.',
  },
  square_125x125: {
    type: 'square_125x125',
    label: 'Quadrado Mini (125x125)',
    width: 125,
    height: 125,
    maxWeightKb: 400,
    deviceTarget: 'Compact',
    description: 'Botão quadrado compacto para parcerias e guilds.',
  },
};

export const SUPPORTED_BANNER_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export const CreateBannerSchema = z.object({
  title: z.string().min(3, 'Título deve ter no mínimo 3 caracteres').max(150),
  landingUrl: z.string().url('URL de destino inválida (deve começar com http:// ou https://)').max(500),
  bannerType: z.enum(['rectangle_300x250', 'leaderboard_728x90', 'header_468x60', 'square_125x125']).default('rectangle_300x250'),
  imageUrl: z.string().min(5, 'Imagem ou URL do banner é obrigatória'),
  serverId: z.string().uuid().optional().nullable(),
});

export type CreateBannerInput = z.infer<typeof CreateBannerSchema>;

export interface BannerDTO {
  id: string;
  userId: string;
  serverId?: string | null;
  serverName?: string | null;
  title: string;
  landingUrl: string;
  bannerType: BannerType;
  imageUrl: string;
  status: 'pending' | 'verified' | 'rejected';
  clicksCount: number;
  viewsCount: number;
  expiresAt: string;
  createdAt: string;
}

