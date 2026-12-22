# Table extras

A `plugin` package with code: five commands for Markdown tables that Arkenda's editor does not have. It is the model for a plugin
that edits the note in place through `ctx.editor`: it reads the selection, transforms it with pure functions and writes it back as one
undo step. The editor already inserts, deletes, moves, aligns, merges, splits and tidies rows and columns, so none of that is here.

| Command | What it does |
|---------|--------------|
| Table extras: Sort table ascending / descending | Sorts the body rows by the column at the caret (the first column when text is selected). Numbers sort as numbers, text with `localeCompare` (natural order, case ignored), empty cells go last, equal rows keep their order, the header stays first. |
| Table extras: Transpose table | Rows become columns; the header row becomes the first column. Alignment resets to none. |
| Table extras: CSV or TSV to table | Converts the selected CSV or TSV text (comma, semicolon or tab detected; quoted fields, `""`, line breaks in a field, CRLF) into a table. A line break in a cell becomes `<br>`. |
| Table extras: Table to CSV | Converts the table into comma-separated text, in place. A `<br>` in a cell is a line break again. |

Pipes in a cell are written `\|` in the table and read back as `|` (and the reverse).

## How to use it

Put the caret anywhere in a table and run a command from the palette: the whole table is read, changed and replaced. Or select text
first: the sort commands, Transpose and Table to CSV change the tables inside the selection and leave the rest as it is (Table to CSV
only the first one), and CSV or TSV to table converts the selected text. Undo restores the note in one step.

## Permissions, and why

- `commands`: the five palette commands.
- `editor`: `getSelection` and `replaceRange`. Both work only within 3 seconds of running one of the commands, and read only the note
  that has the focus. The plugin never names a note and never sees one in the background.
- `notifications` (optional): the status line ("Sorted by column 2", "Put the caret in a table first"). Without it the commands still work.

No clipboard, no storage, no network and no notes permission.

## What it shows of the editor API

- `getSelection({ expand: 'table' })` turns an empty selection into the whole table at the caret (`expanded: 'table'`), or `null` when
  the caret is in none. A real selection comes back as it is.
- The caret column: the table read gives only the table's range, so a second plain `getSelection({ expand: 'none' })` gives the caret
  (`from === to`). `caretColumn(tableText, caret - selection.from)` counts the unescaped pipes before it on its line (`\|` is not a
  delimiter; the separator row counts like any row). Without a caret, the first column is used.
- `replaceRange({ from, to, text, expect, noteId })` writes back only if the text is still `expect` and the same note has the focus;
  it resolves `false` otherwise, and the plugin says "The note changed; try again".
- Plugin text is not translated yet, so titles and messages are in English.

## Layout and build

```text
src/table.ts     parse, write, sort and transpose a table (pure)
src/csv.ts       CSV and TSV to and from a table (pure)
src/main.ts      the commands, the caret and the editor calls (the only file that touches `ctx`)
src/*.test.ts    unit tests
scripts/integrity.mjs   writes the bundle's hash into the manifest
```

```sh
bun run build   # bundles src/main.ts to package/dist/main.js (git-ignored) and updates the manifest's integrity
bun run test    # bun test src
```
