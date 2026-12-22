# Arkenda plugins

The first-party plugins of [Arkenda](https://github.com/fsegurai/arkenda-release), and complete examples for plugin authors:
each folder under `plugins/` is a real, signed, published package.

| Plugin | Kind | What it adds |
|--------|------|--------------|
| [`arkenda-themes`](plugins/arkenda-themes) | theme | Saltmarsh, Terracotta, Tidepool and Orchid Hour: light, dark and Contrast More, with matching editor themes |
| [`arkenda-holidays`](plugins/arkenda-holidays) | theme | Christmas, Holy Week, Costa Rica Independence Day and New Year: light, dark and Contrast More, with matching editor themes |
| [`arkenda-snippets`](plugins/arkenda-snippets) | snippet-pack | Meeting notes, 1:1, weekly review, daily journal, project brief, decision record |
| [`table-extras`](plugins/table-extras) | plugin | Sort a Markdown table by the column at the caret, transpose it, and convert between CSV or TSV and tables, in place |
| [`on-this-day`](plugins/on-this-day) | plugin | A dashboard widget with the notes you wrote on today's date in earlier years, newest year first |

## Layout

```text
plugins/<id>/
  README.md        what it is and what it shows an author
  package/         exactly what is zipped: arkenda-plugin.json and its data file (or its built entry)
  src/, package.json   only a plugin with code: its sources and its `build` script
tools/arkenda-registry.js   the registry tool, vendored from Arkenda (check, sign-release, publisher-key…)
scripts/                    build, check, package and release scripts (Bun)
pipelines/.ado/             Azure Pipelines: PR check, build and mirror to GitHub and GitLab
.github/workflows/          check.yml (pull requests) and release.yml (signed releases)
```

## Build, check and package

You need [Bun](https://bun.sh).

```sh
bun run build            # each plugin's own build script, if it has one (a data pack has none)
bun run ci:check         # builds every plugin and checks it as the app does; fails on any error
bun run package <id>     # dist/<id>-<version>.zip, the file the registry imports
```

## Add a plugin

1. Create `plugins/<id>/package/arkenda-plugin.json` (see the [plugin guide](https://fsegurai.github.io/arkenda-release/) and
   `templates/plugin-starter` in Arkenda). Use `"publisher": "arkenda"`, `"license": "MIT"` and
   `"repository": "https://github.com/fsegurai/arkenda-plugins/tree/main/plugins/<id>"`; `ci:check` enforces them.
2. Add the data file (`theme.json`, `snippets.json`) or the code (`src/`, a `build` script in the plugin's `package.json` that writes
   `package/dist/main.js` and the manifest's `integrity`).
3. Add `plugins/<id>/CHANGELOG.md` with a `## [<version>] - <YYYY-MM-DD>` section for its first version.
4. Run `bun run ci:check`.

## Releases

A push to `main` (mirrored from Azure Repos) runs `release.yml` on GitHub. For each plugin whose manifest version has no release yet,
it builds, checks, zips and signs the package with the first-party publisher key (GitHub secrets
`ARKENDA_PUBLISHER_SIGNING_KEY` and `ARKENDA_PUBLISHER_KID`, never in this repository), and creates the release `<id>-v<version>`
with the zip and the signature. The release notes give the parameters of the marketplace's *Import plugin* pipeline; approving
its pull request lists the plugin in the
[Arkenda Marketplace](https://fsegurai.github.io/arkenda-marketplace/). To ship a change, raise the plugin's `version` and add
its section at the top of the plugin's `CHANGELOG.md` (`ci:check` refuses a version without one). The release notes show that
section, and the import pipeline's `changelog` parameter takes it as one line, which users see when they update.

The public half of the publisher key goes in `publisher.json` at the root (what `publisher-key` prints as the publisher entry);
the notes of the first release carry it.

## License

[MIT](LICENSE).
