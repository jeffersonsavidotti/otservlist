import dns from 'node:dns/promises';
import ipaddr from 'ipaddr.js';

export function isPrivateOrReservedIP(ipString: string): boolean {
  try {
    const addr = ipaddr.parse(ipString);
    const range = addr.range();
    const forbiddenRanges = [
      'loopback',
      'private',
      'linkLocal',
      'carrierGradeNat',
      'uniqueLocal',
      'broadcast',
      'reserved',
    ];
    return forbiddenRanges.includes(range);
  } catch {
    return true; // Se não for IP válido, bloqueia por padrão
  }
}

export async function resolveSafeHost(hostOrIp: string): Promise<string> {
  const cleanHost = hostOrIp.trim();

  // Verifica se já é um IP direto
  if (ipaddr.isValid(cleanHost)) {
    if (isPrivateOrReservedIP(cleanHost)) {
      throw new Error(`SSRF_BLOCKED: Endereço IP privado/reservado (${cleanHost})`);
    }
    return cleanHost;
  }

  // Se for hostname, faz resolução DNS estrita
  const lookup = await dns.lookup(cleanHost, { all: false });
  if (isPrivateOrReservedIP(lookup.address)) {
    throw new Error(`SSRF_BLOCKED: Host (${cleanHost}) resolve para IP privado/reservado (${lookup.address})`);
  }

  return lookup.address;
}
