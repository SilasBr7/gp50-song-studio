import { defineConfig } from './VLTN-Tone-Studio/app/node_modules/vitest/dist/config.js';
import { fileURLToPath } from 'node:url';
const at = p => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: { alias: { '@': at('./VLTN-Tone-Studio/app/src/renderer/src'), '@shared': at('./VLTN-Tone-Studio/app/src/shared') } },
  test: { environment: 'jsdom', include: [at('./audit-extra.test.ts')], testTimeout: 30000 },
});
