import { describe, expect, test } from 'bun:test';
import { caretColumn, findTables, formatTable, mapTables, parseTable, sortTable, splitRow, transposeTable } from './table';

const table = (text: string) => parseTable(text.split('\n'));

describe('splitRow and parseTable', () => {
  test('unescapes pipes and trims cells', () => {
    expect(splitRow('| a \\| b | c |')).toEqual(['a | b', 'c']);
    expect(splitRow('a | b')).toEqual(['a', 'b']);
  });

  test('keeps alignment and pads short rows', () => {
    const t = table('| a | b | c |\n| :--- | :---: | ---: |\n| 1 |');
    expect(t.align).toEqual(['left', 'center', 'right']);
    expect(t.rows).toEqual([['1', '', '']]);
  });

  test('formatTable escapes pipes and writes the alignment row', () => {
    const t = table('| a | b |\n| :-- | --: |\n| x \\| y | 2 |');
    expect(formatTable(t)).toBe('| a | b |\n| :--- | ---: |\n| x \\| y | 2 |');
  });
});

describe('sortTable', () => {
  test('numbers sort as numbers, not text', () => {
    const t = table('| n |\n| --- |\n| 10 |\n| 9 |\n| -2 |\n| 1.5 |');
    expect(sortTable(t, 0, 'asc').rows.map((r) => r[0])).toEqual(['-2', '1.5', '9', '10']);
    expect(sortTable(t, 0, 'desc').rows.map((r) => r[0])).toEqual(['10', '9', '1.5', '-2']);
  });

  test('text sorts with natural order and ignores case', () => {
    const t = table('| s |\n| --- |\n| item 10 |\n| Item 2 |\n| apple |');
    expect(sortTable(t, 0, 'asc').rows.map((r) => r[0])).toEqual(['apple', 'Item 2', 'item 10']);
  });

  test('a column with one non-number sorts as text', () => {
    const t = table('| s |\n| --- |\n| 10 |\n| 9 |\n| n/a |');
    expect(sortTable(t, 0, 'asc').rows.map((r) => r[0])).toEqual(['9', '10', 'n/a']);
  });

  test('empty cells go last in both directions', () => {
    const t = table('| s |\n| --- |\n|  |\n| b |\n| a |');
    expect(sortTable(t, 0, 'asc').rows.map((r) => r[0])).toEqual(['a', 'b', '']);
    expect(sortTable(t, 0, 'desc').rows.map((r) => r[0])).toEqual(['b', 'a', '']);
  });

  test('is stable, also when descending', () => {
    const t = table('| k | id |\n| --- | --- |\n| a | 1 |\n| b | 2 |\n| a | 3 |\n| b | 4 |');
    expect(sortTable(t, 0, 'asc').rows.map((r) => r[1])).toEqual(['1', '3', '2', '4']);
    expect(sortTable(t, 0, 'desc').rows.map((r) => r[1])).toEqual(['2', '4', '1', '3']);
  });

  test('keeps the header, the alignment and escaped pipes', () => {
    const t = table('| name | n |\n| :-- | --: |\n| b \\| c | 2 |\n| a | 1 |');
    const sorted = sortTable(t, 0, 'asc');
    expect(sorted.header).toEqual(['name', 'n']);
    expect(formatTable(sorted)).toBe('| name | n |\n| :--- | ---: |\n| a | 1 |\n| b \\| c | 2 |');
  });

  test('refuses a column the table lacks', () => {
    expect(() => sortTable(table('| a |\n| --- |\n| 1 |'), 1, 'asc')).toThrow('Column 2 does not exist');
  });
});

describe('transposeTable', () => {
  test('the header row becomes the first column and alignment resets', () => {
    const t = table('| h1 | h2 | h3 |\n| :-- | --: | :-: |\n| a | b | c |\n| d | e | f |');
    const x = transposeTable(t);
    expect(x.header).toEqual(['h1', 'a', 'd']);
    expect(x.rows).toEqual([['h2', 'b', 'e'], ['h3', 'c', 'f']]);
    expect(x.align).toEqual([null, null, null]);
  });

  test('twice gives the cells back', () => {
    const t = table('| a | b |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |');
    expect(transposeTable(transposeTable(t)).rows).toEqual(t.rows);
  });
});

describe('mapTables', () => {
  test('changes only the tables and keeps the text around them', () => {
    const text = 'before\n\n| a |\n| --- |\n| 2 |\n| 1 |\n\nafter';
    const out = mapTables(text, (t) => formatTable(sortTable(t, 0, 'asc')));
    expect(out).toEqual({ text: 'before\n\n| a |\n| --- |\n| 1 |\n| 2 |\n\nafter', count: 1 });
  });

  test('finds several tables, keeps CRLF, and reports none', () => {
    expect(findTables('| a |\r\n| - |\r\n| 1 |\r\n\r\n| b |\r\n| - |\r\n| 2 |').blocks).toHaveLength(2);
    expect(mapTables('| a |\r\n| - |\r\n| 1 |', formatTable).text).toBe('| a |\r\n| --- |\r\n| 1 |');
    expect(mapTables('just text | with a pipe', formatTable).count).toBe(0);
  });
});

describe('mapTables with a limit', () => {
  test('changes only the first table', () => {
    const text = '| a |\n| - |\n| 1 |\n\ntext\n\n| b |\n| - |\n| 2 |';
    const out = mapTables(text, () => 'X', 1);
    expect(out).toEqual({ text: 'X\n\ntext\n\n| b |\n| - |\n| 2 |', count: 1 });
  });
});

describe('caretColumn', () => {
  const text = '| name | qty | note |\n| --- | ---: | --- |\n| a \\| b | 2 | x |';
  const at = (line: number, needle: string, shift = 0) => {
    const start = text.split('\n').slice(0, line).join('\n').length + (line ? 1 : 0);
    return start + (text.split('\n')[line] as string).indexOf(needle) + shift;
  };

  test('first, middle and last column', () => {
    expect(caretColumn(text, at(0, 'name', 2))).toBe(0);
    expect(caretColumn(text, at(0, 'qty', 1))).toBe(1);
    expect(caretColumn(text, at(0, 'note', 3))).toBe(2);
  });

  test('the pipe at the edges belongs to the first and last column', () => {
    expect(caretColumn(text, 0)).toBe(0);
    expect(caretColumn(text, 1)).toBe(0);
    expect(caretColumn(text, (text.split('\n')[0] as string).length)).toBe(2);
  });

  test('an escaped pipe does not start a column', () => {
    expect(caretColumn(text, at(2, 'b', 0))).toBe(0);
    expect(caretColumn(text, at(2, '2'))).toBe(1);
    expect(caretColumn(text, at(2, 'x'))).toBe(2);
  });

  test('a caret on the separator row finds its column', () => {
    expect(caretColumn(text, at(1, '---:', 2))).toBe(1);
    expect(caretColumn(text, at(1, '--- |', 1))).toBe(0);
  });

  test('a table with no outer pipes and an offset outside the text', () => {
    const bare = 'a | b | c\n- | - | -';
    expect(caretColumn(bare, 0)).toBe(0);
    expect(caretColumn(bare, 4)).toBe(1);
    expect(caretColumn(bare, 8)).toBe(2);
    expect(caretColumn(bare, 999)).toBe(2);
    expect(caretColumn(bare, -5)).toBe(0);
  });
});
