import { describe, expect, test } from 'bun:test';
import { csvToTable, detectDelimiter, parseCsv, tableToCsv } from './csv';
import { formatTable, parseTable } from './table';

describe('detectDelimiter', () => {
  test('picks each delimiter', () => {
    expect(detectDelimiter('a,b,c')).toBe(',');
    expect(detectDelimiter('a;b;c')).toBe(';');
    expect(detectDelimiter('a\tb\tc')).toBe('\t');
    expect(detectDelimiter('a;b,c;d')).toBe(';');
    expect(detectDelimiter('single')).toBe(',');
  });

  test('ignores delimiters inside quotes', () => {
    expect(detectDelimiter('"a,b,c";d')).toBe(';');
  });
});

describe('parseCsv', () => {
  test('quotes, embedded delimiters, escaped quotes and newlines', () => {
    expect(parseCsv('a,"b,c","say ""hi""","l1\nl2"\n1,2,3,4')).toEqual([
      ['a', 'b,c', 'say "hi"', 'l1\nl2'],
      ['1', '2', '3', '4'],
    ]);
  });

  test('CRLF, CR, a trailing newline and blank lines', () => {
    expect(parseCsv('a,b\r\n1,2\r\n\r\n3,4\r\n')).toEqual([['a', 'b'], ['1', '2'], ['3', '4']]);
    expect(parseCsv('a,b\r1,2')).toEqual([['a', 'b'], ['1', '2']]);
  });

  test('each delimiter, and empty fields', () => {
    expect(parseCsv('a;b;;d')).toEqual([['a', 'b', '', 'd']]);
    expect(parseCsv('a\t"b\tc"\td')).toEqual([['a', 'b\tc', 'd']]);
    expect(parseCsv('"",x')).toEqual([['', 'x']]);
  });

  test('an unclosed quote is an error', () => {
    expect(() => parseCsv('a,"b')).toThrow('not closed');
  });
});

describe('csvToTable and tableToCsv', () => {
  test('builds a table with a header, padded rows and <br> for line breaks', () => {
    const t = csvToTable('name,note\nAda,"line 1\nline 2"\nBob');
    expect(formatTable(t)).toBe('| name | note |\n| --- | --- |\n| Ada | line 1<br>line 2 |\n| Bob |  |');
  });

  test('pipes in the CSV are escaped in the table', () => {
    expect(formatTable(csvToTable('a,b\nx|y,2'))).toContain('| x\\|y | 2 |');
  });

  test('refuses empty text', () => {
    expect(() => csvToTable('  \n')).toThrow('no CSV text');
  });

  test('round trip from a table to CSV and back', () => {
    const source = '| name | note | n |\n| --- | --- | --- |\n| Ada, L. | said "hi" | 1 |\n| a\\|b | l1<br>l2 | 2 |';
    const table = parseTable(source.split('\n'));
    const csv = tableToCsv(table);
    expect(csv).toBe('name,note,n\n"Ada, L.","said ""hi""",1\na|b,"l1\nl2",2');
    expect(formatTable(csvToTable(csv))).toBe(source);
  });

  test('a round trip through TSV and semicolons parses back to the same table', () => {
    const rows = [['a', 'b'], ['1', '2']];
    expect(parseCsv('a;b\n1;2')).toEqual(rows);
    expect(parseCsv('a\tb\n1\t2')).toEqual(rows);
  });
});
