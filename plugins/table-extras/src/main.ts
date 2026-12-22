/**
 * Table extras: sort, transpose and CSV conversion of Markdown tables, through the clipboard. The plugin API has no selection or
 * caret, so each command reads the clipboard (copy the table first), changes the tables in it and writes the result back (paste it).
 * Permissions: `commands` and `clipboard` (needed); `storage` (the sort column setting) and `notifications` (a status line) are optional.
 */
import { csvToTable, tableToCsv } from './csv';
import { formatTable, findTables, mapTables, sortTable, TableError, transposeTable } from './table';

interface Ctx {
  commands: { register(command: { id: string; run(): void | Promise<void> }): Promise<unknown> };
  clipboard: { readText(): Promise<string>; writeText(text: string): Promise<void> };
  notifications: { show(notification: { title: string; body?: string }): Promise<void> };
  settings: {
    registerFields(schema: unknown, onChange: (values: Record<string, unknown>) => void): Promise<unknown>;
    values(): Promise<Record<string, unknown>>;
  };
}

const SETTINGS = {
  version: 1,
  fields: [
    {
      key: 'column',
      type: 'number',
      label: 'Sort column',
      description: 'The column the sort commands use, counting from 1 at the left.',
      min: 1,
      max: 50,
      step: 1,
      default: 1,
    },
  ],
};

const plugin = {
  async activate(ctx: Ctx) {
    let column = 1;
    const readColumn = (values: Record<string, unknown>) => {
      const value = Number(values['column']);
      column = Number.isInteger(value) && value >= 1 ? value : 1;
    };
    try {
      await ctx.settings.registerFields(SETTINGS, readColumn);
      readColumn(await ctx.settings.values());
    } catch {
      // `storage` is optional: without it the first column is used.
    }

    const say = async (title: string, body?: string) => {
      try {
        await ctx.notifications.show(body ? { title, body } : { title });
      } catch {
        // `notifications` is optional.
      }
    };

    /** Reads the clipboard, runs `change` on it, writes the result back and says what happened. */
    const run = (id: string, change: (text: string) => { text: string; done: string } | { empty: string }) =>
      ctx.commands.register({
        id,
        async run() {
          try {
            const result = change(await ctx.clipboard.readText());
            if ('empty' in result) return say(result.empty);
            await ctx.clipboard.writeText(result.text);
            await say(result.done, 'Paste it where you want it.');
          } catch (error) {
            await say(error instanceof TableError ? error.message : 'The clipboard is not available.');
          }
        },
      });

    const NO_TABLE = { empty: 'No Markdown table on the clipboard. Copy one first.' };
    const sorter = (direction: 'asc' | 'desc') => (text: string) => {
      const out = mapTables(text, (table) => formatTable(sortTable(table, column - 1, direction)));
      return out.count === 0 ? NO_TABLE : { text: out.text, done: `Sorted by column ${column}` };
    };

    await run('sort-ascending', sorter('asc'));
    await run('sort-descending', sorter('desc'));
    await run('transpose', (text) => {
      const out = mapTables(text, (table) => formatTable(transposeTable(table)));
      return out.count === 0 ? NO_TABLE : { text: out.text, done: 'Table transposed' };
    });
    await run('csv-to-table', (text) =>
      text.trim() === ''
        ? { empty: 'Copy some CSV or TSV text first.' }
        : { text: formatTable(csvToTable(text)), done: 'Converted to a table' },
    );
    await run('table-to-csv', (text) => {
      const first = findTables(text).blocks[0];
      return first ? { text: tableToCsv(first.table), done: 'Converted to CSV' } : NO_TABLE;
    });
  },
};

export default plugin;
