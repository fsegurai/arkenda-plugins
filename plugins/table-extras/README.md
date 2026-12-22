# Table extras

A `plugin` package with code: five commands for Markdown tables that Arkenda's editor does not have. It is the model for a plugin that
works on text through the clipboard. The editor already inserts, deletes, moves, aligns, merges, splits and tidies rows and columns, so
none of that is here.

| Command | What it does |
|---------|--------------|
| Table extras: Sort table ascending / descending | Sorts the body rows by the column set in the plugin's options (1 by default). Numbers sort as numbers, text with `localeCompare` (natural order, case ignored), empty cells go last, equal rows keep their order, the header stays first. |
| Table extras: Transpose table | Rows become columns; the header row becomes the first column. Alignment resets to none. |
| Table extras: CSV or TSV to table | Converts CSV or TSV text (comma, semicolon or tab detected; quoted fields, `""`, line breaks in a field, CRLF) into a table. A line break in a cell becomes `<br>`. |
| Table extras: Table to CSV | Converts the first table into comma-separated text. A `<br>` in a cell is a line break again. |

Pipes in a cell are written `\|` in the table and read back as `|` (and the reverse).

## How to use it

The plugin API has no selection or caret, so every command works through the clipboard: **copy** the table (or the CSV), run the command
from the palette, then **paste** the result. The sort commands and Transpose change every table in the copied text and leave the rest
as it is. Table to CSV takes the first one.

## Permissions, and why

- `commands`: the five palette commands.
- `clipboard`: read the copied text, write the result. Allowed only right after you run a command.
- `storage` (optional): keeps the *Sort column* option. Without it the first column is used.
- `notifications` (optional): the status line ("Sorted by column 2", "No Markdown table on the clipboard").

No notes, no network and no editor permission: the plugin never sees your notes, only what you copy.

## Limits of the API this shows

- No selection or caret, so no "column at the caret": the column is an option.
- Plugin text is not translated yet, so titles and messages are in English.

## Layout and build

```text
src/table.ts     parse, write, sort and transpose a table (pure)
src/csv.ts       CSV and TSV to and from a table (pure)
src/main.ts      the commands, the option and the clipboard (the only file that touches `ctx`)
src/*.test.ts    unit tests
scripts/integrity.mjs   writes the bundle's hash into the manifest
```

```sh
bun run build   # bundles src/main.ts to package/dist/main.js (git-ignored) and updates the manifest's integrity
bun run test    # bun test src
```
