import { describe, expect, test } from 'bun:test';
import plugin from './main';

const TABLE = '| n | v |\n| --- | --- |\n| b | 2 |\n| a | 1 |';

function setup(note: string, from: number, to: number, opts: { stale?: boolean; noEditor?: boolean } = {}) {
  const commands = new Map<string, () => void | Promise<void>>();
  const toasts: string[] = [];
  const writes: { from: number; to: number; text: string; expect: string; noteId?: string }[] = [];
  const ctx = {
    commands: { register: async (c: { id: string; run(): void | Promise<void> }) => void commands.set(c.id, c.run) },
    editor: {
      async getSelection(options?: { expand?: string }) {
        if (opts.noEditor) return null;
        const expand = options?.expand ?? 'none';
        if (from === to && expand === 'table') {
          const start = note.indexOf('| n');
          const t = note.slice(start);
          if (from < start) return null;
          return { text: t, from: start, to: start + t.length, noteId: 'n1', expanded: 'table' as const };
        }
        return { text: note.slice(from, to), from, to, noteId: 'n1', expanded: 'none' as const };
      },
      async replaceRange(input: (typeof writes)[number]) {
        writes.push(input);
        return !opts.stale;
      },
    },
    notifications: { show: async (n: { title: string }) => void toasts.push(n.title) },
  };
  return { commands, toasts, writes, ctx };
}

async function run(id: string, s: ReturnType<typeof setup>) {
  await plugin.activate(s.ctx);
  await s.commands.get(id)?.();
}

describe('commands', () => {
  test('sort uses the column at the caret and replaces the table once', async () => {
    const note = `intro\n${TABLE}`;
    const caret = note.indexOf('| v') + 3; // in the second column
    const s = setup(note, caret, caret);
    await run('sort-ascending', s);
    expect(s.writes).toHaveLength(1);
    expect(s.writes[0]).toMatchObject({ from: 6, to: note.length, expect: TABLE, noteId: 'n1' });
    expect(s.writes[0]?.text).toBe('| n | v |\n| --- | --- |\n| a | 1 |\n| b | 2 |');
    expect(s.toasts).toEqual(['Sorted by column 2']);
  });

  test('descending, first column when the selection has no caret', async () => {
    const s = setup(TABLE, 0, TABLE.length);
    await run('sort-descending', s);
    expect(s.writes[0]?.text).toBe('| n | v |\n| --- | --- |\n| b | 2 |\n| a | 1 |');
    expect(s.toasts).toEqual(['Sorted by column 1']);
  });

  test('transpose', async () => {
    const s = setup(TABLE, 0, TABLE.length);
    await run('transpose', s);
    expect(s.writes[0]?.text).toBe('| n | b | a |\n| --- | --- | --- |\n| v | 2 | 1 |');
  });

  test('table to csv replaces the table in place', async () => {
    const s = setup(TABLE, 0, 0);
    await run('table-to-csv', s);
    expect(s.writes[0]?.text).toBe('n,v\nb,2\na,1');
  });

  test('csv to table converts the plain selection', async () => {
    const s = setup('a,b\n1,2', 0, 7);
    await run('csv-to-table', s);
    expect(s.writes[0]?.text).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |');
  });

  test('no editor or no table says so and writes nothing', async () => {
    const none = setup('x', 0, 0, { noEditor: true });
    await run('sort-ascending', none);
    expect(none.toasts).toEqual(['Put the caret in a table first']);
    const text = setup('just text', 0, 4);
    await run('transpose', text);
    expect(text.toasts).toEqual(['Put the caret in a table first']);
    expect(none.writes.length + text.writes.length).toBe(0);
  });

  test('a stale range says the note changed', async () => {
    const s = setup(TABLE, 0, TABLE.length, { stale: true });
    await run('transpose', s);
    expect(s.toasts).toEqual(['The note changed; try again']);
  });
});
