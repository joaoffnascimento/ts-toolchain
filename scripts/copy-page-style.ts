import { chmodSync, copyFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);

copyFileSync(new URL('src/tech-guide/page/style.css', root), new URL('dist/tech-guide/page/style.css', root));
// tsc does not mark the command as executable, and a linked bin needs it.
chmodSync(new URL('dist/cli/main.js', root), 0o755);
