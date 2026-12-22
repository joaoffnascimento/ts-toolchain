import { createVitestConfig } from '@joaoffnascimento/ts-toolchain/vitest';

export default createVitestConfig({
  coverage: {
    include: ['apps/server/src/**/*.ts'],
    thresholds: { 'apps/server/src/domain/**': { lines: 100, branches: 100 } },
  },
});
