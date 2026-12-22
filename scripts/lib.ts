// Shared helpers of the repository scripts: finding the plugins, running the registry tool and zipping a package.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deflateRawSync } from 'node:zlib';

export const ROOT = resolve(import.meta.dir, '..');
export const REGISTRY_TOOL = join(ROOT, 'tools', 'arkenda-registry.js');
export const REPO_URL = 'https://github.com/fsegurai/arkenda-plugins';

export interface PluginFolder {
  readonly id: string;
  /** `plugins/<id>`: the sources, the README and, for a plugin with code, its own `package.json`. */
  readonly dir: string;
  /** `plugins/<id>/package`: what `check`, `sign-release` and the zip read. */
  readonly pkg: string;
  readonly manifest: Record<string, unknown>;
}

/** Every folder of `plugins/` that has a package (a manifest), sorted by name. */
export function listPlugins(): PluginFolder[] {
  const base = join(ROOT, 'plugins');
  return readdirSync(base)
    .filter((name) => statSync(join(base, name)).isDirectory())
    .sort()
    .map((id) => {
      const dir = join(base, id);
      const pkg = join(dir, 'package');
      const manifestPath = join(pkg, 'arkenda-plugin.json');
      if (!existsSync(manifestPath)) throw new Error(`plugins/${id}: package/arkenda-plugin.json is missing`);
      return { id, dir, pkg, manifest: JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown> };
    });
}

export function pluginById(id: string): PluginFolder {
  const found = listPlugins().find((plugin) => plugin.id === id);
  if (!found) throw new Error(`No plugin "${id}" under plugins/ (${listPlugins().map((p) => p.id).join(', ')})`);
  return found;
}

/** Runs the vendored registry tool; the environment is passed as given (a signing key only reaches `sign-release`). */
export function registry(args: string[], env: NodeJS.ProcessEnv = process.env) {
  const run = spawnSync('bun', [REGISTRY_TOOL, ...args], { cwd: ROOT, encoding: 'utf8', env });
  return { status: run.status ?? 1, stdout: run.stdout ?? '', stderr: run.stderr ?? '' };
}

/** Runs the plugin's own `build` script, when its folder has a `package.json` with one (a plugin with code). */
export function buildPlugin(plugin: PluginFolder): void {
  const file = join(plugin.dir, 'package.json');
  if (!existsSync(file)) return;
  const scripts = (JSON.parse(readFileSync(file, 'utf8')) as { scripts?: Record<string, string> }).scripts ?? {};
  if (!scripts['build']) return;
  const run = spawnSync('bun', ['run', 'build'], { cwd: plugin.dir, stdio: 'inherit' });
  if (run.status !== 0) throw new Error(`plugins/${plugin.id}: build failed`);
}

function filesOf(dir: string, prefix = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === '.DS_Store') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...filesOf(full, `${prefix}${name}/`));
    else out.push(`${prefix}${name}`);
  }
  return out;
}

/**
 * A plain zip (deflate, no zip64, a fixed timestamp so the same package gives the same bytes) of the files of `dir`, with the
 * manifest at the root: what `readPluginZip` of the app and `import` of the registry tool read.
 */
export function zipFolder(dir: string): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const path of filesOf(dir)) {
    const data = readFileSync(join(dir, path));
    const packed = deflateRawSync(data, { level: 9 });
    const name = Buffer.from(path, 'utf8');
    const crc = Bun.hash.crc32(data) >>> 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(0, 10); // time
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, packed);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length / 2, 8);
  end.writeUInt16LE(centrals.length / 2, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}
