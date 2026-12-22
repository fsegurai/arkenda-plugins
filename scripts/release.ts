// `bun scripts/release.ts <id>`: builds, checks, zips and signs one plugin for a release (the release workflow runs it).
//
//   ARKENDA_PUBLISHER_SIGNING_KEY, ARKENDA_PUBLISHER_KID   the first-party publisher key (GitHub secrets, never printed)
//
// Writes into dist/: <id>-<version>.zip, <id>-<version>.signature.json (the publisherSignature) and <id>-<version>.notes.md
// (the release notes, with the parameters of the marketplace's "Import plugin" pipeline).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { packagePlugin } from './package';
import { changelogLine, changelogSection } from './changelog';
import { buildPlugin, pluginById, REPO_URL, ROOT, registry } from './lib';

const id = process.argv[2];
if (!id) {
  console.error('Usage: bun scripts/release.ts <plugin-id>');
  process.exit(2);
}
const plugin = pluginById(id);
const version = String(plugin.manifest['version']);
const tag = `${id}-v${version}`;
const zipName = `${id}-${version}.zip`;

buildPlugin(plugin);
const check = registry(['check', plugin.pkg]);
if (check.status !== 0) {
  process.stdout.write(check.stdout);
  process.stderr.write(check.stderr);
  console.error(`${id}: the check failed, nothing is signed`);
  process.exit(1);
}
const zip = packagePlugin(id);

// Only this call gets the signing key; the tool's output holds the signature, never the key.
const signed = registry(['sign-release', plugin.pkg, '--plugin', id, '--version', version]);
if (signed.status !== 0) {
  process.stderr.write(signed.stderr);
  console.error(`${id}: signing failed`);
  process.exit(1);
}
const start = signed.stdout.indexOf('{');
const signature = JSON.parse(signed.stdout.slice(start, signed.stdout.lastIndexOf('}') + 1)) as { kid: string; sig: string };
if (typeof signature.kid !== 'string' || typeof signature.sig !== 'string') throw new Error('Unexpected sign-release output');

const dist = join(ROOT, 'dist');
mkdirSync(dist, { recursive: true });
const signatureText = JSON.stringify(signature);
writeFileSync(join(dist, `${id}-${version}.signature.json`), `${JSON.stringify(signature, null, 2)}\n`);

const entry = JSON.stringify(
  Object.fromEntries(
    ['id', 'name', 'description', 'publisher', 'categories', 'repository'].map((field) => [field, plugin.manifest[field]]),
  ),
);
const publisherFile = join(ROOT, 'publisher.json');
const publisher = existsSync(publisherFile)
  ? JSON.stringify(JSON.parse(readFileSync(publisherFile, 'utf8')))
  : '(publisher.json is not in this repository: paste the public entry that `publisher-key` printed)';
const date = new Date().toISOString().slice(0, 10);
const changelog = changelogSection(plugin.dir, version);
if (!changelog) {
  console.error(`${id}: CHANGELOG.md has no section for ${version}, nothing is released`);
  process.exit(1);
}

const notes = `# ${String(plugin.manifest['name'])} ${version}

${String(plugin.manifest['description'])}

Signed release of \`${id}\`. The package is \`${zipName}\`; \`${id}-${version}.signature.json\` is its publisher signature.
Source: [plugins/${id}](${REPO_URL}/tree/main/plugins/${id}).

## What's new

${changelog}

## List it in the marketplace

Run the **Arkenda Marketplace - Import plugin** pipeline (Azure DevOps) with these parameters:

| Parameter | Value |
|-----------|-------|
| url | \`${REPO_URL}/releases/download/${tag}/${zipName}\` |
| plugin | \`${id}\` |
| version | \`${version}\` |
| signature | \`${signatureText}\` |
| changelog | \`${changelogLine(changelog)}\` |
| date | \`${date}\` |
| publisher | Only for the first release of the publisher \`arkenda\`: \`${publisher}\` |
| entry | Only for the first release of this plugin: \`${entry}\` |

Leave \`publisher\` and \`entry\` empty when the registry already lists them. Approving the pull request that the pipeline opens
is the gate: the registry then signs the catalog and lists the plugin.
`;
writeFileSync(join(dist, `${id}-${version}.notes.md`), notes);
console.log(`${tag}: wrote ${zip}, the signature and the release notes under dist/`);
