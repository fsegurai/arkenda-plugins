/**
 * Table extras: sort, transpose and CSV conversion of Markdown tables, edited in place through the editor API.
 * Each command reads the selection (or, with the caret in a table and nothing selected, the whole table), changes it with the pure
 * functions of `table.ts` and `csv.ts`, and writes it back as one undo step only if the note did not change meanwhile.
 * Permissions: `commands` and `editor` (needed); `notifications` (a status line) is optional.
 */
import { csvToTable, tableToCsv } from './csv';
import { caretColumn, formatTable, mapTables, sortTable, TableError, transposeTable } from './table';

type Expand = 'none' | 'block' | 'table';

interface Selection {
  text: string;
  from: number;
  to: number;
  noteId?: string;
  expanded: Expand;
}

interface Ctx {
  commands: { register(command: { id: string; run(): void | Promise<void> }): Promise<unknown> };
  editor: {
    getSelection(options?: { expand?: Expand }): Promise<Selection | null>;
    replaceRange(input: { from: number; to: number; text: string; expect: string; noteId?: string }): Promise<boolean>;
  };
  notifications: { show(notification: { title: string; body?: string }): Promise<void> };
}

const NO_TABLE = 'Put the caret in a table first';
const CHANGED = 'The note changed; try again';

const plugin = {
  async activate(ctx: Ctx) {
    const say = async (title: string, body?: string) => {
      try {
        await ctx.notifications.show(body ? { title, body } : { title });
      } catch {
        // `notifications` is optional.
      }
    };

    /** Writes `text` over the selection; says so when the note moved on. */
    const replace = async (selection: Selection, text: string, done: string) => {
      const ok = await ctx.editor.replaceRange({
        from: selection.from,
        to: selection.to,
        text,
        expect: selection.text,
        ...(selection.noteId === undefined ? {} : { noteId: selection.noteId }),
      });
      await say(ok ? done : CHANGED);
    };

    /** The commands that change tables: the selection, or the table at the caret. */
    const onTables = (id: string, change: (selection: Selection, caret: number | null) => { text: string; done: string } | null) =>
      ctx.commands.register({
        id,
        async run() {
          try {
            const selection = await ctx.editor.getSelection({ expand: 'table' });
            if (!selection) return say(NO_TABLE);
            // The caret is only known when nothing is selected: the plain read gives `from === to`.
            let caret: number | null = null;
            if (selection.expanded !== 'none') {
              const plain = await ctx.editor.getSelection({ expand: 'none' });
              if (plain && plain.from === plain.to && plain.noteId === selection.noteId) caret = plain.from - selection.from;
            }
            const result = change(selection, caret);
            if (!result) return say(NO_TABLE);
            await replace(selection, result.text, result.done);
          } catch (error) {
            await say(error instanceof TableError ? error.message : 'The editor is not available.');
          }
        },
      });

    const sorter = (direction: 'asc' | 'desc') => (selection: Selection, caret: number | null) => {
      // The column at the caret; without a caret (a selection, or none given) the first column.
      const column = caret === null ? 0 : caretColumn(selection.text, caret);
      const out = mapTables(selection.text, (table) => formatTable(sortTable(table, column, direction)));
      return out.count === 0 ? null : { text: out.text, done: `Sorted by column ${column + 1}` };
    };

    await onTables('sort-ascending', sorter('asc'));
    await onTables('sort-descending', sorter('desc'));
    await onTables('transpose', (selection) => {
      const out = mapTables(selection.text, (table) => formatTable(transposeTable(table)));
      return out.count === 0 ? null : { text: out.text, done: 'Table transposed' };
    });
    await onTables('table-to-csv', (selection) => {
      const out = mapTables(selection.text, tableToCsv, 1);
      return out.count === 0 ? null : { text: out.text, done: 'Converted to CSV' };
    });

    await ctx.commands.register({
      id: 'csv-to-table',
      async run() {
        try {
          const selection = await ctx.editor.getSelection({ expand: 'none' });
          if (!selection) return say('Open a note and select the CSV or TSV text first');
          if (selection.text.trim() === '') return say('Select some CSV or TSV text first');
          await replace(selection, formatTable(csvToTable(selection.text)), 'Converted to a table');
        } catch (error) {
          await say(error instanceof TableError ? error.message : 'The editor is not available.');
        }
      },
    });
  },
};

export default plugin;
