import { Queue, Worker, QueueEvents } from 'bullmq';
import { redisConnection } from './redis';
import { db } from './db';
import { config } from './config';
import { initGeoIP } from './crawler/geoip';
import { processServerCrawl } from './crawler/processor';
import { runMetricsRollup } from './crawler/rollup';

const QUEUE_NAME = 'server-crawl-queue';

export const crawlQueue = new Queue(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 200,
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  },
});

async function dispatchAllActiveServers(): Promise<void> {
  try {
    const res = await db.query(
      `SELECT id, ip_or_host, port FROM servers WHERE is_active = TRUE ORDER BY last_check_at ASC NULLS FIRST`
    );

    for (const server of res.rows) {
      await crawlQueue.add(
        'probe-server',
        {
          serverId: server.id,
          ipOrHost: server.ip_or_host,
          port: server.port,
        },
        {
          jobId: `probe-${server.id}-${Math.floor(Date.now() / (config.crawlIntervalSeconds * 1000))}`,
        }
      );
    }
    console.log(`[Scheduler] ${res.rows.length} servidores enfileirados para varredura.`);
  } catch (err: any) {
    console.error('[Scheduler Error]:', err.message);
  }
}

async function startWorker(): Promise<void> {
  console.log('=== OTServList Worker Engine Inicializando ===');
  await initGeoIP();

  // Inicializa o Worker BullMQ
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      await processServerCrawl(job.data);
    },
    {
      connection: redisConnection,
      concurrency: config.workerConcurrency,
    }
  );

  worker.on('completed', (job) => {
    // Silencioso em produção para economizar I/O
  });

  worker.on('failed', (job, err) => {
    console.warn(`[Job Failed] Servidor ${job?.data?.serverId}: ${err.message}`);
  });

  // Dispara a primeira rodada imediatamente
  await dispatchAllActiveServers();

  // Intervalo recorrente de varredura (ex: a cada 90 segundos)
  setInterval(() => {
    dispatchAllActiveServers();
  }, config.crawlIntervalSeconds * 1000);

  // Intervalo de Rollup Horário (a cada 30 minutos)
  setInterval(() => {
    runMetricsRollup();
  }, 30 * 60 * 1000);

  console.log(`[Worker Engine] Ativo com concorrência ${config.workerConcurrency}. Ciclo: ${config.crawlIntervalSeconds}s.`);
}

startWorker().catch((err) => {
  console.error('[Worker Fatal Error]:', err);
  process.exit(1);
});
