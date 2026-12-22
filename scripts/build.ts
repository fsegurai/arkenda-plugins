// `bun run build`: runs the `build` script of every plugin that has one (a plugin with code). A data pack has none: its package/ is the source.
import { buildPlugin, listPlugins } from './lib';

for (const plugin of listPlugins()) {
  buildPlugin(plugin);
  console.log(`built ${plugin.id}`);
}
