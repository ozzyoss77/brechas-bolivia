import { config } from './scripts/config.mjs'
import { bindings, defineConfig, exports } from 'cf/config'
export default defineConfig({
  accountId: config.accountId,
  worker: {
    name: 'brechas-bolivia',
    entrypoint: './src/worker.ts',
    compatibilityDate: '2026-12-10',
    domains: config.zona ? ['brechasbo.com'] : [],
    workersDev: false,
    previewUrls: false,
    observability: {
      // Las búsquedas van en ?q= y no deben quedar en los logs.
      redactQueryString: true,
      logs: { enabled: true, invocationLogs: true, persist: true },
    },
    assets: { runWorkerFirst: ['/api/*', '/mcp', '/mcp/'] },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ id: config.baseDatos }),
      AVISOS: bindings.kv({ id: config.namespace }),
      BUSQUEDAS: bindings.rateLimit({ namespace: '20261224', simple: { limit: 120, period: 60 } }),
      TURNSTILE: bindings.secret(),
      ...(config.zona ? { ALERTA_BUZON: bindings.secret() } : {}),
    },
    exports: {
      Limite: exports.durableObject({ storage: 'sqlite' }),
      AlertaBuzon: exports.durableObject({ storage: 'sqlite' }),
    },
  },
})
