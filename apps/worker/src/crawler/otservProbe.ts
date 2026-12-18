import net from 'node:net';
import { OTServProbeResult } from '@otservlist/shared';
import { resolveSafeHost } from './security';
import { config } from '../config';

export async function probeOTServ(
  hostOrIp: string,
  port: number = 7171,
  timeoutMs: number = config.probeTimeoutMs
): Promise<OTServProbeResult & { resolvedIp?: string }> {
  const startTime = Date.now();

  try {
    // 1. Resolução DNS e verificação anti-SSRF
    const resolvedIp = await resolveSafeHost(hostOrIp);

    // Permite apenas as portas padrão de OTServ
    if (port !== 7171 && port !== 7172) {
      return {
        isOnline: false,
        latencyMs: 0,
        resolvedIp,
        error: 'INVALID_PORT: Apenas portas 7171 e 7172 são permitidas',
      };
    }

    // 2. Conexão TCP direta com socket
    return await new Promise((resolve) => {
      const socket = new net.Socket();
      let responseBuffer = Buffer.alloc(0);
      let closed = false;

      const finish = (result: OTServProbeResult) => {
        if (!closed) {
          closed = true;
          socket.destroy();
          resolve({ ...result, resolvedIp });
        }
      };

      socket.setTimeout(timeoutMs);

      socket.connect(port, resolvedIp, () => {
        // Handshake binário OTServ Status: 0xFF 0xFF 0x01 'info'
        const packet = Buffer.from([0xff, 0xff, 0x01, 0x69, 0x6e, 0x66, 0x6f]);
        socket.write(packet);
      });

      socket.on('data', (chunk) => {
        responseBuffer = Buffer.concat([responseBuffer, chunk]);
        const text = responseBuffer.toString('utf-8');
        // Se a resposta XML ou JSON estiver completa
        if (
          text.includes('</tsqp>') ||
          text.includes('</serverdata>') ||
          (text.trim().startsWith('{') && text.trim().endsWith('}'))
        ) {
          const latencyMs = Math.max(1, Date.now() - startTime);
          finish({
            isOnline: true,
            latencyMs,
            rawPayload: text,
          });
        }
      });

      socket.on('timeout', () => {
        finish({
          isOnline: false,
          latencyMs: timeoutMs,
          error: 'SOCKET_TIMEOUT',
        });
      });

      socket.on('error', (err) => {
        finish({
          isOnline: false,
          latencyMs: Date.now() - startTime,
          error: err.message,
        });
      });

      socket.on('close', () => {
        if (!closed) {
          const latencyMs = Math.max(1, Date.now() - startTime);
          if (responseBuffer.length > 0) {
            finish({
              isOnline: true,
              latencyMs,
              rawPayload: responseBuffer.toString('utf-8'),
            });
          } else {
            finish({
              isOnline: false,
              latencyMs,
              error: 'EMPTY_RESPONSE',
            });
          }
        }
      });
    });
  } catch (err: any) {
    return {
      isOnline: false,
      latencyMs: 0,
      error: err.message || 'PROBE_FAILED',
    };
  }
}
