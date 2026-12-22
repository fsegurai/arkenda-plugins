/**
 * On this day: a dashboard widget with the notes you wrote on today's date in earlier years.
 * `activate(ctx)` is the plugin's entry point; see the README for what each file does.
 */
import type { Ctx, Disposable, WidgetHandle } from './api';
import { collect } from './compute';
import type { Ymd } from './dates';
import { makeFormatters } from './format';
import { groupByYear } from './select';
import { DEFAULT_SETTINGS, readSettings, SETTINGS_SCHEMA, type Settings } from './settings';
import { STRINGS } from './strings';
import { buildView } from './view';

/** Edits come in bursts: wait for a quiet moment before looking again. */
export const CHANGE_DEBOUNCE_MS = 30_000;
const MAX_TIMER_MS = 2_147_483_000;

export const todayOf = (now: Date): Ymd => ({ y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });

let disposables: Disposable[] = [];
let timers: ReturnType<typeof setTimeout>[] = [];
let generation = 0;

const plugin = {
  async activate(ctx: Ctx, now: () => Date = () => new Date()) {
    let settings: Settings = DEFAULT_SETTINGS;
    let shown = '';
    let widget: WidgetHandle | null = null;
    let running = false;
    let again = false;

    // The settings need `storage`, which the person may leave off: the widget then runs on its defaults.
    try {
      disposables.push(
        await ctx.settings.registerFields(SETTINGS_SCHEMA, (values) => {
          settings = readSettings(values);
          void refresh();
        }),
      );
      settings = readSettings(await ctx.settings.values());
    } catch {
      settings = DEFAULT_SETTINGS;
    }

    widget = await ctx.dashboard.registerWidget({
      id: 'on-this-day',
      view: { blocks: [{ kind: 'text', text: STRINGS.loading, tone: 'muted' }] },
      defaultSize: { w: 4, h: 3 },
      minSize: { w: 3, h: 2 },
      category: 'time',
      places: ['dashboard', 'aside'],
      defaultPlace: 'dashboard',
    });
    disposables.push(widget);

    /** One pass at a time; a request that arrives during a pass runs once more after it. */
    async function refresh(): Promise<void> {
      if (running) {
        again = true;
        generation++;
        return;
      }
      running = true;
      try {
        do {
          again = false;
          const mine = ++generation;
          const result = await collect(ctx, todayOf(now()), settings, () => mine !== generation);
          if (result.stale) continue;
          const view = buildView(groupByYear(result.entries, now().getFullYear(), settings.perYear), settings.radius > 0, makeFormatters());
          const signature = JSON.stringify(view);
          // Only a view that differs is sent.
          if (signature !== shown && widget) {
            await widget.update(view);
            shown = signature;
          }
        } while (again);
      } catch {
        // The notes could not be read (a permission taken away, the app stopping): keep what is shown.
      } finally {
        running = false;
      }
    }

    let debounce: ReturnType<typeof setTimeout> | null = null;
    try {
      disposables.push(
        await ctx.notes.onChange(() => {
          if (debounce) clearTimeout(debounce);
          debounce = setTimeout(() => void refresh(), CHANGE_DEBOUNCE_MS);
          timers.push(debounce);
        }),
      );
    } catch {
      // Without change notifications the widget still refreshes each day.
    }

    // Once a day, just after midnight.
    const nextMidnight = () => {
      const current = now();
      const next = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1, 0, 0, 5);
      timers.push(
        setTimeout(() => {
          void refresh();
          nextMidnight();
        }, Math.min(MAX_TIMER_MS, Math.max(1000, next.getTime() - current.getTime()))),
      );
    };
    nextMidnight();

    await refresh();
  },

  async deactivate() {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    for (const disposable of disposables) await disposable.dispose();
    disposables = [];
    generation++;
  },
};

export default plugin;
