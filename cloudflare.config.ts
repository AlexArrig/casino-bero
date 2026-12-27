import { bindings, defineConfig, exports } from 'cf/config';
import * as entrypoint from './worker/index.js' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'casino-bero',
    entrypoint,
    compatibilityDate: '2026-12-25',
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
    },
    exports: {
      LobbyRoom: exports.durableObject({ storage: 'sqlite' }),
    },
    env: {
      DB: bindings.d1({
        id: 'ede0bd1a-e9c5-4bff-b3f1-0c96f49a96b9',
        name: 'casino-bero-db',
      }),
      LOBBY: bindings.durableObject({
        worker: 'casino-bero',
        exportName: 'LobbyRoom',
      }),
    },
  },
});
