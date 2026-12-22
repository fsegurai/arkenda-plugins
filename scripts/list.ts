// `bun scripts/list.ts`: one line per plugin, "<id> <version>" (the release workflow reads it).
import { listPlugins } from './lib';

for (const { id, manifest } of listPlugins()) console.log(`${id} ${String(manifest['version'])}`);
