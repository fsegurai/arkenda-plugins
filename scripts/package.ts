// `bun run package <id>`: zips plugins/<id>/package into dist/<id>-<version>.zip, the file the registry's `import` reads.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pluginById, ROOT, zipFolder } from './lib';

export function packagePlugin(id: string): string {
  const plugin = pluginById(id);
  const out = join(ROOT, 'dist');
  mkdirSync(out, { recursive: true });
  const file = join(out, `${id}-${String(plugin.manifest['version'])}.zip`);
  writeFileSync(file, zipFolder(plugin.pkg));
  return file;
}

if (import.meta.main) {
  const id = process.argv[2];
  if (!id) {
    console.error('Usage: bun run package <plugin-id>');
    process.exit(2);
  }
  console.log(`Wrote ${packagePlugin(id)}`);
}
