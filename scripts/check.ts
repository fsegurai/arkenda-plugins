// `bun run ci:check`: builds every plugin, then checks it the way the app does (the registry tool's `check`) and against the
// conventions of this repository. Any error fails; no secret is read.
import { buildPlugin, listPlugins, REGISTRY_TOOL, registry, REPO_URL } from './lib';

let failed = 0;
const fail = (message: string) => {
  console.error(`error   ${message}`);
  failed++;
};

for (const plugin of listPlugins()) {
  const { id, manifest } = plugin;
  console.log(`== ${id}`);
  buildPlugin(plugin);

  // This repository's conventions (the app's schema is checked below).
  if (manifest['id'] !== id) fail(`${id}: the manifest id is "${String(manifest['id'])}", the folder is "${id}"`);
  if (manifest['publisher'] !== 'arkenda') fail(`${id}: the publisher is "${String(manifest['publisher'])}", not "arkenda"`);
  if (manifest['license'] !== 'MIT') fail(`${id}: the license is "${String(manifest['license'])}", not "MIT"`);
  if (manifest['repository'] !== `${REPO_URL}/tree/main/plugins/${id}`)
    fail(`${id}: repository must be ${REPO_URL}/tree/main/plugins/${id}`);

  const result = registry(['check', plugin.pkg]);
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  if (result.status !== 0) fail(`${id}: the registry tool's check failed (${REGISTRY_TOOL})`);
}

if (failed > 0) {
  console.error(`\n${failed} problem(s).`);
  process.exit(1);
}
console.log('\nEvery plugin passes.');
