// Writes the bundle's hash into the manifest's `integrity` (sha256- and the base64 of its SHA-256).
// Runs with Node.js 22 or later, or Bun: `node scripts/integrity.mjs`.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const manifestPath = join('package', 'arkenda-plugin.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const bundle = readFileSync(join('package', manifest.entry));
manifest.integrity = `sha256-${createHash('sha256').update(bundle).digest('base64')}`;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${manifestPath}: integrity ${manifest.integrity}`);
