// Round 38, King 1. Runs one file only, with the repo's own vite settings (plugins, defines). From the repo root:
//   npx vitest run --config reports/king1/round38-loader/vitest.r38.config.ts
// The file is named *.r38.ts so the repo's own `npm test` never picks it up.
import base from '../../../vite.config';

const b = base as any;
export default { ...b, test: { ...(b.test ?? {}), include: ['reports/king1/round38-loader/*.r38.ts'], environment: 'node', testTimeout: 120000 } };
