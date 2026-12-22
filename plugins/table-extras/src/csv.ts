// CSV and TSV text to and from a Markdown table. Pure functions, no plugin API.
import { type Table, TableError } from './table';

export type Delimiter = ',' | ';' | '\t';

/** The delimiter of the first record, counting only outside quotes: a tab wins, then the more frequent of `;` and `,` (a tie is `,`). */
export function detectDelimiter(text: string): Delimiter {
  let quoted = false;
  const count = { ',': 0, ';': 0, '\t': 0 };
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && (ch === '\n' || ch === '\r')) break;
    else if (!quoted && ch in count) count[ch as Delimiter]++;
  }
  if (count['\t'] > 0) return '\t';
  return count[';'] > count[','] ? ';' : ',';
}

/** Parses delimited text (RFC 4180: quoted fields, `""` for a quote, CR, LF or CRLF). Blank lines are skipped. */
export function parseCsv(text: string, delimiter: Delimiter = detectDelimiter(text)): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false;
  let touched = false;
  const endField = () => {
    record.push(field);
    field = '';
  };
  const endRecord = () => {
    endField();
    if (touched || record.some((value) => value.trim() !== '')) records.push(record);
    record = [];
    touched = false;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] as string;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') {
      quoted = true;
      touched = true;
    } else if (ch === delimiter) endField();
    else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRecord();
    } else field += ch;
  }
  if (quoted) throw new TableError('A quoted field is not closed.');
  endRecord();
  return records;
}

/** The first record is the header; every row is padded to the widest. A line break in a cell becomes `<br>`. */
export function csvToTable(text: string): Table {
  const records = parseCsv(text);
  if (records.length === 0) throw new TableError('There is no CSV text to convert.');
  const width = Math.max(...records.map((record) => record.length));
  const cell = (value: string) => value.replace(/\r\n|\r|\n/g, '<br>').trim();
  const fill = (record: string[]) => Array.from({ length: width }, (_, i) => cell(record[i] ?? ''));
  const [header = [], ...rows] = records.map(fill);
  return { header, align: header.map(() => null), rows };
}

function csvField(value: string): string {
  const text = value.replace(/<br\s*\/?>/gi, '\n');
  return /[",;\t\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Comma-separated, one record per line (LF); a `<br>` in a cell is a line break again. */
export function tableToCsv(table: Table): string {
  return [table.header, ...table.rows].map((row) => row.map(csvField).join(',')).join('\n');
}
