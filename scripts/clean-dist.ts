import { rmSync } from 'node:fs';

// Stale files from a renamed module would otherwise ship inside the tarball.
rmSync(new URL('../dist', import.meta.url), { recursive: true, force: true });
