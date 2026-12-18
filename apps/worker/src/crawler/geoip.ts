import fs from 'node:fs';
import maxmind, { CityResponse, Reader } from 'maxmind';
import { config } from '../config';

let geoReader: Reader<CityResponse> | null = null;

export async function initGeoIP(): Promise<void> {
  try {
    if (fs.existsSync(config.geoIpDbPath)) {
      geoReader = await maxmind.open<CityResponse>(config.geoIpDbPath);
      console.log(`[GeoIP] Banco MaxMind GeoLite2 carregado com sucesso (${config.geoIpDbPath})`);
    } else {
      console.warn(`[GeoIP] Arquivo ${config.geoIpDbPath} não encontrado. Operando com fallback nacional/geográfico.`);
    }
  } catch (err: any) {
    console.warn(`[GeoIP] Erro ao carregar GeoLite2: ${err.message}. Operando com fallback.`);
  }
}

export interface GeoLocationResult {
  countryCode: string;
  countryName: string;
  city: string | null;
}

export function lookupGeoIP(ip: string): GeoLocationResult {
  if (geoReader) {
    try {
      const result = geoReader.get(ip);
      if (result) {
        return {
          countryCode: result.country?.iso_code || 'BR',
          countryName: result.country?.names?.['pt-BR'] || result.country?.names?.en || 'Brasil',
          city: result.city?.names?.['pt-BR'] || result.city?.names?.en || null,
        };
      }
    } catch {
      // Ignora e usa fallback
    }
  }

  // Fallback padrão se não houver base local ainda
  return {
    countryCode: 'BR',
    countryName: 'Brasil',
    city: 'São Paulo',
  };
}
