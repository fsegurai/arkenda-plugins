// A Markdown table as data: parsing, writing, sorting and transposing. Pure functions, no plugin API.

export type Align = 'left' | 'center' | 'right' | null;

export interface Table {
  readonly header: readonly string[];
  /** One entry per column. */
  readonly align: readonly Align[];
  readonly rows: readonly (readonly string[])[];
}

export class TableError extends Error {}

const SEPARATOR_CELL = /^:?-+:?$/;

/** Splits one table line into trimmed cells; `\|` is a pipe inside a cell. */
export function splitRow(line: string): string[] {
  let text = line.trim();
  if (text.startsWith('|')) text = text.slice(1);
  if (text.endsWith('|') && !text.endsWith('\\|')) text = text.slice(0, -1);
  const cells: string[] = [];
  let cell = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] as string;
    if (ch === '\\' && text[i + 1] === '|') {
      cell += '|';
      i++;
    } else if (ch === '|') {
      cells.push(cell.trim());
      cell = '';
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

export function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}

function isSeparatorRow(line: string): boolean {
  if (!line.includes('-') || !line.includes('|')) return false;
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => SEPARATOR_CELL.test(cell));
}

function alignOf(cell: string): Align {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  return left && right ? 'center' : left ? 'left' : right ? 'right' : null;
}

function pad<T>(list: readonly T[], width: number, fill: T): T[] {
  return list.length >= width ? [...list] : [...list, ...Array<T>(width - list.length).fill(fill)];
}

/** Builds a table from its lines (header, separator, body), every row padded to the widest one. */
export function parseTable(lines: readonly string[]): Table {
  const header = splitRow(lines[0] ?? '');
  const aligns = splitRow(lines[1] ?? '').map(alignOf);
  const body = lines.slice(2).map(splitRow);
  const width = Math.max(header.length, aligns.length, ...body.map((row) => row.length));
  return {
    header: pad(header, width, ''),
    align: pad(aligns, width, null),
    rows: body.map((row) => pad(row, width, '')),
  };
}

function separatorCell(align: Align): string {
  return align === 'center' ? ':---:' : align === 'left' ? ':---' : align === 'right' ? '---:' : '---';
}

export function formatTable(table: Table): string {
  const line = (cells: readonly string[]) => `| ${cells.map(escapeCell).join(' | ')} |`;
  return [line(table.header), `| ${table.align.map(separatorCell).join(' | ')} |`, ...table.rows.map(line)].join('\n');
}

export interface Block {
  /** The first line of the table in the text, and the line after its last row. */
  readonly start: number;
  readonly end: number;
  readonly table: Table;
}

/** Finds the tables of a text: a line with a pipe, then a separator row, then the rows that still have a pipe. */
export function findTables(text: string): { lines: string[]; blocks: Block[] } {
  const lines = text.split(/\r\n|\r|\n/);
  const blocks: Block[] = [];
  for (let i = 0; i < lines.length - 1; ) {
    const head = lines[i] as string;
    if (head.includes('|') && isSeparatorRow(lines[i + 1] as string)) {
      let end = i + 2;
      while (end < lines.length && (lines[end] as string).trim() !== '' && (lines[end] as string).includes('|')) end++;
      blocks.push({ start: i, end, table: parseTable(lines.slice(i, end)) });
      i = end;
    } else i++;
  }
  return { lines, blocks };
}

/**
 * Replaces every table of `text` (only the first when `limit` is 1) with `change(table)`; the rest of the text, and its line ending,
 * stay. Returns how many it changed.
 */
export function mapTables(text: string, change: (table: Table) => string, limit = Infinity): { text: string; count: number } {
  const { lines, blocks: found } = findTables(text);
  const blocks = found.slice(0, limit);
  if (blocks.length === 0) return { text, count: 0 };
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const out: string[] = [];
  let at = 0;
  for (const block of blocks) {
    out.push(...lines.slice(at, block.start), ...change(block.table).split('\n'));
    at = block.end;
  }
  out.push(...lines.slice(at));
  return { text: out.join(eol), count: blocks.length };
}

const NUMBER = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;

/**
 * Sorts the body rows by column `column` (0-based), the header stays first. The column sorts as numbers when every filled cell is a
 * number, otherwise as text (`localeCompare`, numeric). Empty cells go last either way; equal rows keep their order.
 */
export function sortTable(table: Table, column: number, direction: 'asc' | 'desc'): Table {
  if (column < 0 || column >= table.header.length)
    throw new TableError(`Column ${column + 1} does not exist: the table has ${table.header.length}.`);
  const filled = table.rows.map((row) => (row[column] as string).trim()).filter((cell) => cell !== '');
  const numeric = filled.length > 0 && filled.every((cell) => NUMBER.test(cell));
  const sign = direction === 'asc' ? 1 : -1;
  const keyed = table.rows.map((row, index) => ({ row, index, cell: (row[column] as string).trim() }));
  keyed.sort((a, b) => {
    if (a.cell === '' || b.cell === '') return a.cell === b.cell ? a.index - b.index : a.cell === '' ? 1 : -1;
    const order = numeric
      ? Number(a.cell) - Number(b.cell)
      : a.cell.localeCompare(b.cell, undefined, { numeric: true, sensitivity: 'base' });
    return order !== 0 ? sign * order : a.index - b.index;
  });
  return { ...table, rows: keyed.map((entry) => entry.row) };
}

/** Rows become columns: the header row becomes the first column, and the first column the new header. Alignment resets. */
export function transposeTable(table: Table): Table {
  const matrix = [table.header, ...table.rows];
  const width = table.header.length;
  const columns = Array.from({ length: width }, (_, c) => matrix.map((row) => row[c] as string));
  const [header = [], ...rows] = columns;
  return { header, align: header.map(() => null), rows };
}

/**
 * The column (0-based) of the cell at `offset` in a table's text: the line holding the offset is read cell by cell, a `\\|` is not a
 * delimiter, and the separator row counts like any other row. Text before the first pipe is the first column, after the last one the
 * last; an offset outside the text is clamped to it.
 */
export function caretColumn(tableText: string, offset: number): number {
  const at = Math.min(Math.max(0, Math.trunc(offset)), tableText.length);
  const start = at === 0 ? 0 : tableText.lastIndexOf('\n', at - 1) + 1;
  const stop = tableText.indexOf('\n', at);
  const line = tableText.slice(start, stop === -1 ? undefined : stop);
  const pos = at - start;
  const lead = line.length - line.trimStart().length;
  const leadingPipe = line[lead] === '|' ? lead : -1;
  let column = 0;
  for (let i = 0; i < pos && i < line.length; i++) {
    if (line[i] === '\\' && line[i + 1] === '|') i++;
    else if (line[i] === '|' && i !== leadingPipe) column++;
  }
  return Math.min(column, Math.max(0, splitRow(line).length - 1));
}
