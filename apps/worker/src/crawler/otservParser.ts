import { XMLParser } from 'fast-xml-parser';
import { ParsedOTServInfo } from '@otservlist/shared';

export function parseOTServPayload(rawText?: string): ParsedOTServInfo | null {
  if (!rawText || rawText.trim().length === 0) return null;
  const sanitized = rawText.trim();

  // Tentativa 1: Formato JSON (OTServs modernos como Canary / TFS 1.4+)
  if (sanitized.startsWith('{') && sanitized.endsWith('}')) {
    try {
      const data = JSON.parse(sanitized);
      return {
        serverName: data.serverinfo?.name || data.name || 'Servidor OTServ',
        ip: data.serverinfo?.ip || data.ip || '',
        port: Number(data.serverinfo?.port || data.port || 7171),
        location: data.serverinfo?.location || '',
        url: data.serverinfo?.url || data.url || '',
        clientVersion: String(data.serverinfo?.client || data.version || '8.60'),
        playersOnline: Math.max(0, Number(data.players?.online || 0)),
        playersMax: Math.max(0, Number(data.players?.max || 0)),
        playersPeak: Number(data.players?.peak || 0),
        uptimeSeconds: Number(data.serverinfo?.uptime || 0),
        mapName: data.map?.name || '',
        motd: data.motd || '',
      };
    } catch {
      // Falha no JSON, tenta XML
    }
  }

  // Tentativa 2: Formato XML clássico (<tsqp> ou <serverdata>)
  try {
    const xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      trimValues: true,
    });
    const parsedXml = xmlParser.parse(sanitized);
    const root = parsedXml.tsqp || parsedXml.serverdata;

    if (!root) return null;

    const serverInfo = root.serverinfo || {};
    const playersInfo = root.players || {};
    const mapInfo = root.map || {};

    return {
      serverName: serverInfo['@_name'] || 'Servidor OTServ',
      ip: serverInfo['@_ip'] || '',
      port: Number(serverInfo['@_port'] || 7171),
      location: serverInfo['@_location'] || '',
      url: serverInfo['@_url'] || '',
      clientVersion: String(serverInfo['@_client'] || serverInfo['@_version'] || '8.60'),
      playersOnline: Math.max(0, Number(playersInfo['@_online'] || 0)),
      playersMax: Math.max(0, Number(playersInfo['@_max'] || 0)),
      playersPeak: Number(playersInfo['@_peak'] || 0),
      uptimeSeconds: Number(serverInfo['@_uptime'] || 0),
      mapName: mapInfo['@_name'] || '',
      motd: typeof root.motd === 'string' ? root.motd : '',
    };
  } catch {
    return null;
  }
}
